import { checklistFor } from "@/lib/checklists";
import type { PaRequest } from "@/lib/types";

export function blankRequest(): PaRequest {
  const stamp = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    sample: false,
    patientRef: "",
    payer: "",
    planType: "medicare_advantage",
    kind: "medication",
    checklistKind: "medication",
    item: "",
    code: "",
    icd10: "",
    orderingProvider: "",
    urgency: "standard",
    clock: "plan",
    status: "draft",
    dateSubmitted: "",
    receivedTime: "08:00",
    clinicalRationale: "",
    triedTherapies: "",
    denialReason: "",
    denialDate: "",
    appealDeadline: "",
    followUpOn: "",
    followUpNote: "",
    followUpDone: false,
    checklist: checklistFor("medication"),
    logs: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
}
