import type { ClockMode, DecisionRule, PlanType, Urgency } from "@/lib/types";

type RuleSeed = {
  id: string;
  planType: PlanType;
  urgency: Urgency;
  clock: ClockMode;
  amount: number;
  unit: DecisionRule["unit"];
  title: string;
  detail: string;
};

const SEEDS: RuleSeed[] = [
  {
    id: "part_d_standard",
    planType: "part_d",
    urgency: "standard",
    clock: "plan",
    amount: 72,
    unit: "hours",
    title: "Medicare Part D coverage determination, standard",
    detail: "Typical CMS timeframe: 72 hours from receipt.",
  },
  {
    id: "part_d_expedited",
    planType: "part_d",
    urgency: "expedited",
    clock: "plan",
    amount: 24,
    unit: "hours",
    title: "Medicare Part D coverage determination, expedited",
    detail: "Typical CMS timeframe: 24 hours from receipt.",
  },
  {
    id: "medicare_advantage_standard",
    planType: "medicare_advantage",
    urgency: "standard",
    clock: "plan",
    amount: 7,
    unit: "calendar_days",
    title: "Medicare Advantage service request, standard",
    detail: "Typical CMS timeframe for a standard organization determination: 7 calendar days.",
  },
  {
    id: "medicare_advantage_expedited",
    planType: "medicare_advantage",
    urgency: "expedited",
    clock: "plan",
    amount: 72,
    unit: "hours",
    title: "Medicare Advantage service request, expedited",
    detail: "Typical CMS timeframe: 72 hours from receipt.",
  },
  {
    id: "medicare_advantage_part_b_standard",
    planType: "medicare_advantage",
    urgency: "standard",
    clock: "part_b_drug",
    amount: 72,
    unit: "hours",
    title: "Medicare Advantage Part B drug, standard",
    detail: "Typical CMS timeframe: 72 hours, closer to a Part D coverage determination than to a 7-day service request.",
  },
  {
    id: "medicare_advantage_part_b_expedited",
    planType: "medicare_advantage",
    urgency: "expedited",
    clock: "part_b_drug",
    amount: 24,
    unit: "hours",
    title: "Medicare Advantage Part B drug, expedited",
    detail: "Typical CMS timeframe: 24 hours.",
  },
  {
    id: "commercial_standard",
    planType: "commercial",
    urgency: "standard",
    clock: "plan",
    amount: 15,
    unit: "calendar_days",
    title: "Commercial plan, standard",
    detail: "A common contractual timeframe is 15 calendar days. Plans differ.",
  },
  {
    id: "commercial_expedited",
    planType: "commercial",
    urgency: "expedited",
    clock: "plan",
    amount: 72,
    unit: "hours",
    title: "Commercial plan, expedited",
    detail: "A common urgent timeframe is 72 hours. Plans differ.",
  },
  {
    id: "medicaid_standard",
    planType: "medicaid",
    urgency: "standard",
    clock: "plan",
    amount: 14,
    unit: "calendar_days",
    title: "Medicaid managed care, standard",
    detail: "A common federal managed-care timeframe is 14 calendar days. State rules differ.",
  },
  {
    id: "medicaid_expedited",
    planType: "medicaid",
    urgency: "expedited",
    clock: "plan",
    amount: 72,
    unit: "hours",
    title: "Medicaid managed care, expedited",
    detail: "A common expedited timeframe is 72 hours. State rules differ.",
  },
];

export function defaultRules(): DecisionRule[] {
  return SEEDS.map((rule) => ({ ...rule }));
}

export function ruleFor(
  request: { planType: PlanType; urgency: Urgency; clock: ClockMode },
  rules: DecisionRule[],
): DecisionRule | undefined {
  const clock: ClockMode =
    request.planType === "medicare_advantage" && request.clock === "part_b_drug" ? "part_b_drug" : "plan";
  return rules.find((rule) => rule.planType === request.planType && rule.urgency === request.urgency && rule.clock === clock);
}
