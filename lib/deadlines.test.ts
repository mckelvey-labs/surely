import { describe, expect, it } from "vitest";
import { decisionDue, followUpState, summarize, toneFor } from "@/lib/deadlines";
import { addCalendarDays, formatIsoDate, parseLocalDateTime } from "@/lib/dates";
import { defaultSettings } from "@/lib/sample";
import { defaultRules, ruleFor } from "@/lib/timeframes";

const now = new Date(2026, 2, 2, 15, 0, 0);

describe("decision clocks", () => {
  const settings = defaultSettings();

  it("counts a Part D standard determination as 72 exact hours", () => {
    const rule = defaultRules().find((item) => item.id === "part_d_standard");
    const due = decisionDue(
      { status: "submitted", dateSubmitted: "2026-03-02", receivedTime: "08:00" },
      rule,
    );
    expect(due?.toISOString()).toBe(parseLocalDateTime("2026-03-05", "08:00")?.toISOString());
  });

  it("counts a Part D expedited determination as 24 hours", () => {
    const rule = defaultRules().find((item) => item.id === "part_d_expedited");
    const due = decisionDue(
      { status: "submitted", dateSubmitted: "2026-03-02", receivedTime: "08:00" },
      rule,
    );
    expect(formatIsoDate(due!)).toBe("2026-03-03");
    expect(due?.getHours()).toBe(8);
  });

  it("counts a Medicare Advantage standard service request as 7 calendar days", () => {
    const rule = defaultRules().find((item) => item.id === "medicare_advantage_standard");
    const due = decisionDue(
      { status: "submitted", dateSubmitted: "2026-03-02", receivedTime: "18:30" },
      rule,
    );
    expect(formatIsoDate(due!)).toBe("2026-03-09");
    expect(due?.getHours()).toBe(23);
    expect(due?.getMinutes()).toBe(59);
  });

  it("uses the Part B drug clock for a Medicare Advantage drug", () => {
    const rule = ruleFor(
      { planType: "medicare_advantage", urgency: "standard", clock: "part_b_drug" },
      settings.rules,
    );
    expect(rule?.amount).toBe(72);
    expect(rule?.unit).toBe("hours");
    const due = decisionDue({ status: "submitted", dateSubmitted: "2026-03-02", receivedTime: "08:00" }, rule);
    expect(formatIsoDate(due!)).toBe("2026-03-05");
  });

  it("does not start a clock on a draft", () => {
    const rule = defaultRules()[0];
    expect(decisionDue({ status: "draft", dateSubmitted: "2026-03-02", receivedTime: "08:00" }, rule)).toBeNull();
  });

  it("marks the last 24 hours as due soon and earlier times as overdue", () => {
    expect(toneFor(new Date(now.getTime() + 3 * 3_600_000), now, 24)).toBe("soon");
    expect(toneFor(new Date(now.getTime() + 30 * 3_600_000), now, 24)).toBe("ok");
    expect(toneFor(new Date(now.getTime() - 60_000), now, 24)).toBe("overdue");
  });

  it("adds 60 calendar days for a suggested appeal deadline", () => {
    expect(addCalendarDays("2026-01-31", 60)).toBe("2026-04-01");
  });

  it("uses the appeal deadline once a request is denied", () => {
    const request = {
      ...blankish(),
      status: "denied" as const,
      appealDeadline: "2026-03-01",
      dateSubmitted: "2026-01-01",
      planType: "commercial" as const,
    };
    const summary = summarize(request, settings, now);
    expect(summary.tone).toBe("overdue");
    expect(summary.headline).toContain("Appeal deadline passed");
  });

  it("keeps a follow-up that is dated today", () => {
    const request = { ...blankish(), followUpOn: "2026-03-02", followUpDone: false, status: "submitted" as const };
    expect(followUpState(request, now)).toBe("today");
  });
});

function blankish() {
  return {
    id: "t",
    sample: false,
    patientRef: "A.B. (INT-1)",
    payer: "Plan",
    planType: "part_d" as const,
    kind: "medication" as const,
    checklistKind: "medication" as const,
    item: "Drug",
    code: "drug",
    icd10: "E11.9",
    orderingProvider: "A. Lee, MD",
    urgency: "standard" as const,
    clock: "plan" as const,
    status: "submitted" as const,
    dateSubmitted: "2026-03-02",
    receivedTime: "08:00",
    clinicalRationale: "",
    triedTherapies: "",
    denialReason: "",
    denialDate: "",
    appealDeadline: "",
    followUpOn: "",
    followUpNote: "",
    followUpDone: false,
    checklist: [],
    logs: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
