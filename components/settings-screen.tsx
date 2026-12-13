"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store";
import { Button, Field, Panel, SelectInput, TextArea, TextInput } from "@/components/ui";
import { useTitle } from "@/components/use-now";
import { exportBackup, exportCsv, parseBackup } from "@/lib/backup";
import { APPEAL_WINDOW_NOTE, PART_B_NOTE, PRIVACY_NOTICE, TIMEFRAME_DISCLAIMER } from "@/lib/copy";
import { formatIsoDate } from "@/lib/dates";
import { downloadText } from "@/lib/download";
import { PLACEHOLDERS, DEFAULT_APPEAL, DEFAULT_LMN } from "@/lib/templates";
import { defaultRules } from "@/lib/timeframes";
import { UNIT_LABEL } from "@/lib/labels";
import { TIME_UNITS } from "@/lib/types";
import type { DecisionRule, Settings } from "@/lib/types";

export function SettingsScreen() {
  useTitle("Settings");
  const store = useStore();
  if (!store.ready) return <p className="font-bold">Opening settings…</p>;
  if (store.error || !store.snapshot) {
    return (
      <div className="grid gap-3">
        <h1 className="text-2xl font-extrabold">Saved data could not be opened</h1>
        <p>{store.error}</p>
        <Button onClick={() => void store.resetToSample()}>Reset and load sample data</Button>
      </div>
    );
  }
  return <SettingsBody settings={store.snapshot.settings} requestCount={store.snapshot.requests.length} sampleCount={store.snapshot.requests.filter((item) => item.sample).length} />;
}

function SettingsBody({ settings, requestCount, sampleCount }: { settings: Settings; requestCount: number; sampleCount: number }) {
  const { updateSettings, replaceSnapshot, clearSample, restoreSample, clearAll, snapshot } = useStore();
  const [office, setOffice] = useState({
    clinicName: settings.clinicName,
    staffName: settings.staffName,
    clinicPhone: settings.clinicPhone,
    clinicFax: settings.clinicFax,
  });
  const [rules, setRules] = useState(settings.rules);
  const [soon, setSoon] = useState(String(settings.dueSoonHours));
  const [lmn, setLmn] = useState(settings.lmnTemplate);
  const [appeal, setAppeal] = useState(settings.appealTemplate);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [installEvent, setInstallEvent] = useState<Event | null>(null);
  const [installReady, setInstallReady] = useState(false);

  useInstall(setInstallEvent, setInstallReady);

  function saveOffice() {
    updateSettings((current) => ({ ...current, ...office }));
    setMessage("Office details saved on this device.");
    setError("");
  }

  function saveRules() {
    const dueSoonHours = Number(soon);
    if (!Number.isInteger(dueSoonHours) || dueSoonHours < 1 || dueSoonHours > 168) {
      setError("Due soon must be a whole number of hours from 1 to 168.");
      return;
    }
    for (const rule of rules) {
      if (!Number.isInteger(rule.amount) || rule.amount < 1) {
        setError(`${rule.title} needs a whole number greater than zero.`);
        return;
      }
      if (rule.unit === "hours" && rule.amount > 2160) {
        setError(`${rule.title} is above 2,160 hours.`);
        return;
      }
      if (rule.unit === "calendar_days" && rule.amount > 180) {
        setError(`${rule.title} is above 180 calendar days.`);
        return;
      }
    }
    updateSettings((current) => ({ ...current, rules, dueSoonHours }));
    setMessage("Timeframes saved on this device.");
    setError("");
  }

  async function onImport(file: File) {
    const text = await file.text();
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      setError(parsed.error);
      setMessage("");
      return;
    }
    const replace = window.confirm(`Replace all ${requestCount} requests and the settings on this device with this file?`);
    if (!replace || !snapshot) return;
    replaceSnapshot(parsed.snapshot);
    const next = parsed.snapshot.settings;
    setOffice({
      clinicName: next.clinicName,
      staffName: next.staffName,
      clinicPhone: next.clinicPhone,
      clinicFax: next.clinicFax,
    });
    setRules(next.rules);
    setSoon(String(next.dueSoonHours));
    setLmn(next.lmnTemplate);
    setAppeal(next.appealTemplate);
    setMessage(`Imported ${parsed.snapshot.requests.length} requests.`);
    setError("");
  }

  const serviceRules = rules.filter((rule) => rule.clock === "plan");
  const drugRules = rules.filter((rule) => rule.clock === "part_b_drug");

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
      {message ? (
        <p role="status" className="rounded-2xl bg-[#e7f7f4] px-3 py-2 text-sm font-bold text-[#0b3b45]">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-2xl bg-[#fde2e6] px-3 py-2 text-sm font-bold text-[#6f1220]">
          {error}
        </p>
      ) : null}

      <Panel title="Office details for letters">
        <p className="text-sm leading-6 text-muted-foreground">These lines are typed into letters on this device. They are not sent anywhere.</p>
        <Field label="Office name">
          <TextInput value={office.clinicName} onChange={(event) => setOffice({ ...office, clinicName: event.target.value })} />
        </Field>
        <Field label="Your name">
          <TextInput value={office.staffName} onChange={(event) => setOffice({ ...office, staffName: event.target.value })} />
        </Field>
        <Field label="Phone">
          <TextInput value={office.clinicPhone} onChange={(event) => setOffice({ ...office, clinicPhone: event.target.value })} inputMode="tel" />
        </Field>
        <Field label="Fax">
          <TextInput value={office.clinicFax} onChange={(event) => setOffice({ ...office, clinicFax: event.target.value })} inputMode="tel" />
        </Field>
        <Button onClick={saveOffice}>Save office details</Button>
      </Panel>

      <Panel title="Decision timeframes">
        <p className="text-sm leading-6">{TIMEFRAME_DISCLAIMER}</p>
        <Field label="Highlight as due soon inside this many hours" hint="Default is 24. Expedited requests often stay in this window for their whole clock.">
          <TextInput inputMode="numeric" value={soon} onChange={(event) => setSoon(event.target.value)} />
        </Field>
        <RuleList rules={serviceRules} onChange={setRules} />
        <h3 className="font-extrabold">Part B drug clock</h3>
        <p className="text-sm leading-6">{PART_B_NOTE}</p>
        <RuleList rules={drugRules} onChange={setRules} />
        <p className="text-xs font-semibold leading-5 text-muted-foreground">{APPEAL_WINDOW_NOTE}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={saveRules}>Save timeframes</Button>
          <Button
            variant="secondary"
            onClick={() => {
              const restored = defaultRules();
              setRules(restored);
              setSoon("24");
              updateSettings((current) => ({ ...current, rules: restored, dueSoonHours: 24 }));
              setMessage("Typical timeframes restored.");
              setError("");
            }}
          >
            Restore typical timeframes
          </Button>
        </div>
      </Panel>

      <Panel title="Letter templates">
        <p className="text-sm leading-6">Placeholders: {PLACEHOLDERS.map((item) => `{{${item}}}`).join(", ")}</p>
        <Field label="Letter of medical necessity">
          <TextArea className="min-h-64 font-mono text-sm" value={lmn} onChange={(event) => setLmn(event.target.value)} />
        </Field>
        <Field label="Appeal letter">
          <TextArea className="min-h-64 font-mono text-sm" value={appeal} onChange={(event) => setAppeal(event.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              updateSettings((current) => ({ ...current, lmnTemplate: lmn, appealTemplate: appeal }));
              setMessage("Templates saved on this device.");
              setError("");
            }}
          >
            Save templates
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setLmn(DEFAULT_LMN);
              setAppeal(DEFAULT_APPEAL);
              updateSettings((current) => ({ ...current, lmnTemplate: DEFAULT_LMN, appealTemplate: DEFAULT_APPEAL }));
              setMessage("Letter templates restored.");
            }}
          >
            Restore default templates
          </Button>
        </div>
      </Panel>

      <Panel title="Backup">
        <p className="text-sm leading-6">
          {requestCount} {requestCount === 1 ? "request" : "requests"} on this device
          {sampleCount ? `, including ${sampleCount} fictional sample ${sampleCount === 1 ? "record" : "records"}` : ""}. Export is the copy you can keep. Clearing this browser deletes the list.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              if (!snapshot) return;
              downloadText(`authly-backup-${formatIsoDate(new Date())}.json`, exportBackup(snapshot), "application/json");
              setMessage("JSON backup downloaded.");
            }}
          >
            Export JSON
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (!snapshot) return;
              downloadText(`authly-requests-${formatIsoDate(new Date())}.csv`, exportCsv(snapshot.requests), "text/csv");
              setMessage("CSV downloaded.");
            }}
          >
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            Import JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onImport(file);
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              const prompt = sampleCount
                ? "Replace the fictional sample records with a fresh set? Requests you created stay."
                : "Load fictional sample records onto this device?";
              if (window.confirm(prompt)) {
                restoreSample();
                setMessage("Sample records loaded.");
              }
            }}
          >
            {sampleCount ? "Replace sample data" : "Load sample data"}
          </Button>
          <Button
            variant="secondary"
            disabled={sampleCount === 0}
            onClick={() => {
              if (window.confirm("Remove every fictional sample record from this device?")) {
                clearSample();
                setMessage("Sample records removed.");
              }
            }}
          >
            Clear sample data
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm("Delete every request and setting on this device? Export a backup first if you want to keep them.")) {
                void clearAll();
                const fresh = defaultRules();
                setOffice({ clinicName: "", staffName: "", clinicPhone: "", clinicFax: "" });
                setRules(fresh);
                setSoon("24");
                setLmn(DEFAULT_LMN);
                setAppeal(DEFAULT_APPEAL);
                setMessage("Everything on this device was cleared.");
              }
            }}
          >
            Clear all data
          </Button>
        </div>
      </Panel>

      <Panel title="Install on a phone">
        <p className="text-sm leading-6">
          Authly can sit on a home screen. On iPhone, use Share, then Add to Home Screen. On Android, use the browser menu, then Install app or Add to Home screen.
        </p>
        {installReady ? (
          <Button
            onClick={() => {
              const prompt = installEvent as (Event & { prompt: () => Promise<void> }) | null;
              void prompt?.prompt();
              setInstallReady(false);
            }}
          >
            Install Authly
          </Button>
        ) : (
          <p className="text-sm font-semibold text-muted-foreground">If the browser can install this site, the button shows up here.</p>
        )}
      </Panel>

      <Panel title="Privacy">
        <p className="text-sm leading-6">{PRIVACY_NOTICE}</p>
        <p className="text-sm leading-6">
          Nothing in Authly is uploaded. There is no account. A service worker can cache the app shell so the screens open offline after the first visit. Your requests stay in this browser.
        </p>
        <Button variant="secondary" onClick={() => updateSettings((current) => ({ ...current, privacyDismissed: false }))}>
          Show the privacy notice on the queue
        </Button>
      </Panel>
    </div>
  );
}

function RuleList({ rules, onChange }: { rules: DecisionRule[]; onChange: (updater: (current: DecisionRule[]) => DecisionRule[]) => void }) {
  return (
    <ul className="grid gap-3">
      {rules.map((rule) => (
        <li key={rule.id} className="rounded-2xl bg-secondary/70 p-3">
          <p className="font-extrabold">{rule.title}</p>
          <p className="mt-1 text-sm leading-6">{rule.detail}</p>
          <div className="mt-2 grid grid-cols-[6rem_1fr] gap-2">
            <label className="grid gap-1 text-xs font-bold">
              Amount
              <TextInput
                inputMode="numeric"
                aria-label={`${rule.title} amount`}
                value={Number.isFinite(rule.amount) ? String(rule.amount) : ""}
                onChange={(event) => {
                  const amount = Number(event.target.value);
                  onChange((current) => current.map((item) => (item.id === rule.id ? { ...item, amount } : item)));
                }}
              />
            </label>
            <label className="grid gap-1 text-xs font-bold">
              Unit
              <SelectInput
                aria-label={`${rule.title} unit`}
                value={rule.unit}
                onChange={(event) => {
                  const unit = event.target.value as DecisionRule["unit"];
                  onChange((current) => current.map((item) => (item.id === rule.id ? { ...item, unit } : item)));
                }}
              >
                {TIME_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {UNIT_LABEL[unit]}
                  </option>
                ))}
              </SelectInput>
            </label>
          </div>
        </li>
      ))}
    </ul>
  );
}

function useInstall(setEvent: (event: Event | null) => void, setReady: (ready: boolean) => void) {
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setEvent(event);
      setReady(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [setEvent, setReady]);
}
