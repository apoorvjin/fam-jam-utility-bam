// Small saved documents (bills, resumes, invites, videos) kept as JSON in the app's data folder.
import { call, isDesktop } from "./api";

export type DocName = "bills" | "resumes" | "invites" | "videos";

export const docs = {
  async get<T>(name: DocName): Promise<T | null> {
    if (isDesktop) return (await call<T | null>("store_get", { name })) ?? null;
    const raw = localStorage.getItem(`fjub-doc-${name}`);
    return raw ? (JSON.parse(raw) as T) : null;
  },
  async set(name: DocName, value: unknown): Promise<void> {
    if (isDesktop) await call("store_set", { name, value });
    else localStorage.setItem(`fjub-doc-${name}`, JSON.stringify(value));
  },
};
