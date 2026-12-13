import { checklistNotes } from "@/lib/checklists";
import { summarize } from "@/lib/deadlines";
import { formatIsoDate, formatLongDate, formatWhen, parseIsoDate } from "@/lib/dates";
import { KIND_LABEL, PLAN_LABEL, URGENCY_LABEL } from "@/lib/labels";
import { DEFAULT_APPEAL, DEFAULT_LMN } from "@/lib/templates";
import type { PaRequest, Settings } from "@/lib/types";

export type LetterType = "lmn" | "appeal";

function recorded(value: string, fallback = "Not recorded"): string {
  const trimmed = value.trim();
  return trimmed || fallback;
}

function recordedDate(value: string): string {
  const date = parseIsoDate(value);
  return date ? formatLongDate(date) : "Not recorded";
}

export function letterWarnings(request: PaRequest, type: LetterType): string[] {
  const warnings: string[] = [];
  if (!request.clinicalRationale.trim()) warnings.push("The clinical rationale is blank.");
  if (!request.triedTherapies.trim()) warnings.push("Tried or failed therapies are blank.");
  if (type === "appeal" && !request.denialReason.trim()) warnings.push("The denial reason is blank.");
  if (type === "appeal" && !request.appealDeadline) warnings.push("The appeal deadline is blank.");
  if (!request.icd10.trim()) warnings.push("No ICD-10 codes are on the request.");
  return warnings;
}

export function letterValues(request: PaRequest, settings: Settings, now: Date): Record<string, string> {
  const summary = summarize(request, settings, now);
  const decision = summary.due ? formatWhen(summary.due, now) : "Not started";
  return {
    today: formatLongDate(now),
    clinicName: recorded(settings.clinicName, "Office name not set"),
    staffName: recorded(settings.staffName, "Staff name not set"),
    clinicPhone: recorded(settings.clinicPhone),
    clinicFax: recorded(settings.clinicFax),
    patientRef: recorded(request.patientRef),
    payer: recorded(request.payer),
    planType: PLAN_LABEL[request.planType],
    kind: KIND_LABEL[request.kind],
    item: recorded(request.item),
    code: recorded(request.code),
    icd10: recorded(request.icd10),
    orderingProvider: recorded(request.orderingProvider),
    urgency: URGENCY_LABEL[request.urgency],
    dateSubmitted: request.dateSubmitted
      ? `${recordedDate(request.dateSubmitted)} at ${request.receivedTime || "08:00"}`
      : "Not recorded",
    decisionDue: decision,
    denialReason: recorded(request.denialReason),
    denialDate: recordedDate(request.denialDate),
    appealDeadline: recordedDate(request.appealDeadline),
    clinicalRationale: recorded(request.clinicalRationale, "Not recorded. Add it on the request before sending."),
    triedTherapies: recorded(request.triedTherapies),
    checklistNotes: checklistNotes(request.checklist),
  };
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{\s*([A-Za-z0-9]+)\s*\}\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(values, key)) return values[key] ?? "";
    return match;
  });
}

export function renderLetter(request: PaRequest, settings: Settings, type: LetterType, now: Date): string {
  const template = type === "appeal" ? settings.appealTemplate || DEFAULT_APPEAL : settings.lmnTemplate || DEFAULT_LMN;
  return fillTemplate(template, letterValues(request, settings, now)).trim();
}

export function letterFilename(request: PaRequest, type: LetterType): string {
  const ref = request.patientRef.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "request";
  return `authly-${type}-${ref}.pdf`;
}

export function backupStamp(now: Date): string {
  return formatIsoDate(now);
}
