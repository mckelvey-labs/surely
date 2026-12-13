"use client";

import { useState } from "react";
import { checklistFor } from "@/lib/checklists";
import { KIND_LABEL, PLAN_LABEL, STATUS_LABEL, URGENCY_LABEL, referenceWarning } from "@/lib/labels";
import { KINDS, PLAN_TYPES, STATUSES, URGENCIES } from "@/lib/types";
import type { PaRequest, RequestKind } from "@/lib/types";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";

type Errors = Partial<Record<"patientRef" | "payer" | "item", string>>;

export function RequestForm({
  initial,
  mode,
  onCancel,
  onSubmit,
}: {
  initial: PaRequest;
  mode: "create" | "edit";
  onCancel?: () => void;
  onSubmit: (request: PaRequest, intent: "draft" | "submitted" | "save") => void;
}) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const warning = referenceWarning(form.patientRef);
  const checklistStale = form.kind !== form.checklistKind;

  function patch(partial: Partial<PaRequest>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  function changeKind(kind: RequestKind) {
    setForm((current) => {
      const pristine =
        current.checklist.every((item) => !item.done && !item.note.trim()) && current.checklistKind === current.kind;
      if (!pristine) return { ...current, kind };
      return { ...current, kind, checklistKind: kind, checklist: checklistFor(kind) };
    });
  }

  function validate(intent: "draft" | "submitted" | "save") {
    const next: Errors = {};
    if (!form.patientRef.trim()) next.patientRef = "Enter initials or an internal ID.";
    if (!form.payer.trim()) next.payer = "Enter the payer.";
    if (!form.item.trim()) next.item = "Enter the item or service.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const clock = form.planType === "medicare_advantage" && form.kind === "medication" ? form.clock : "plan";
    let nextForm = { ...form, patientRef: form.patientRef.trim(), payer: form.payer.trim(), item: form.item.trim(), clock };
    if (intent === "submitted" && !nextForm.dateSubmitted) {
      const now = new Date();
      nextForm = {
        ...nextForm,
        status: "submitted",
        dateSubmitted: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
        receivedTime: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
      };
    }
    if (intent === "draft") nextForm = { ...nextForm, status: "draft" };
    onSubmit(nextForm, intent);
  }

  return (
    <form
      className="grid gap-4"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const intent = submitter?.value === "submitted" || submitter?.value === "draft" || submitter?.value === "save" ? submitter.value : "save";
        validate(intent);
      }}
    >
      {Object.keys(errors).length ? (
        <p role="alert" className="rounded-2xl bg-[#fde2e6] px-3 py-2 text-sm font-bold text-[#6f1220]">
          Add the missing fields before saving.
        </p>
      ) : null}
      <section className="grid gap-3 rounded-3xl bg-card p-4 shadow-card">
        <h2 className="text-lg font-extrabold">Who and which plan</h2>
        <Field
          label="Patient reference"
          hint="Initials or an internal ID. Do not enter a full name, member number, address, or date of birth."
          error={errors.patientRef}
        >
          <TextInput
            value={form.patientRef}
            onChange={(event) => patch({ patientRef: event.target.value })}
            placeholder="M.R. (INT-10482)"
            aria-invalid={Boolean(errors.patientRef)}
            required
          />
        </Field>
        {warning ? <p className="text-sm font-bold text-[#8a5a00]">{warning}</p> : null}
        <Field label="Payer" error={errors.payer}>
          <TextInput
            value={form.payer}
            onChange={(event) => patch({ payer: event.target.value })}
            placeholder="Northwind Medicare Advantage"
            aria-invalid={Boolean(errors.payer)}
            required
          />
        </Field>
        <Field label="Plan type">
          <SelectInput value={form.planType} onChange={(event) => patch({ planType: event.target.value as PaRequest["planType"] })}>
            {PLAN_TYPES.map((item) => (
              <option key={item} value={item}>
                {PLAN_LABEL[item]}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Ordering provider">
          <TextInput
            value={form.orderingProvider}
            onChange={(event) => patch({ orderingProvider: event.target.value })}
            placeholder="A. Chen, MD"
          />
        </Field>
      </section>
      <section className="grid gap-3 rounded-3xl bg-card p-4 shadow-card">
        <h2 className="text-lg font-extrabold">What was requested</h2>
        <Field label="Request type">
          <SelectInput value={form.kind} onChange={(event) => changeKind(event.target.value as RequestKind)}>
            {KINDS.map((item) => (
              <option key={item} value={item}>
                {KIND_LABEL[item]}
              </option>
            ))}
          </SelectInput>
        </Field>
        {checklistStale ? (
          <div className="rounded-2xl bg-secondary p-3 text-sm">
            <p className="font-bold">The checklist is still the {KIND_LABEL[form.checklistKind].toLowerCase()} list.</p>
            <Button
              variant="secondary"
              className="mt-2"
              onClick={() => patch({ checklistKind: form.kind, checklist: checklistFor(form.kind) })}
            >
              Replace it with the {KIND_LABEL[form.kind].toLowerCase()} list
            </Button>
          </div>
        ) : (
          <p className="text-xs font-semibold text-muted-foreground">
            A {KIND_LABEL[form.kind].toLowerCase()} documentation checklist is saved with this request.
          </p>
        )}
        <Field label="Item or service" hint="What you are asking the plan to approve." error={errors.item}>
          <TextInput
            value={form.item}
            onChange={(event) => patch({ item: event.target.value })}
            placeholder="MRI lumbar spine without contrast"
            aria-invalid={Boolean(errors.item)}
            required
          />
        </Field>
        <Field label="CPT, HCPCS, or drug" hint="The code or the drug name and strength.">
          <TextInput value={form.code} onChange={(event) => patch({ code: event.target.value })} placeholder="72148 or semaglutide 2 mg" />
        </Field>
        <Field label="ICD-10 codes" hint="Separate codes with commas. Example: M54.16, M51.26">
          <TextInput value={form.icd10} onChange={(event) => patch({ icd10: event.target.value })} placeholder="M54.16, M51.26" />
        </Field>
        <Field label="Urgency">
          <SelectInput value={form.urgency} onChange={(event) => patch({ urgency: event.target.value as PaRequest["urgency"] })}>
            {URGENCIES.map((item) => (
              <option key={item} value={item}>
                {URGENCY_LABEL[item]}
              </option>
            ))}
          </SelectInput>
        </Field>
        {form.planType === "medicare_advantage" && form.kind === "medication" ? (
          <Field
            label="Decision clock"
            hint="Part B drugs often use 72 hours standard and 24 hours expedited. Service requests use the 7-day standard clock."
          >
            <SelectInput value={form.clock} onChange={(event) => patch({ clock: event.target.value as PaRequest["clock"] })}>
              <option value="plan">Medicare Advantage service request</option>
              <option value="part_b_drug">Medicare Advantage Part B drug</option>
            </SelectInput>
          </Field>
        ) : null}
        {mode === "edit" ? (
          <Field label="Status">
            <SelectInput value={form.status} onChange={(event) => patch({ status: event.target.value as PaRequest["status"] })}>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {STATUS_LABEL[item]}
                </option>
              ))}
            </SelectInput>
          </Field>
        ) : null}
      </section>
      <section className="grid gap-3 rounded-3xl bg-card p-4 shadow-card">
        <h2 className="text-lg font-extrabold">Receipt and letter notes</h2>
        <Field label="Date the plan received it" hint="Leave blank on a draft. The decision clock uses this date.">
          <TextInput type="date" value={form.dateSubmitted} onChange={(event) => patch({ dateSubmitted: event.target.value })} />
        </Field>
        <Field label="Time received" hint="Hour clocks start at this time. The default is 8:00 AM if you are not sure.">
          <TextInput type="time" value={form.receivedTime} onChange={(event) => patch({ receivedTime: event.target.value })} />
        </Field>
        <Field label="Clinical rationale" hint="This is pasted into the letter of medical necessity and the appeal letter.">
          <TextArea value={form.clinicalRationale} onChange={(event) => patch({ clinicalRationale: event.target.value })} rows={4} />
        </Field>
        <Field label="Tried, failed, or not appropriate" hint="Include drug names and dates when you have them.">
          <TextArea value={form.triedTherapies} onChange={(event) => patch({ triedTherapies: event.target.value })} rows={3} />
        </Field>
      </section>
      <div className="flex flex-wrap gap-2">
        {mode === "create" ? (
          <>
            <Button type="submit" value="draft" variant="secondary">
              Save draft
            </Button>
            <Button type="submit" value="submitted">
              Save and mark submitted
            </Button>
          </>
        ) : (
          <Button type="submit" value="save">
            Save changes
          </Button>
        )}
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
