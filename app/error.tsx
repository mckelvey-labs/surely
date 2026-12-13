"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid gap-3">
      <h1 className="text-2xl font-extrabold">This screen hit a problem.</h1>
      <p className="text-sm leading-6">Your list is still stored on this device.</p>
      <button type="button" className="min-h-11 rounded-full bg-primary px-4 text-sm font-extrabold text-primary-foreground" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
