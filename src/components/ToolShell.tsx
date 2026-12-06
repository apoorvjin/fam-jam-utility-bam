import clsx from "clsx";
import { AlertTriangle, CircleCheck, ExternalLink, FolderOpen, Loader2, RotateCcw, Star, X } from "lucide-react";
import type { ReactNode } from "react";
import { openPath, revealPath } from "../lib/api";
import { bytes, fileName, savedPercent } from "../lib/format";
import { useStore, type JobState } from "../lib/store";
import { CATEGORY_LABEL, type ToolMeta } from "../tools/registry";
import { Button, IconButton, Notice } from "./ui";

export function ToolShell({
  tool,
  children,
  options,
  job,
  onRun,
  onCancel,
  onReset,
  canRun,
  runLabel,
  hint,
  resultExtra,
}: {
  tool: ToolMeta;
  children: ReactNode;
  options?: ReactNode;
  job: JobState | null;
  onRun: () => void;
  onCancel: () => void;
  onReset: () => void;
  canRun: boolean;
  runLabel: string;
  hint?: ReactNode;
  resultExtra?: ReactNode;
}) {
  const favorites = useStore((s) => s.prefs.favorites[s.prefs.activeProfile] ?? []);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const setView = useStore((s) => s.setView);
  const fav = favorites.includes(tool.id);
  const Icon = tool.icon;
  const color = tool.category === "pdf" ? "var(--tag-pdf)" : "var(--tag-photo)";

  return (
    <div className="flex h-full min-h-0">
      <div className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-8 pb-16 pt-7">
          <button onClick={() => setView({ name: "category", category: tool.category })} className="mb-3 text-xs font-medium text-faint hover:text-text">
            {CATEGORY_LABEL[tool.category]} ›
          </button>
          <div className="mb-7 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}>
              <Icon size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] font-bold tracking-tight">{tool.name}</h1>
              <p className="mt-0.5 text-[15px] text-muted">{tool.blurb}</p>
            </div>
            <IconButton label={fav ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFavorite(tool.id)} className="h-10 w-10">
              <Star size={19} className={fav ? "fill-warn text-warn" : ""} />
            </IconButton>
          </div>
          {children}
        </div>
      </div>
      <aside className="flex w-[352px] shrink-0 flex-col border-l border-line bg-panel">
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6">{options ?? <p className="text-sm text-muted">No settings needed.</p>}</div>
        <div className="space-y-3 border-t border-line p-5">
          <JobStatus job={job} onReset={onReset} extra={resultExtra} />
          {job?.status === "running" ? (
            <Button variant="secondary" size="lg" className="w-full" onClick={onCancel} icon={<X size={18} />}>
              Cancel
            </Button>
          ) : (
            <>
              {hint && <div className="text-xs text-faint">{hint}</div>}
              <Button variant="primary" size="lg" className="w-full" disabled={!canRun} onClick={onRun}>
                {job?.status === "done" ? "Run again" : runLabel}
              </Button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function JobStatus({ job, onReset, extra }: { job: JobState | null; onReset: () => void; extra?: ReactNode }) {
  if (!job) return null;
  if (job.status === "running") {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 size={16} className="animate-spin text-accent" />
          <span className="truncate">{job.message || "Working…"}</span>
          <span className="ml-auto text-xs tabular-nums text-faint">{Math.round(job.fraction * 100)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-bg">
          <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${Math.max(4, job.fraction * 100)}%` }} />
        </div>
      </div>
    );
  }
  if (job.status === "cancelled") return <Notice kind="warn">Cancelled. Nothing was changed.</Notice>;
  if (job.status === "error")
    return (
      <Notice kind="error">
        <div className="flex gap-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" />
          <span>{job.error}</span>
        </div>
      </Notice>
    );
  const o = job.outcome;
  const pct = savedPercent(o.before, o.after);
  return (
    <div className="fade-in space-y-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex gap-2.5">
        <CircleCheck size={20} className="mt-0.5 shrink-0 text-ok" />
        <div className="min-w-0 text-sm">
          <div className="font-semibold">Done!</div>
          <div className="mt-0.5 break-words text-muted">{o.summary}</div>
        </div>
        <IconButton label="Dismiss" onClick={onReset} className="ml-auto -mr-1 -mt-1 shrink-0">
          <X size={15} />
        </IconButton>
      </div>
      {o.before > 0 && o.after > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>{bytes(o.before)}</span>
          <span>→</span>
          <span className="font-semibold text-text">{bytes(o.after)}</span>
          {pct > 0 && <span className="rounded-md bg-ok/15 px-1.5 py-0.5 font-semibold text-ok">−{pct}%</span>}
        </div>
      )}
      {extra}
      {o.outputs.length > 1 && (
        <ul className="max-h-28 space-y-0.5 overflow-y-auto text-xs text-muted">
          {o.outputs.slice(0, 50).map((p) => (
            <li key={p} className="truncate">
              <button className="hover:text-text hover:underline" onClick={() => openPath(p)} title={p}>
                {fileName(p)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={clsx("flex gap-2")}>
        {o.outputs.length === 1 && (
          <Button size="sm" variant="primary" icon={<ExternalLink size={14} />} onClick={() => openPath(o.outputs[0])} className="flex-1">
            Open
          </Button>
        )}
        {o.outputs.length > 0 && (
          <Button size="sm" icon={<FolderOpen size={14} />} onClick={() => revealPath(o.outputs[0])} className="flex-1">
            Show in folder
          </Button>
        )}
        <IconButton label="Start over" onClick={onReset}>
          <RotateCcw size={15} />
        </IconButton>
      </div>
    </div>
  );
}
