import { describe, expect, it } from "vitest";
import { exportBackup, exportCsv, parseBackup } from "@/lib/backup";
import { checklistFor, checklistProgress } from "@/lib/checklists";
import { letterWarnings, renderLetter } from "@/lib/letters";
import { buildPdf, wrapLines } from "@/lib/pdf";
import { createSeed, defaultSettings } from "@/lib/sample";
import { summarize } from "@/lib/deadlines";

describe("letters, backup, and sample data", () => {
  const now = new Date(2026, 11, 13, 15, 30, 0);

  it("fills a letter from the request and leaves no known placeholder", () => {
    const snapshot = createSeed(now);
    const request = snapshot.requests.find((item) => item.id === "sample-knee");
    expect(request).toBeTruthy();
    const letter = renderLetter(request!, snapshot.settings, "appeal", now);
    expect(letter).toContain("A.L. (INT-09811)");
    expect(letter).toContain("27447");
    expect(letter).toContain("Fictional denial");
    expect(letter).not.toContain("{{");
    expect(letterWarnings(request!, "appeal")).toEqual([]);
  });

  it("warns when the clinical rationale is empty", () => {
    const snapshot = createSeed(now);
    const request = { ...snapshot.requests[0]!, clinicalRationale: "  " };
    expect(letterWarnings(request, "lmn")).toContain("The clinical rationale is blank.");
  });

  it("round-trips a backup and rejects a file from somewhere else", () => {
    const snapshot = createSeed(now);
    const raw = exportBackup(snapshot, now);
    const parsed = parseBackup(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.snapshot.requests).toHaveLength(snapshot.requests.length);
    expect(parseBackup('{"app":"other","version":1}').ok).toBe(false);
    expect(parseBackup("not json").ok).toBe(false);
  });

  it("exports a csv row and neutralizes a formula-like denial reason", () => {
    const snapshot = createSeed(now);
    const request = {
      ...snapshot.requests[0]!,
      denialReason: "=HYPERLINK(\"http://example.test\")",
    };
    const csv = exportCsv([request]);
    expect(csv.split("\n")[0]).toContain("patientRef");
    expect(csv).toContain("M.R. (INT-10482)");
    expect(csv).toContain("'=HYPERLINK");
  });

  it("builds a pdf that contains the letter text", () => {
    const bytes = buildPdf("Member reference: M.R. (INT-10482)\nCode: 72148");
    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("M.R. \\(INT-10482\\)");
    expect(text).toContain("72148");
    expect(text).toContain("%%EOF");
    expect(text).toContain("startxref");
  });

  it("wraps long paragraphs and keeps blank lines", () => {
    const lines = wrapLines(`Short\n\n${"word ".repeat(40)}`, 20);
    expect(lines[0]).toBe("Short");
    expect(lines[1]).toBe("");
    expect(lines.some((line) => line.length > 20)).toBe(false);
  });

  it("ships fictional sample records with an overdue item and a due-soon item", () => {
    const snapshot = createSeed(now);
    const settings = snapshot.settings;
    const tones = snapshot.requests.map((item) => summarize(item, settings, now).tone);
    expect(tones).toContain("overdue");
    expect(tones).toContain("soon");
    expect(snapshot.requests.some((item) => item.status === "approved")).toBe(true);
    expect(snapshot.requests.some((item) => item.status === "draft")).toBe(true);
    for (const item of snapshot.requests) {
      expect(item.payer.toLowerCase()).toContain("sample");
      expect(item.patientRef).toMatch(/^[A-Z]\.[A-Z]\. \(INT-\d+\)$/);
      expect(item.clinicalRationale.toLowerCase()).toContain("fictional");
      expect(JSON.stringify(item)).not.toMatch(/\d{3}-\d{2}-\d{4}/);
    }
    expect(snapshot.settings.clinicPhone).toContain("555");
  });

  it("gives every request type a medical-necessity item and a diagnosis item", () => {
    for (const kind of ["medication", "imaging", "procedure", "dme"] as const) {
      const items = checklistFor(kind);
      const labels = items.map((item) => item.label.toLowerCase()).join(" ");
      expect(labels).toContain("letter of medical necessity");
      expect(labels).toContain("diagnosis");
      expect(checklistProgress(items)).toEqual({ done: 0, total: items.length });
    }
    const medication = checklistFor("medication").map((item) => item.label).join(" ");
    expect(medication).toContain("Failed or tried medications, with dates");
    expect(checklistFor("dme").map((item) => item.label).join(" ")).toContain("face-to-face");
  });

  it("keeps the default due-soon window at 24 hours", () => {
    expect(defaultSettings().dueSoonHours).toBe(24);
    expect(defaultSettings().rules).toHaveLength(10);
  });
});
