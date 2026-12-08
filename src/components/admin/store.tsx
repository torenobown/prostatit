"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Profile } from "@/profiles/mock";
import type { AdminCatalog } from "@/profiles/persistence";

const database = "liniya-admin-v1";
const collection = "profiles";
const record = "all";
let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase() {
  databasePromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(collection); };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  }).catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

async function loadBrowserEdits(): Promise<Profile[] | undefined> {
  if (!("indexedDB" in window)) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(collection).objectStore(collection).get(record);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

const endpoint = "/api/admin/profiles";

class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(init?: RequestInit): Promise<T> {
  const response = await fetch(endpoint, { cache: "no-store", ...init });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RequestError(body?.error ?? "Сервер временно недоступен. Повторите попытку.", response.status);
  }
  return response.json();
}

async function write(snapshot: AdminCatalog, profiles: Profile[]): Promise<AdminCatalog> {
  const before = new Map(snapshot.profiles.map((profile) => [profile.id, profile]));
  const ids = new Set(profiles.map(({ id }) => id));
  const remove = snapshot.profiles.flatMap(({ id }) => ids.has(id) ? [] : [id]);
  const upsert = profiles.filter((profile) => before.get(profile.id) !== profile);
  if (!upsert.length && !remove.length) return snapshot;
  const result = await request<{ revision: number; upsert: Profile[] }>({
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ revision: snapshot.revision, remove, upsert }),
  });
  const saved = new Map(result.upsert.map((profile) => [profile.id, profile]));
  return { revision: result.revision, profiles: profiles.map((profile) => saved.get(profile.id) ?? profile) };
}

let opening: Promise<AdminCatalog> | undefined;

function load() {
  opening ??= request<AdminCatalog>().then(async (server) => {
    if (server.revision !== 0) return server;
    const previous = await loadBrowserEdits().catch(() => undefined);
    if (!previous) return server;
    try {
      return await write(server, previous);
    } catch (error) {
      if (error instanceof RequestError && error.status === 409) return request<AdminCatalog>();
      const message = error instanceof Error ? error.message : "Повторите попытку.";
      throw new Error(`Не удалось перенести анкеты из браузера. ${message}`);
    }
  }).finally(() => { opening = undefined; });
  return opening;
}

type Store = {
  profiles?: Profile[];
  error?: string;
  retry: () => void;
  update: (change: (profiles: Profile[]) => Profile[]) => Promise<Profile[]>;
};
const AdminContext = createContext<Store | null>(null);

export function AdminStore({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AdminCatalog>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load().then((catalog) => {
      if (active) setSnapshot(catalog);
    }).catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : "Не удалось открыть хранилище анкет.");
    });
    return () => { active = false; };
  }, [attempt]);

  return <AdminContext.Provider value={{
    profiles: snapshot?.profiles, error,
    retry: () => { setError(undefined); setAttempt((value) => value + 1); },
    update: async (change) => {
      if (!snapshot) throw new Error("Анкеты ещё загружаются.");
      const saved = await write(snapshot, change(snapshot.profiles));
      setSnapshot(saved);
      return saved.profiles;
    },
  }}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("AdminStore is required");
  return context;
}

export function AdminLoading({ error, retry }: Pick<Store, "error" | "retry">) {
  if (error) return <div className="admin-empty" role="alert">
    <p>{error}</p><button className="action" type="button" onClick={retry}>Повторить</button>
  </div>;
  return <div aria-busy="true" aria-label="Загружаем анкеты…">
    {Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton admin-skeleton" aria-hidden="true" />)}
  </div>;
}
