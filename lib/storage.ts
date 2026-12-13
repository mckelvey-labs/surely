import { parseBackup } from "@/lib/backup";
import { deleteDatabase, readSnapshot, writeSnapshot } from "@/lib/idb";
import { createSeed } from "@/lib/sample";
import type { Snapshot } from "@/lib/types";

const LOCAL_KEY = "authly.v1";

export type LoadResult = { ok: true; snapshot: Snapshot; source: "local" | "idb" | "seed" } | { ok: false; error: string };

function readLocalRaw(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(LOCAL_KEY);
}

export function writeLocal(snapshot: Snapshot): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
}

export function clearLocal(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(LOCAL_KEY);
}

function parseStored(raw: string): Snapshot | null {
  const result = parseBackup(raw.startsWith("{") ? normalizeStored(raw) : raw);
  return result.ok ? result.snapshot : null;
}

function normalizeStored(raw: string): string {
  const parsed = JSON.parse(raw) as { app?: string; version?: number };
  if (parsed && typeof parsed === "object" && parsed.app === "authly") return raw;
  return JSON.stringify({ app: "authly", version: 1, ...JSON.parse(raw) });
}

export async function loadSnapshot(): Promise<LoadResult> {
  const localRaw = readLocalRaw();
  if (localRaw) {
    try {
      const snapshot = parseStored(localRaw);
      if (snapshot) return { ok: true, snapshot, source: "local" };
    } catch {
      /* try IndexedDB before giving up */
    }
  }

  try {
    const idb = await readSnapshot();
    if (idb && idb.version === 1 && Array.isArray(idb.requests) && idb.settings) {
      const normalized = parseStored(JSON.stringify(idb));
      if (normalized) {
        try {
          writeLocal(normalized);
        } catch {
          /* local storage can be unavailable in private mode */
        }
        return { ok: true, snapshot: normalized, source: "idb" };
      }
    }
  } catch {
    /* IndexedDB can throw in locked-down browsers */
  }

  if (localRaw) {
    return {
      ok: false,
      error: "Saved data on this device could not be read. You can reset Authly. Reset replaces what is stored here.",
    };
  }

  const seed = createSeed(new Date());
  persist(seed);
  return { ok: true, snapshot: seed, source: "seed" };
}

export function persist(snapshot: Snapshot): string | null {
  try {
    writeLocal(snapshot);
  } catch {
    return "Authly could not write to this browser's storage.";
  }
  void writeSnapshot(snapshot).catch(() => {
    /* localStorage already has the copy */
  });
  return null;
}

export async function wipeStores(): Promise<void> {
  clearLocal();
  try {
    await deleteDatabase();
  } catch {
    /* the local copy is already gone */
  }
}
