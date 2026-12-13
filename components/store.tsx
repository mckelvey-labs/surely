"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createSeed, defaultSettings } from "@/lib/sample";
import { loadSnapshot, persist, wipeStores } from "@/lib/storage";
import type { PaRequest, Settings, Snapshot } from "@/lib/types";

type StoreValue = {
  ready: boolean;
  error: string | null;
  saveError: string | null;
  snapshot: Snapshot | null;
  upsertRequest: (request: PaRequest) => void;
  patchRequest: (id: string, updater: (request: PaRequest) => PaRequest) => void;
  removeRequest: (id: string) => void;
  updateSettings: (updater: (settings: Settings) => Settings) => void;
  replaceSnapshot: (snapshot: Snapshot) => void;
  clearSample: () => void;
  restoreSample: () => void;
  clearAll: () => Promise<void>;
  resetToSample: () => Promise<void>;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const ref = useRef<Snapshot | null>(null);

  useEffect(() => {
    let cancel = false;
    loadSnapshot().then((result) => {
      if (cancel) return;
      if (result.ok) {
        ref.current = result.snapshot;
        setSnapshot(result.snapshot);
        setError(null);
      } else {
        setError(result.error);
      }
      setReady(true);
    });
    return () => {
      cancel = true;
    };
  }, []);

  const value = useMemo<StoreValue>(() => {
    function commit(next: Snapshot) {
      ref.current = next;
      setSnapshot(next);
      setError(null);
      setSaveError(persist(next));
    }

    function current(): Snapshot {
      return ref.current ?? { version: 1, requests: [], settings: defaultSettings() };
    }

    return {
      ready,
      error,
      saveError,
      snapshot,
      upsertRequest(request) {
        const base = current();
        const nextRequest = { ...request, updatedAt: new Date().toISOString() };
        const index = base.requests.findIndex((item) => item.id === request.id);
        const requests = base.requests.slice();
        if (index === -1) requests.unshift(nextRequest);
        else requests[index] = nextRequest;
        commit({ ...base, requests });
      },
      patchRequest(id, updater) {
        const base = current();
        commit({
          ...base,
          requests: base.requests.map((item) =>
            item.id === id ? { ...updater(item), updatedAt: new Date().toISOString() } : item,
          ),
        });
      },
      removeRequest(id) {
        const base = current();
        commit({ ...base, requests: base.requests.filter((item) => item.id !== id) });
      },
      updateSettings(updater) {
        const base = current();
        commit({ ...base, settings: updater(base.settings) });
      },
      replaceSnapshot(next) {
        commit(next);
      },
      clearSample() {
        const base = current();
        commit({ ...base, requests: base.requests.filter((item) => !item.sample) });
      },
      restoreSample() {
        const base = current();
        commit({
          ...base,
          requests: [...base.requests.filter((item) => !item.sample), ...buildSample(new Date())],
        });
      },
      async clearAll() {
        await wipeStores();
        commit({ version: 1, requests: [], settings: defaultSettings() });
      },
      async resetToSample() {
        await wipeStores();
        commit(createSeed(new Date()));
      },
    };
  }, [error, ready, saveError, snapshot]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}

function buildSample(now: Date) {
  return createSeed(now).requests;
}
