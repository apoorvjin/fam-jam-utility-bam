import { useCallback, useEffect, useRef, useState } from "react";
import { call } from "../lib/api";
import { convertedFrom } from "../lib/files";
import { dirName } from "../lib/format";
import { currentOutDir, useStore, type JobState } from "../lib/store";

/** Run a backend tool and follow its progress. Also supports jobs run in the window (setLocal). */
export function useJob() {
  const [id, setId] = useState<number | null>(null);
  const [local, setLocal] = useState<JobState | null>(null);
  const remote = useStore((s) => (id != null ? s.jobs[id] : undefined));
  const job: JobState | null = local ?? remote ?? (id != null ? { status: "running", fraction: 0, message: "Starting…" } : null);
  const cancelFlag = useRef(false);

  const run = useCallback(async (tool: string, params: Record<string, unknown>) => {
    setLocal(null);
    cancelFlag.current = false;
    const { prefs } = useStore.getState();
    const newId = await call<number>("run_tool", {
      tool,
      params: {
        outDir: currentOutDir(),
        profile: prefs.activeProfile,
        originalDirs: Object.fromEntries([...convertedFrom].map(([tmp, orig]) => [tmp, dirName(orig)])),
        originals: Object.fromEntries(convertedFrom),
        ...params,
      },
    });
    setId(newId);
  }, []);

  const cancel = useCallback(() => {
    cancelFlag.current = true;
    if (id != null) call("cancel_job", { id }).catch(() => {});
  }, [id]);

  const reset = useCallback(() => {
    setId(null);
    setLocal(null);
  }, []);

  return { job, run, cancel, reset, setLocal, cancelFlag, busy: job?.status === "running" };
}

/** Receive files dropped anywhere on the window while this component is mounted. */
export function useDropTarget(handler: (paths: string[]) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const listener = (e: Event) => {
      e.preventDefault();
      ref.current((e as CustomEvent<string[]>).detail);
    };
    window.addEventListener("fjub-drop", listener);
    return () => window.removeEventListener("fjub-drop", listener);
  }, []);
}
