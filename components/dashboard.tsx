"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/components/store";
import { StatusPill, ToneBanner } from "@/components/status-pill";
import { Button, SelectInput, TextInput } from "@/components/ui";
import { useNow, useTitle } from "@/components/use-now";
import { PRIVACY_NOTICE } from "@/lib/copy";
import { checklistProgress } from "@/lib/checklists";
import { followUpState, isOpen, summarize } from "@/lib/deadlines";
import { KIND_LABEL, PLAN_LABEL, STATUS_LABEL, URGENCY_LABEL } from "@/lib/labels";
import { KINDS, PLAN_TYPES, STATUSES, URGENCIES } from "@/lib/types";
import type { PaRequest, RequestKind, PlanType, Status, Urgency } from "@/lib/types";

type Queue = "all" | "open" | "overdue" | "soon" | "followup" | "draft" | "denied" | "approved";

const QUEUES: { id: Queue; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "overdue", label: "Overdue" },
  { id: "soon", label: "Due soon" },
  { id: "followup", label: "Follow-up" },
  { id: "draft", label: "Draft" },
  { id: "denied", label: "Denied" },
  { id: "approved", label: "Approved" },
];

export function Dashboard() {
  useTitle("Queue");
  const { ready, error, saveError, snapshot, updateSettings, clearSample, resetToSample } = useStore();
  const now = useNow();
  const [queue, setQueue] = useState<Queue>("all");
  const [plan, setPlan] = useState<PlanType | "any">("any");
  const [kind, setKind] = useState<RequestKind | "any">("any");
  const [urgency, setUrgency] = useState<Urgency | "any">("any");
  const [status, setStatus] = useState<Status | "any">("any");
  const [search, setSearch] = useState("");

  const view = useMemo(() => {
    if (!snapshot || !now) return null;
    const cards = snapshot.requests.map((request) => ({
      request,
      summary: summarize(request, snapshot.settings, now),
      follow: followUpState(request, now),
    }));
    const counts = {
      all: cards.length,
      open: cards.filter((card) => isOpen(card.request.status)).length,
      overdue: cards.filter((card) => card.summary.tone === "overdue").length,
      soon: cards.filter((card) => card.summary.tone === "soon").length,
      followup: cards.filter((card) => card.follow === "today" || card.follow === "overdue").length,
      draft: cards.filter((card) => card.request.status === "draft").length,
      denied: cards.filter((card) => card.request.status === "denied").length,
      approved: cards.filter((card) => card.request.status === "approved").length,
    };
    const query = search.trim().toLowerCase();
    const visible = cards
      .filter((card) => matchQueue(queue, card))
      .filter((card) => plan === "any" || card.request.planType === plan)
      .filter((card) => kind === "any" || card.request.kind === kind)
      .filter((card) => urgency === "any" || card.request.urgency === urgency)
      .filter((card) => status === "any" || card.request.status === status)
      .filter((card) => !query || haystack(card.request).includes(query))
      .sort((a, b) => compareCards(a, b));
    return { cards, counts, visible, sample: snapshot.requests.some((request) => request.sample) };
  }, [kind, now, plan, queue, search, snapshot, status, urgency]);

  if (!ready || !now) {
    return <p className="font-bold">Opening your list…</p>;
  }

  if (error || !snapshot || !view) {
    return (
      <div className="grid gap-3">
        <h2 className="text-xl font-extrabold">Saved data could not be opened</h2>
        <p className="text-sm leading-6">{error}</p>
        <Button onClick={() => void resetToSample()}>Reset and load sample data</Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm font-semibold text-muted-foreground">Prior authorizations on this device.</p>
      {saveError ? (
        <p role="alert" className="rounded-2xl bg-[#fde2e6] px-3 py-2 text-sm font-bold text-[#6f1220]">
          {saveError}
        </p>
      ) : null}
      {snapshot.settings.privacyDismissed ? null : (
        <div className="rounded-3xl bg-accent p-4" role="note">
          <p className="font-extrabold">Not a HIPAA system</p>
          <p className="mt-1 text-sm leading-6">{PRIVACY_NOTICE}</p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => updateSettings((current) => ({ ...current, privacyDismissed: true }))}
          >
            Dismiss
          </Button>
        </div>
      )}
      {view.sample ? (
        <div className="rounded-3xl border border-border bg-card p-4" role="note">
          <p className="font-extrabold">Sample records are fictional.</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Clear them before you enter real work.</p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              if (window.confirm("Remove every fictional sample record from this device?")) clearSample();
            }}
          >
            Clear sample data
          </Button>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Queue">
        {QUEUES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={queue === item.id}
            onClick={() => setQueue(item.id)}
            className={`min-h-11 rounded-full px-3 text-sm font-extrabold ${queue === item.id ? "bg-primary text-primary-foreground" : "bg-card text-foreground shadow-card"}`}
          >
            {item.label} <span className="tabular">{view.counts[item.id]}</span>
          </button>
        ))}
      </div>
      <label className="grid gap-1 text-sm font-bold">
        Search
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Ref, payer, code, or provider"
          aria-label="Search requests"
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Filter label="Plan" value={plan} onChange={(value) => setPlan(value as PlanType | "any")}>
          <option value="any">Any plan</option>
          {PLAN_TYPES.map((item) => (
            <option key={item} value={item}>
              {PLAN_LABEL[item]}
            </option>
          ))}
        </Filter>
        <Filter label="Type" value={kind} onChange={(value) => setKind(value as RequestKind | "any")}>
          <option value="any">Any type</option>
          {KINDS.map((item) => (
            <option key={item} value={item}>
              {KIND_LABEL[item]}
            </option>
          ))}
        </Filter>
        <Filter label="Urgency" value={urgency} onChange={(value) => setUrgency(value as Urgency | "any")}>
          <option value="any">Any urgency</option>
          {URGENCIES.map((item) => (
            <option key={item} value={item}>
              {URGENCY_LABEL[item]}
            </option>
          ))}
        </Filter>
        <Filter label="Status" value={status} onChange={(value) => setStatus(value as Status | "any")}>
          <option value="any">Any status</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {STATUS_LABEL[item]}
            </option>
          ))}
        </Filter>
      </div>
      <p className="text-sm font-bold text-muted-foreground" aria-live="polite">
        {view.visible.length} {view.visible.length === 1 ? "request" : "requests"}
      </p>
      {view.visible.length === 0 ? (
        <div className="rounded-3xl bg-card p-4 shadow-card">
          <p className="font-extrabold">{snapshot.requests.length === 0 ? "No requests on this device." : "Nothing matches these filters."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {snapshot.requests.length === 0 ? (
              <Link href="/new" className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-extrabold text-primary-foreground">
                New request
              </Link>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  setQueue("all");
                  setPlan("any");
                  setKind("any");
                  setUrgency("any");
                  setStatus("any");
                  setSearch("");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>
      ) : (
        <ul className="grid gap-3">
          {view.visible.map((card) => (
            <li key={card.request.id}>
              <RequestCard card={card} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-center text-xs font-semibold leading-5 text-muted-foreground">
        On this device only. Not a HIPAA system. Use initials or an internal ID.
      </p>
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1 text-sm font-bold">
      {label}
      <SelectInput value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
        {children}
      </SelectInput>
    </label>
  );
}

function RequestCard({
  card,
}: {
  card: {
    request: PaRequest;
    summary: ReturnType<typeof summarize>;
    follow: ReturnType<typeof followUpState>;
  };
}) {
  const progress = checklistProgress(card.request.checklist);
  const pct = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);
  const follow =
    card.follow === "today" ? "Follow up today" : card.follow === "overdue" ? "Follow up overdue" : "";
  return (
    <Link
      href={`/request?id=${encodeURIComponent(card.request.id)}`}
      className="block rounded-3xl bg-card p-4 shadow-card focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <article>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
            {PLAN_LABEL[card.request.planType]} · {KIND_LABEL[card.request.kind]}
            {card.request.urgency === "expedited" ? " · Expedited" : ""}
            {card.request.sample ? " · Sample" : ""}
          </p>
          <StatusPill status={card.request.status} />
        </div>
        <h2 className="mt-1 text-lg font-extrabold tracking-tight">{card.request.patientRef}</h2>
        <p className="font-bold">{card.request.item || "Item not entered"}</p>
        <p className="text-sm text-muted-foreground">
          {card.request.code || "No code"} · {card.request.payer || "No payer"}
        </p>
        <div className="mt-3">
          <ToneBanner tone={card.summary.tone}>{card.summary.headline}</ToneBanner>
        </div>
        {follow ? <p className="mt-2 text-sm font-extrabold">{follow}</p> : null}
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
            <span>
              {progress.done} of {progress.total} checklist items
            </span>
            <span className="tabular">{pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
            <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </article>
    </Link>
  );
}

function haystack(request: PaRequest) {
  return [
    request.patientRef,
    request.payer,
    request.item,
    request.code,
    request.icd10,
    request.orderingProvider,
    request.denialReason,
    ...request.logs.flatMap((log) => [log.spokeWith, log.referenceNumber, log.note]),
  ]
    .join(" ")
    .toLowerCase();
}

function matchQueue(
  queue: Queue,
  card: { request: PaRequest; summary: ReturnType<typeof summarize>; follow: ReturnType<typeof followUpState> },
) {
  if (queue === "all") return true;
  if (queue === "open") return isOpen(card.request.status);
  if (queue === "overdue") return card.summary.tone === "overdue";
  if (queue === "soon") return card.summary.tone === "soon";
  if (queue === "followup") return card.follow === "today" || card.follow === "overdue";
  if (queue === "draft") return card.request.status === "draft";
  if (queue === "denied") return card.request.status === "denied";
  return card.request.status === "approved";
}

function compareCards(
  a: { request: PaRequest; summary: ReturnType<typeof summarize>; follow: ReturnType<typeof followUpState> },
  b: { request: PaRequest; summary: ReturnType<typeof summarize>; follow: ReturnType<typeof followUpState> },
) {
  const rank = (card: typeof a) => {
    if (card.summary.tone === "overdue") return 0;
    if (card.summary.tone === "soon") return 1;
    if (card.follow === "overdue" || card.follow === "today") return 2;
    if (card.request.status === "draft") return 5;
    if (card.request.status === "approved") return 6;
    return 3;
  };
  const difference = rank(a) - rank(b);
  if (difference !== 0) return difference;
  const aDue = a.summary.due?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const bDue = b.summary.due?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return aDue - bDue;
}
