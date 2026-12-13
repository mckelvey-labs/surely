"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/components/store";
import { Button } from "@/components/ui";
import { useNow, useTitle } from "@/components/use-now";
import { LETTER_REVIEW_NOTE } from "@/lib/copy";
import { downloadBlob } from "@/lib/download";
import { letterFilename, letterWarnings, renderLetter } from "@/lib/letters";
import { buildPdf } from "@/lib/pdf";
import type { LetterType } from "@/lib/letters";

export function LetterScreen() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const type: LetterType = params.get("type") === "appeal" ? "appeal" : "lmn";
  const now = useNow();
  const { ready, snapshot } = useStore();
  const request = snapshot?.requests.find((item) => item.id === id) ?? null;
  const generated = useMemo(() => {
    if (!request || !snapshot || !now) return "";
    return renderLetter(request, snapshot.settings, type, now);
  }, [now, request, snapshot, type]);
  const [draft, setDraft] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const text = draft ?? generated;
  const title = type === "appeal" ? "Appeal letter" : "Letter of medical necessity";
  useTitle(title);

  if (!ready || !now || !snapshot) return <p className="font-bold">Opening the letter…</p>;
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

  const warnings = letterWarnings(request, type);
  const dirty = draft !== null && draft !== generated;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied.");
    } catch {
      setMessage("Could not copy. Select the letter and copy it.");
    }
  }

  function download() {
    const bytes = buildPdf(text);
    downloadBlob(letterFilename(request!, type), new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
    setMessage("PDF downloaded. Review it before you send it.");
  }

  return (
    <div className="grid gap-4">
      <div className="no-print grid gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          {request.patientRef} · {request.item}
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Letter type">
          <Link
            href={`/letter?id=${encodeURIComponent(request.id)}&type=lmn`}
            aria-current={type === "lmn" ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold ${type === "lmn" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            onClick={() => setDraft(null)}
          >
            Medical necessity
          </Link>
          <Link
            href={`/letter?id=${encodeURIComponent(request.id)}&type=appeal`}
            aria-current={type === "appeal" ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold ${type === "appeal" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            onClick={() => setDraft(null)}
          >
            Appeal
          </Link>
        </div>
        <p className="text-sm leading-6">{LETTER_REVIEW_NOTE}</p>
        {warnings.length ? (
          <div className="rounded-2xl bg-[#fff4d6] px-3 py-2 text-sm font-bold text-[#6a4b00]" role="status">
            {warnings.join(" ")}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void copy()}>Copy</Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="secondary" onClick={download}>
            Download PDF
          </Button>
          {dirty ? (
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Reset to template
            </Button>
          ) : null}
        </div>
        <p role="status" className="min-h-5 text-sm font-bold">
          {message}
        </p>
        <label className="grid gap-1 text-sm font-bold">
          Letter
          <textarea
            className="min-h-80 max-h-[calc(100dvh-18rem)] w-full overflow-auto rounded-3xl border border-border bg-card p-4 font-serif text-base leading-7"
            value={text}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <Link href={`/request?id=${encodeURIComponent(request.id)}`} className="text-sm font-extrabold underline">
          Back to the request
        </Link>
      </div>
      <pre className="print-only font-serif text-base leading-7 whitespace-pre-wrap">{text}</pre>
    </div>
  );
}
