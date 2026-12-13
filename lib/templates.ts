export const PLACEHOLDERS = [
  "today",
  "clinicName",
  "staffName",
  "clinicPhone",
  "clinicFax",
  "patientRef",
  "payer",
  "planType",
  "kind",
  "item",
  "code",
  "icd10",
  "orderingProvider",
  "urgency",
  "dateSubmitted",
  "decisionDue",
  "denialReason",
  "denialDate",
  "appealDeadline",
  "clinicalRationale",
  "triedTherapies",
  "checklistNotes",
] as const;

export const DEFAULT_LMN = `LETTER OF MEDICAL NECESSITY

{{clinicName}}
{{staffName}}
Phone: {{clinicPhone}}
Fax: {{clinicFax}}
Date: {{today}}

{{payer}}
Utilization management

Re: Request for coverage
Member reference: {{patientRef}}
Plan: {{planType}}
Request type: {{kind}}
Item or service: {{item}}
Code: {{code}}
Diagnosis (ICD-10): {{icd10}}
Ordering provider: {{orderingProvider}}
Urgency: {{urgency}}
Date submitted: {{dateSubmitted}}
Expected decision due: {{decisionDue}}

To the medical reviewer,

Please authorize {{item}} ({{code}}) for the member reference above. This letter supports medical necessity. It is not a guarantee of benefits. Confirm the member with your own system. The reference on this letter is the office tracker ID, not a member number.

Clinical rationale:
{{clinicalRationale}}

Therapies tried, failed, or not appropriate:
{{triedTherapies}}

Documentation notes from our checklist:
{{checklistNotes}}

The ordering provider is available for a peer-to-peer review. Please call the office number above and quote member reference {{patientRef}}.

Sincerely,
{{staffName}}
{{clinicName}}
`;

export const DEFAULT_APPEAL = `APPEAL OF A DENIAL

{{clinicName}}
{{staffName}}
Phone: {{clinicPhone}}
Fax: {{clinicFax}}
Date: {{today}}

{{payer}}
Appeals

Re: Appeal of a denial
Member reference: {{patientRef}}
Plan: {{planType}}
Request type: {{kind}}
Item or service: {{item}}
Code: {{code}}
Diagnosis (ICD-10): {{icd10}}
Ordering provider: {{orderingProvider}}
Denial date: {{denialDate}}
Appeal deadline on our tracker: {{appealDeadline}}

To the appeals reviewer,

We are appealing the denial of {{item}} ({{code}}) for member reference {{patientRef}}. Confirm the member with your own system before you load this appeal. The deadline printed on your notice controls if it differs from the date in our tracker.

Denial reason as recorded from the notice:
{{denialReason}}

Why the request meets medical necessity:
{{clinicalRationale}}

Therapies tried, failed, or not appropriate:
{{triedTherapies}}

Documentation notes from our checklist:
{{checklistNotes}}

Please overturn the denial and issue an authorization. The ordering provider, {{orderingProvider}}, is available for a peer-to-peer review.

Sincerely,
{{staffName}}
{{clinicName}}
`;
