import { call, pickSavePath, writeFileBytes } from "./api";
import { useStore } from "./store";

/** Ask where to save, write the bytes, and note it in "Recent". Returns the path, or null if cancelled. */
export async function saveMade(opts: { toolId: string; defaultName: string; filter: { name: string; extensions: string[] }; bytes: Uint8Array | (() => Promise<Uint8Array>); title: string }): Promise<string | null> {
  const path = await pickSavePath(opts.defaultName, opts.filter);
  if (!path) return null;
  const data = typeof opts.bytes === "function" ? await opts.bytes() : opts.bytes;
  const out = await writeFileBytes(path, data);
  const { prefs } = useStore.getState();
  await call("add_history", {
    entry: { id: `${Date.now()}-${opts.toolId}`, tool: opts.toolId, title: opts.title, outputs: [out], before: 0, after: data.length, at: Date.now(), profile: prefs.activeProfile },
  });
  useStore.getState().refreshHistory();
  return out;
}

export const safeName = (s: string, fallback: string) => (s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40) || fallback);
