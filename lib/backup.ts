import { checklistFor } from "@/lib/checklists";
import { defaultSettings } from "@/lib/sample";
import { DEFAULT_APPEAL, DEFAULT_LMN } from "@/lib/templates";
import { CLOCK_MODES, KINDS, PLAN_TYPES, STATUSES, TIME_UNITS, URGENCIES } from "@/lib/types";
import type {
  CallLog,
  ChecklistItem,
  ClockMode,
  DecisionRule,
  PaRequest,
  PlanType,
  RequestKind,
  Settings,
  Snapshot,
  Status,
  TimeUnit,
  Urgency,
} from "@/lib/types";

const BACKUP_NOTE =
  "Authly backup. It may contain workflow notes. Keep the file somewhere private. Authly is not a HIPAA system.";

function isEnum<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function checklistItem(value: unknown): ChecklistItem | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<ChecklistItem>;
  if (typeof item.id !== "string" || typeof item.label !== "string") return null;
  return {
    id: item.id,
    label: item.label,
    hint: text(item.hint),
    done: item.done === true,
    note: text(item.note),
  };
}

function callLog(value: unknown): CallLog | null {
  if (!value || typeof value !== "object") return null;
  const log = value as Partial<CallLog>;
  if (typeof log.id !== "string") return null;
  return {
    id: log.id,
    at: text(log.at),
    spokeWith: text(log.spokeWith),
    referenceNumber: text(log.referenceNumber),
    note: text(log.note),
  };
}

function request(value: unknown, index: number): PaRequest {
  if (!value || typeof value !== "object") throw new Error(`Request ${index + 1} is not an object.`);
  const raw = value as Partial<PaRequest>;
  if (typeof raw.id !== "string" || !raw.id.trim()) throw new Error(`Request ${index + 1} is missing an id.`);
  if (typeof raw.patientRef !== "string" || !raw.patientRef.trim()) {
    throw new Error(`Request ${index + 1} is missing a patient reference.`);
  }
  if (!isEnum(PLAN_TYPES, raw.planType)) throw new Error(`Request ${index + 1} has an unknown plan type.`);
  if (!isEnum(KINDS, raw.kind)) throw new Error(`Request ${index + 1} has an unknown request type.`);
  if (!isEnum(STATUSES, raw.status)) throw new Error(`Request ${index + 1} has an unknown status.`);
  if (!isEnum(URGENCIES, raw.urgency)) throw new Error(`Request ${index + 1} has an unknown urgency.`);
  const kind = raw.kind;
  const checklistKind: RequestKind = isEnum(KINDS, raw.checklistKind) ? raw.checklistKind : kind;
  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist.map(checklistItem).filter((item): item is ChecklistItem => item !== null)
    : checklistFor(checklistKind);
  const logs = Array.isArray(raw.logs) ? raw.logs.map(callLog).filter((item): item is CallLog => item !== null) : [];
  const clock: ClockMode = isEnum(CLOCK_MODES, raw.clock) ? raw.clock : "plan";
  const now = new Date().toISOString();
  return {
    id: raw.id,
    sample: raw.sample === true,
    patientRef: raw.patientRef.trim(),
    payer: text(raw.payer),
    planType: raw.planType,
    kind,
    checklistKind,
    item: text(raw.item),
    code: text(raw.code),
    icd10: text(raw.icd10),
    orderingProvider: text(raw.orderingProvider),
    urgency: raw.urgency,
    clock,
    status: raw.status as Status,
    dateSubmitted: text(raw.dateSubmitted),
    receivedTime: text(raw.receivedTime, "08:00"),
    clinicalRationale: text(raw.clinicalRationale),
    triedTherapies: text(raw.triedTherapies),
    denialReason: text(raw.denialReason),
    denialDate: text(raw.denialDate),
    appealDeadline: text(raw.appealDeadline),
    followUpOn: text(raw.followUpOn),
    followUpNote: text(raw.followUpNote),
    followUpDone: raw.followUpDone === true,
    checklist: checklist.length ? checklist : checklistFor(checklistKind),
    logs,
    createdAt: text(raw.createdAt, now),
    updatedAt: text(raw.updatedAt, now),
  };
}

function rule(value: unknown, index: number): DecisionRule {
  if (!value || typeof value !== "object") throw new Error(`Timeframe ${index + 1} is not an object.`);
  const raw = value as Partial<DecisionRule>;
  if (typeof raw.id !== "string" || !raw.id.trim()) throw new Error(`Timeframe ${index + 1} is missing an id.`);
  if (!isEnum(PLAN_TYPES, raw.planType)) throw new Error(`Timeframe ${index + 1} has an unknown plan type.`);
  if (!isEnum(URGENCIES, raw.urgency)) throw new Error(`Timeframe ${index + 1} has an unknown urgency.`);
  if (!isEnum(CLOCK_MODES, raw.clock)) throw new Error(`Timeframe ${index + 1} has an unknown clock.`);
  if (!isEnum(TIME_UNITS, raw.unit)) throw new Error(`Timeframe ${index + 1} has an unknown unit.`);
  if (typeof raw.amount !== "number" || !Number.isFinite(raw.amount) || raw.amount <= 0) {
    throw new Error(`Timeframe ${index + 1} needs an amount greater than zero.`);
  }
  return {
    id: raw.id,
    planType: raw.planType as PlanType,
    urgency: raw.urgency as Urgency,
    clock: raw.clock as ClockMode,
    amount: raw.amount,
    unit: raw.unit as TimeUnit,
    title: text(raw.title, raw.id),
    detail: text(raw.detail),
  };
}

function settings(value: unknown): Settings {
  const defaults = defaultSettings();
  if (!value || typeof value !== "object") return defaults;
  const raw = value as Partial<Settings>;
  const dueSoon = typeof raw.dueSoonHours === "number" && raw.dueSoonHours > 0 ? raw.dueSoonHours : defaults.dueSoonHours;
  const rules = Array.isArray(raw.rules) && raw.rules.length ? raw.rules.map(rule) : defaults.rules;
  return {
    clinicName: text(raw.clinicName),
    staffName: text(raw.staffName),
    clinicPhone: text(raw.clinicPhone),
    clinicFax: text(raw.clinicFax),
    dueSoonHours: dueSoon,
    rules,
    lmnTemplate: text(raw.lmnTemplate, DEFAULT_LMN) || DEFAULT_LMN,
    appealTemplate: text(raw.appealTemplate, DEFAULT_APPEAL) || DEFAULT_APPEAL,
    privacyDismissed: raw.privacyDismissed === true,
  };
}

export type BackupResult = { ok: true; snapshot: Snapshot } | { ok: false; error: string };

export function exportBackup(snapshot: Snapshot, now = new Date()): string {
  return JSON.stringify(
    {
      app: "authly",
      version: 1,
      exportedAt: now.toISOString(),
      note: BACKUP_NOTE,
      settings: snapshot.settings,
      requests: snapshot.requests,
    },
    null,
    2,
  );
}

export function parseBackup(raw: string): BackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
  if (!parsed || typeof parsed !== "object") return { ok: false, error: "That file is not an Authly backup." };
  const file = parsed as { app?: unknown; version?: unknown; requests?: unknown; settings?: unknown };
  if (file.app !== "authly" || file.version !== 1) {
    return { ok: false, error: "This file is not an Authly backup (version 1)." };
  }
  if (!Array.isArray(file.requests)) return { ok: false, error: "The backup has no request list." };
  try {
    return {
      ok: true,
      snapshot: {
        version: 1,
        requests: file.requests.map(request),
        settings: settings(file.settings),
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The backup could not be read." };
  }
}

function csvCell(value: string): string {
  let textValue = value ?? "";
  if (/^[=+\-@]/.test(textValue)) textValue = `'${textValue}`;
  if (/[",\n\r]/.test(textValue)) return `"${textValue.replaceAll('"', '""')}"`;
  return textValue;
}

export function exportCsv(requests: PaRequest[]): string {
  const headers = [
    "patientRef",
    "payer",
    "planType",
    "kind",
    "item",
    "code",
    "icd10",
    "orderingProvider",
    "urgency",
    "status",
    "dateSubmitted",
    "receivedTime",
    "appealDeadline",
    "followUpOn",
    "denialDate",
    "denialReason",
    "checklistDone",
    "checklistTotal",
    "referenceNumbers",
    "sample",
  ];
  const rows = requests.map((item) => {
    const done = item.checklist.filter((check) => check.done).length;
    const references = item.logs.map((entry) => entry.referenceNumber).filter(Boolean).join(" | ");
    return [
      item.patientRef,
      item.payer,
      item.planType,
      item.kind,
      item.item,
      item.code,
      item.icd10,
      item.orderingProvider,
      item.urgency,
      item.status,
      item.dateSubmitted,
      item.receivedTime,
      item.appealDeadline,
      item.followUpOn,
      item.denialDate,
      item.denialReason,
      String(done),
      String(item.checklist.length),
      references,
      item.sample ? "yes" : "no",
    ].map(csvCell);
  });
  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}
