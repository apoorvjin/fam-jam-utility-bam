import { create } from "zustand";

export type Toast = { id: string; title: string; body: string };
type S = { toasts: Toast[]; push: (t: Omit<Toast, "id"> & { id?: string }) => void; dismiss: (id: string) => void };

export const useToasts = create<S>((set) => ({
  toasts: [],
  push: (t) => set((s) => ({ toasts: [...s.toasts.filter((x) => x.id !== t.id).slice(-5), { ...t, id: t.id ?? Math.random().toString(36).slice(2) }] })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));
