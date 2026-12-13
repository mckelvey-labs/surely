import type { PlanType, RequestKind, Status, TimeUnit, Urgency } from "@/lib/types";

export const PLAN_LABEL: Record<PlanType, string> = {
  medicare_advantage: "Medicare Advantage",
  part_d: "Medicare Part D",
  commercial: "Commercial",
  medicaid: "Medicaid",
};

export const STATUS_LABEL: Record<Status, string> = {
  draft: "Draft",
  submitted: "Submitted",
  pending_info: "Pending info",
  approved: "Approved",
  denied: "Denied",
  appeal: "Appeal",
  peer_to_peer: "Peer-to-peer",
};

export const KIND_LABEL: Record<RequestKind, string> = {
  medication: "Medication",
  imaging: "Imaging",
  procedure: "Procedure",
  dme: "DME",
};

export const URGENCY_LABEL: Record<Urgency, string> = {
  standard: "Standard",
  expedited: "Expedited",
};

export const UNIT_LABEL: Record<TimeUnit, string> = {
  hours: "hours",
  calendar_days: "calendar days",
};

export function referenceWarning(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (/\d{3}-\d{2}-\d{4}/.test(text) || /\b\d{9,}\b/.test(text)) {
    return "This looks like a full identifier. Use initials or an internal ID.";
  }
  const words = text.split(/\s+/);
  const nameLike = words.length >= 2 && words.every((word) => /^[A-Za-z][A-Za-z'-]{2,}$/.test(word));
  if (nameLike) return "This looks like a full name. Use initials or an internal ID.";
  return null;
}
