"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RequestForm } from "@/components/request-form";
import { useStore } from "@/components/store";
import { StatusPill, ToneBanner } from "@/components/status-pill";
import { Button, Field, Panel, SelectInput, TextArea, TextInput } from "@/components/ui";
import { useNow, useTitle } from "@/components/use-now";
import { APPEAL_WINDOW_NOTE, PART_B_NOTE, TIMEFRAME_DISCLAIMER } from "@/lib/copy";
import { checklistFor, checklistProgress } from "@/lib/checklists";
import { addCalendarDays, formatStamp } from "@/lib/dates";
import { followUpState, summarize } from "@/lib/deadlines";
import { KIND_LABEL, PLAN_LABEL, STATUS_LABEL, URGENCY_LABEL } from "@/lib/labels";
import { STATUSES } from "@/lib/types";
import type { Status } from "@/lib/types";

export function RequestScreen() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const router = useRouter();
  const now = useNow();
  const { ready, snapshot, patchRequest, removeRequest } = useStore();
  const request = snapshot?.requests.find((item) => item.id === id) ?? null;
  const [editing, setEditing] = useState(false);
  const [log, setLog] = useState({ at: "", spokeWith: "", referenceNumber: "", note: "" });
  useTitle(request ? request.patientRef : "Request");

  if (!ready || !now || !snapshot) return <p className="font-bold">Opening the request…</p>;
  if (!request) {
    return (
      <div className="grid gap-3">
        <h1 className="text-2xl font-extrabold">That request is not on this device.</h1>
        <Link href="/" className="font-extrabold underline">
          Back to the queue
        </Link>
      </div>
    );
  }

  const summary = summarize(request, snapshot.settings, now);
  const progress = checklistProgress(request.checklist);
  const follow = followUpState(request, now);
  const pct = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);

  function setStatus(status: Status) {
    patchRequest(request!.id, (current) => {
      if (status !== "draft" && status !== "approved" && !current.dateSubmitted && status !== "denied" && status !== "appeal") {
        return {
          ...current,
          status,
          dateSubmitted: todayStamp(now!),
          receivedTime: timeStamp(now!),
        };
      }
      return { ...current, status };
    });
  }

  return (
    <div className="grid gap-4">
      <header className="grid gap-2">
        <p className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
          {PLAN_LABEL[request.planType]} · {KIND_LABEL[request.kind]}
          {request.urgency === "expedited" ? " · Expedited" : ""}
          {request.sample ? " · Sample" : ""}
        </p>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight">{request.patientRef}</h1>
          <StatusPill status={request.status} />
        </div>
        <p className="text-lg font-bold">{request.item}</p>
        <p className="text-sm text-muted-foreground">
          {request.code || "No code"} · {request.payer}
        </p>
        <Field label="Status">
          <SelectInput value={request.status} onChange={(event) => setStatus(event.target.value as Status)} aria-label="Status">
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {STATUS_LABEL[item]}
              </option>
            ))}
          </SelectInput>
        </Field>
      </header>

      <Panel id="deadline" title="Decision clock">
        <ToneBanner tone={summary.tone}>{summary.headline}</ToneBanner>
        {summary.detail ? <p className="text-sm leading-6">{summary.detail}</p> : null}
        {request.clock === "part_b_drug" ? <p className="text-sm leading-6">{PART_B_NOTE}</p> : null}
        <p className="text-xs font-semibold leading-5 text-muted-foreground">{TIMEFRAME_DISCLAIMER}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date the plan received it">
            <TextInput
              type="date"
              value={request.dateSubmitted}
              onChange={(event) => patchRequest(request.id, (current) => ({ ...current, dateSubmitted: event.target.value }))}
            />
          </Field>
          <Field label="Time received">
            <TextInput
              type="time"
              value={request.receivedTime}
              onChange={(event) => patchRequest(request.id, (current) => ({ ...current, receivedTime: event.target.value }))}
            />
          </Field>
        </div>
        {summary.rule ? (
          <p className="text-sm">
            Using <span className="font-extrabold">{summary.rule.amount}</span>{" "}
            {summary.rule.unit === "hours" ? "hours" : "calendar days"} from {request.dateSubmitted || "the receipt date"} at{" "}
            {request.receivedTime || "08:00"}.
          </p>
        ) : null}
      </Panel>

      <section id="checklist" className="rounded-3xl bg-card p-4 shadow-card">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-extrabold">Documentation checklist</h2>
          <p className="text-sm font-extrabold tabular">
            {progress.done}/{progress.total}
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
          <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm font-bold text-muted-foreground">
          {progress.done} of {progress.total} commonly needed items marked on file.
          {request.checklistKind !== request.kind ? ` This list is still the ${KIND_LABEL[request.checklistKind].toLowerCase()} checklist.` : ""}
        </p>
        {request.checklistKind !== request.kind ? (
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() =>
              patchRequest(request.id, (current) => ({
                ...current,
                checklistKind: current.kind,
                checklist: checklistFor(current.kind),
              }))
            }
          >
            Replace with the {KIND_LABEL[request.kind].toLowerCase()} checklist
          </Button>
        ) : null}
        <ul className="mt-3 grid gap-3">
          {request.checklist.map((item) => (
            <li key={item.id} className="rounded-2xl bg-secondary/70 p-3">
              <label className="flex items-start gap-3 text-sm font-bold">
                <input
                  type="checkbox"
                  className="mt-1 size-5"
                  checked={item.done}
                  onChange={(event) =>
                    patchRequest(request.id, (current) => ({
                      ...current,
                      checklist: current.checklist.map((check) =>
                        check.id === item.id ? { ...check, done: event.target.checked } : check,
                      ),
                    }))
                  }
                />
                <span>
                  {item.label}
                  <span className="mt-1 block text-xs font-semibold text-muted-foreground">{item.hint}</span>
                </span>
              </label>
              <label className="mt-2 grid gap-1 text-xs font-bold text-muted-foreground">
                Note
                <TextInput
                  value={item.note}
                  placeholder="Dates, where the file is, or what is still missing"
                  aria-label={`Note for ${item.label}`}
                  onChange={(event) =>
                    patchRequest(request.id, (current) => ({
                      ...current,
                      checklist: current.checklist.map((check) =>
                        check.id === item.id ? { ...check, note: event.target.value } : check,
                      ),
                    }))
                  }
                />
              </label>
            </li>
          ))}
        </ul>
      </section>

      <Panel id="follow-up" title="Follow-up">
        {follow === "today" ? <ToneBanner tone="soon">Follow up today.</ToneBanner> : null}
        {follow === "overdue" ? <ToneBanner tone="overdue">This follow-up date has passed.</ToneBanner> : null}
        <Field label="Follow-up date">
          <TextInput
            type="date"
            value={request.followUpOn}
            onChange={(event) =>
              patchRequest(request.id, (current) => ({ ...current, followUpOn: event.target.value, followUpDone: false }))
            }
          />
        </Field>
        <Field label="What to do">
          <TextArea
            value={request.followUpNote}
            rows={2}
            onChange={(event) => patchRequest(request.id, (current) => ({ ...current, followUpNote: event.target.value }))}
          />
        </Field>
        <Button
          variant="secondary"
          disabled={!request.followUpOn || request.followUpDone}
          onClick={() => patchRequest(request.id, (current) => ({ ...current, followUpDone: true }))}
        >
          {request.followUpDone ? "Follow-up done" : "Mark follow-up done"}
        </Button>
      </Panel>

      <section id="log" className="rounded-3xl bg-card p-4 shadow-card">
        <h2 className="text-lg font-extrabold">Call log</h2>
        <p className="mt-1 text-sm text-muted-foreground">Date, who you spoke with, and the reference number they gave you.</p>
        <form
          className="mt-3 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!log.spokeWith.trim() && !log.note.trim() && !log.referenceNumber.trim()) return;
            const at = log.at ? new Date(log.at).toISOString() : new Date().toISOString();
            patchRequest(request.id, (current) => ({
              ...current,
              logs: [
                {
                  id: crypto.randomUUID(),
                  at,
                  spokeWith: log.spokeWith.trim(),
                  referenceNumber: log.referenceNumber.trim(),
                  note: log.note.trim(),
                },
                ...current.logs,
              ],
            }));
            setLog({ at: "", spokeWith: "", referenceNumber: "", note: "" });
          }}
        >
          <Field label="When">
            <TextInput type="datetime-local" value={log.at} onChange={(event) => setLog({ ...log, at: event.target.value })} />
          </Field>
          <Field label="Who you spoke with">
            <TextInput value={log.spokeWith} onChange={(event) => setLog({ ...log, spokeWith: event.target.value })} placeholder="J. Alvarez, UM intake" />
          </Field>
          <Field label="Reference number">
            <TextInput value={log.referenceNumber} onChange={(event) => setLog({ ...log, referenceNumber: event.target.value })} placeholder="UM-44192" />
          </Field>
          <Field label="Note">
            <TextArea value={log.note} rows={2} onChange={(event) => setLog({ ...log, note: event.target.value })} />
          </Field>
          <Button type="submit">Add to the log</Button>
        </form>
        <ul className="mt-4 grid gap-3">
          {request.logs.length === 0 ? <li className="text-sm text-muted-foreground">No calls logged yet.</li> : null}
          {request.logs.map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-secondary/70 p-3 text-sm">
              <p className="font-extrabold">{formatStamp(entry.at)}</p>
              <p>{entry.spokeWith || "Name not recorded"}</p>
              {entry.referenceNumber ? <p className="font-bold">Ref {entry.referenceNumber}</p> : null}
              {entry.note ? <p className="mt-1 leading-6">{entry.note}</p> : null}
              <Button
                variant="ghost"
                className="mt-1 px-0"
                onClick={() =>
                  patchRequest(request.id, (current) => ({
                    ...current,
                    logs: current.logs.filter((item) => item.id !== entry.id),
                  }))
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section id="denial" className="rounded-3xl bg-card p-4 shadow-card">
        <h2 className="text-lg font-extrabold">Denial and appeal</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Record the reason from the notice, then pick the next step. Generating a letter does not file the appeal.
        </p>
        <div className="mt-3 grid gap-3">
          <Field label="Denial date">
            <TextInput
              type="date"
              value={request.denialDate}
              onChange={(event) => patchRequest(request.id, (current) => ({ ...current, denialDate: event.target.value }))}
            />
          </Field>
          <Field label="Denial reason" hint="Copy the reason from the notice, not a paraphrase you cannot defend.">
            <TextArea
              value={request.denialReason}
              rows={3}
              onChange={(event) => patchRequest(request.id, (current) => ({ ...current, denialReason: event.target.value }))}
            />
          </Field>
          <Field label="Appeal deadline">
            <TextInput
              type="date"
              value={request.appealDeadline}
              onChange={(event) => patchRequest(request.id, (current) => ({ ...current, appealDeadline: event.target.value }))}
            />
          </Field>
          <Button
            variant="secondary"
            disabled={!request.denialDate}
            onClick={() => {
              const next = addCalendarDays(request.denialDate, 60);
              if (next) patchRequest(request.id, (current) => ({ ...current, appealDeadline: next }));
            }}
          >
            Use 60 calendar days from the denial date
          </Button>
          <p className="text-xs font-semibold leading-5 text-muted-foreground">{APPEAL_WINDOW_NOTE}</p>
          <ol className="grid gap-3">
            <li className="rounded-2xl bg-secondary/70 p-3">
              <h3 className="font-extrabold">1. Peer-to-peer</h3>
              <p className="mt-1 text-sm leading-6">
                Ask for the plan&apos;s peer-to-peer line. The ordering provider is usually the person who has to be on the call. Log the reviewer and the reference number.
              </p>
              <Button className="mt-2" variant="secondary" onClick={() => setStatus("peer_to_peer")}>
                Set status to peer-to-peer
              </Button>
            </li>
            <li className="rounded-2xl bg-secondary/70 p-3">
              <h3 className="font-extrabold">2. Appeal</h3>
              <p className="mt-1 text-sm leading-6">
                File inside the deadline on the notice. Attach the records the denial says were missing, then send the appeal letter after you read it.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setStatus("appeal")}>
                  Set status to appeal
                </Button>
                <Link
                  href={`/letter?id=${encodeURIComponent(request.id)}&type=appeal`}
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-extrabold text-primary-foreground"
                >
                  Write the appeal letter
                </Link>
              </div>
            </li>
            <li className="rounded-2xl bg-secondary/70 p-3">
              <h3 className="font-extrabold">3. Missing information</h3>
              <p className="mt-1 text-sm leading-6">
                If the plan is waiting on records, mark the request pending and finish the unchecked items above. That does not pause the original clock.
              </p>
              <Button
                className="mt-2"
                variant="secondary"
                onClick={() => {
                  setStatus("pending_info");
                  document.getElementById("checklist")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                Set status to pending info
              </Button>
            </li>
          </ol>
        </div>
      </section>

      <Panel id="letters" title="Letters">
        <p className="text-sm leading-6">Both letters fill from the fields on this request. You can edit the template in Settings.</p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/letter?id=${encodeURIComponent(request.id)}&type=lmn`}
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-extrabold text-primary-foreground"
          >
            Letter of medical necessity
          </Link>
          <Link
            href={`/letter?id=${encodeURIComponent(request.id)}&type=appeal`}
            className="inline-flex min-h-11 items-center rounded-full bg-secondary px-4 text-sm font-extrabold"
          >
            Appeal letter
          </Link>
        </div>
      </Panel>

      <section className="rounded-3xl bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Request details</h2>
          <Button variant="secondary" onClick={() => setEditing((value) => !value)}>
            {editing ? "Close editor" : "Edit"}
          </Button>
        </div>
        {editing ? (
          <div className="mt-3">
            <RequestForm
              initial={request}
              mode="edit"
              onCancel={() => setEditing(false)}
              onSubmit={(next) => {
                patchRequest(request.id, () => next);
                setEditing(false);
              }}
            />
          </div>
        ) : (
          <dl className="mt-3 grid gap-2 text-sm">
            <Detail term="Provider" value={request.orderingProvider || "Not recorded"} />
            <Detail term="ICD-10" value={request.icd10 || "Not recorded"} />
            <Detail term="Urgency" value={URGENCY_LABEL[request.urgency]} />
            <Detail term="Clinical rationale" value={request.clinicalRationale || "Not recorded"} />
            <Detail term="Tried or failed" value={request.triedTherapies || "Not recorded"} />
          </dl>
        )}
      </section>

      <Button
        variant="danger"
        onClick={() => {
          if (window.confirm("Delete this request from this device?")) {
            removeRequest(request.id);
            router.push("/");
          }
        }}
      >
        Delete request
      </Button>
    </div>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-extrabold text-muted-foreground uppercase">{term}</dt>
      <dd className="leading-6">{value}</dd>
    </div>
  );
}

function todayStamp(now: Date) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function timeStamp(now: Date) {
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}
