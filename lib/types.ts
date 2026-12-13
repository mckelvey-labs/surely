export const PLAN_TYPES = ["medicare_advantage", "part_d", "commercial", "medicaid"] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export const URGENCIES = ["standard", "expedited"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const STATUSES = [
  "draft",
  "submitted",
  "pending_info",
  "approved",
  "denied",
  "appeal",
  "peer_to_peer",
] as const;
export type Status = (typeof STATUSES)[number];

export const KINDS = ["medication", "imaging", "procedure", "dme"] as const;
export type RequestKind = (typeof KINDS)[number];

export const TIME_UNITS = ["hours", "calendar_days"] as const;
export type TimeUnit = (typeof TIME_UNITS)[number];

export const CLOCK_MODES = ["plan", "part_b_drug"] as const;
export type ClockMode = (typeof CLOCK_MODES)[number];

export type DecisionRule = {
  id: string;
  planType: PlanType;
  urgency: Urgency;
  clock: ClockMode;
  amount: number;
  unit: TimeUnit;
  title: string;
  detail: string;
};

export type ChecklistItem = {
  id: string;
  label: string;
  hint: string;
  done: boolean;
  note: string;
};

export type CallLog = {
  id: string;
  at: string;
  spokeWith: string;
  referenceNumber: string;
  note: string;
};

export type PaRequest = {
  id: string;
  sample: boolean;
  patientRef: string;
  payer: string;
  planType: PlanType;
  kind: RequestKind;
  checklistKind: RequestKind;
  item: string;
  code: string;
  icd10: string;
  orderingProvider: string;
  urgency: Urgency;
  clock: ClockMode;
  status: Status;
  dateSubmitted: string;
  receivedTime: string;
  clinicalRationale: string;
  triedTherapies: string;
  denialReason: string;
  denialDate: string;
  appealDeadline: string;
  followUpOn: string;
  followUpNote: string;
  followUpDone: boolean;
  checklist: ChecklistItem[];
  logs: CallLog[];
  createdAt: string;
  updatedAt: string;
};

export type Settings = {
  clinicName: string;
  staffName: string;
  clinicPhone: string;
  clinicFax: string;
  dueSoonHours: number;
  rules: DecisionRule[];
  lmnTemplate: string;
  appealTemplate: string;
  privacyDismissed: boolean;
};

export type Snapshot = {
  version: 1;
  requests: PaRequest[];
  settings: Settings;
};

export type Attention = "overdue" | "soon" | "ok" | "none";

export type ClockSummary = {
  due: Date | null;
  tone: Attention;
  headline: string;
  detail: string;
  rule?: DecisionRule;
};
