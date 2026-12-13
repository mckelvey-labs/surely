import type { ChecklistItem, RequestKind } from "@/lib/types";

type Template = { id: string; label: string; hint: string };

const MEDICATION: Template[] = [
  {
    id: "med-notes",
    label: "Chart notes for the diagnosis",
    hint: "A recent visit that supports why this drug is needed.",
  },
  {
    id: "med-dx",
    label: "Diagnosis codes (ICD-10)",
    hint: "Codes that match the chart, not only the ones on the order.",
  },
  {
    id: "med-drug",
    label: "Drug name, strength, dose, quantity, and days supply",
    hint: "Match the prescription the pharmacy or plan will see.",
  },
  {
    id: "med-tried",
    label: "Failed or tried medications, with dates",
    hint: "Drug, dose, start and stop, and why it was stopped.",
  },
  {
    id: "med-contra",
    label: "Contraindication or intolerance to preferred alternatives",
    hint: "Name the alternative and what happened.",
  },
  {
    id: "med-labs",
    label: "Relevant labs",
    hint: "Examples: A1C, lipids, TB or hepatitis screening, renal function.",
  },
  {
    id: "med-specialist",
    label: "Specialist note, if the plan expects one",
    hint: "Dermatology, rheumatology, endocrinology, or whoever manages this drug.",
  },
  {
    id: "med-lmn",
    label: "Letter of medical necessity",
    hint: "Use the letter screen, then mark this once it is in the packet.",
  },
  {
    id: "med-npi",
    label: "Prescriber NPI and a peer-to-peer contact",
    hint: "A direct number is more useful than the front desk.",
  },
  {
    id: "med-step",
    label: "Step therapy or formulary-exception details",
    hint: "Include this when the denial or the criteria mention step therapy.",
  },
];

const IMAGING: Template[] = [
  {
    id: "img-notes",
    label: "Chart notes with symptom duration and exam findings",
    hint: "How long, what changed, and what the exam showed.",
  },
  { id: "img-dx", label: "Diagnosis codes (ICD-10)", hint: "Match the indication on the order." },
  {
    id: "img-conservative",
    label: "Conservative treatment tried, with dates",
    hint: "Medications, therapy, rest, or injections, and how long.",
  },
  { id: "img-prior", label: "Prior imaging results, if any", hint: "Date, modality, and the relevant finding." },
  {
    id: "img-redflag",
    label: "Red-flag symptoms, if this is expedited",
    hint: "Neurologic deficit, suspected fracture, infection, or similar.",
  },
  { id: "img-npi", label: "Ordering provider and NPI", hint: "The provider who will do a peer-to-peer." },
  { id: "img-lmn", label: "Letter of medical necessity", hint: "Clinical rationale in the plan's packet." },
  {
    id: "img-cpt",
    label: "Exact CPT, body region, and contrast",
    hint: "With or without contrast changes the code.",
  },
];

const PROCEDURE: Template[] = [
  { id: "proc-notes", label: "Chart notes and specialist consult", hint: "The visit that led to the procedure." },
  { id: "proc-dx", label: "Diagnosis codes (ICD-10)", hint: "The indication the plan will review." },
  {
    id: "proc-conservative",
    label: "Failed conservative care, with dates",
    hint: "What was tried, for how long, and the result.",
  },
  { id: "proc-results", label: "Relevant imaging and labs", hint: "Attach the studies the criteria name." },
  { id: "proc-cpt", label: "Planned CPT codes and site of service", hint: "Office, ASC, or hospital outpatient." },
  { id: "proc-lmn", label: "Letter of medical necessity", hint: "Why this procedure, and why now." },
  {
    id: "proc-clearance",
    label: "Medical clearance, if the plan requires it",
    hint: "Only when the criteria or the facility ask for it.",
  },
  { id: "proc-facility", label: "Facility and the scheduling window", hint: "Where it will be done, and how soon." },
];

const DME: Template[] = [
  {
    id: "dme-notes",
    label: "Chart notes and the face-to-face encounter date",
    hint: "Many DME policies want a recent in-person visit.",
  },
  { id: "dme-dx", label: "Diagnosis codes (ICD-10)", hint: "The condition the equipment treats." },
  { id: "dme-order", label: "Written order", hint: "Item, quantity, and length of need." },
  {
    id: "dme-test",
    label: "Qualifying test or exam",
    hint: "Examples: sleep study for PAP, mobility exam for a wheelchair.",
  },
  {
    id: "dme-alternatives",
    label: "Less costly alternatives tried or ruled out",
    hint: "What was tried, or why a lower level will not work.",
  },
  { id: "dme-lmn", label: "Letter of medical necessity", hint: "Tie the order to the face-to-face note." },
  { id: "dme-hcpcs", label: "HCPCS code, quantity, and duration", hint: "Match the written order." },
  { id: "dme-supplier", label: "Supplier, if one is already chosen", hint: "Leave blank until you know it." },
];

const TEMPLATES: Record<RequestKind, Template[]> = {
  medication: MEDICATION,
  imaging: IMAGING,
  procedure: PROCEDURE,
  dme: DME,
};

export function checklistFor(kind: RequestKind): ChecklistItem[] {
  return TEMPLATES[kind].map((item) => ({ ...item, done: false, note: "" }));
}

export function checklistProgress(items: ChecklistItem[]): { done: number; total: number } {
  return {
    done: items.filter((item) => item.done).length,
    total: items.length,
  };
}

export function checklistNotes(items: ChecklistItem[]): string {
  const lines = items
    .filter((item) => item.done || item.note.trim())
    .map((item) => {
      const note = item.note.trim();
      if (note && item.done) return `- ${item.label}: ${note}`;
      if (note) return `- ${item.label}: ${note}`;
      return `- ${item.label}: marked on file`;
    });
  return lines.length ? lines.join("\n") : "None recorded on the checklist.";
}
