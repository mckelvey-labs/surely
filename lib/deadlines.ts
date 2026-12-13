import { CALENDAR_CLOCK_NOTE, HOUR_CLOCK_NOTE, PENDING_CLOCK_NOTE } from "@/lib/copy";
import { endOfDay, formatWhen, parseLocalDateTime } from "@/lib/dates";
import { ruleFor } from "@/lib/timeframes";
import type { Attention, ClockSummary, PaRequest, Settings } from "@/lib/types";

const DECISION_STATUSES = new Set<PaRequest["status"]>(["submitted", "pending_info", "peer_to_peer"]);

export function toneFor(due: Date, now: Date, soonHours: number): Attention {
  const remaining = due.getTime() - now.getTime();
  if (remaining < 0) return "overdue";
  const windowMs = Math.max(1, soonHours) * 3_600_000;
  if (remaining <= windowMs) return "soon";
  return "ok";
}

export function decisionDue(request: Pick<PaRequest, "status" | "dateSubmitted" | "receivedTime">, rule: { amount: number; unit: "hours" | "calendar_days" } | undefined): Date | null {
  if (!rule || request.status === "draft" || !request.dateSubmitted) return null;
  const received = parseLocalDateTime(request.dateSubmitted, request.receivedTime || "08:00");
  if (!received) return null;
  if (rule.unit === "hours") return new Date(received.getTime() + rule.amount * 3_600_000);
  return new Date(received.getFullYear(), received.getMonth(), received.getDate() + rule.amount, 23, 59, 0, 0);
}

export function followUpState(request: PaRequest, now: Date): "overdue" | "today" | "upcoming" | "none" {
  if (request.followUpDone || !request.followUpOn || request.status === "approved") return "none";
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (request.followUpOn < today) return "overdue";
  if (request.followUpOn === today) return "today";
  return "upcoming";
}

export function summarize(request: PaRequest, settings: Settings, now: Date): ClockSummary {
  const rule = ruleFor(request, settings.rules);
  const due = decisionDue(request, rule);

  if (request.status === "draft") {
    return {
      due: null,
      tone: "none",
      headline: "Draft. The clock starts when you mark it submitted.",
      detail: rule ? rule.title : "",
      rule,
    };
  }

  if (request.status === "approved") {
    return {
      due,
      tone: "none",
      headline: "Approved. Nothing is waiting on a clock.",
      detail: due ? `The original decision date on this tracker was ${formatWhen(due, now)}.` : "",
      rule,
    };
  }

  if (request.status === "denied" || request.status === "appeal") {
    const appealDue = endOfDay(request.appealDeadline);
    if (!appealDue) {
      return {
        due: null,
        tone: "none",
        headline: "No appeal deadline on file.",
        detail: "Enter the deadline printed on the denial notice.",
        rule,
      };
    }
    const tone = toneFor(appealDue, now, settings.dueSoonHours);
    const when = formatWhen(appealDue, now);
    const headline =
      tone === "overdue"
        ? `Appeal deadline passed ${when}.`
        : tone === "soon"
          ? `Appeal due ${when}.`
          : `Appeal deadline ${when}.`;
    return {
      due: appealDue,
      tone,
      headline,
      detail: "This is the appeal filing date saved on the tracker. The notice controls if the dates differ.",
      rule,
    };
  }

  if (!DECISION_STATUSES.has(request.status)) {
    return { due, tone: "none", headline: "No open clock.", detail: "", rule };
  }

  if (!request.dateSubmitted) {
    return {
      due: null,
      tone: "none",
      headline: "No receipt date. Add the date the plan received the request.",
      detail: "",
      rule,
    };
  }

  if (!rule || !due) {
    return {
      due: null,
      tone: "none",
      headline: "No timeframe is saved for this plan and urgency.",
      detail: "Add one in Settings, then check this request again.",
      rule,
    };
  }

  const tone = toneFor(due, now, settings.dueSoonHours);
  const when = formatWhen(due, now);
  const headline =
    tone === "overdue" ? `Overdue. Decision was due ${when}.` : tone === "soon" ? `Due soon. Decision due ${when}.` : `Decision due ${when}.`;
  const unitNote = rule.unit === "hours" ? HOUR_CLOCK_NOTE : CALENDAR_CLOCK_NOTE;
  const pending = request.status === "pending_info" ? ` ${PENDING_CLOCK_NOTE}` : "";
  return {
    due,
    tone,
    headline,
    detail: `${rule.title}. ${rule.detail} ${unitNote}${pending}`,
    rule,
  };
}

export function isOpen(status: PaRequest["status"]): boolean {
  return status !== "approved" && status !== "draft";
}
