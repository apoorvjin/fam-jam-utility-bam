import { Bell, X } from "lucide-react";
import { snooze } from "../lib/useReminders";
import { useToasts } from "../lib/toasts";

export function Toasts() {
  const { toasts, dismiss } = useToasts();
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-[340px] flex-col gap-2" role="region" aria-label="Reminders" data-testid="toasts">
      {toasts.map((t) => (
        <div key={t.id} className="fade-in rounded-2xl border border-line-strong bg-card p-4 shadow-[var(--shadow)]" role="alert">
          <div className="flex items-start gap-3">
            <Bell size={17} className="mt-0.5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{t.title}</div>
              <div className="mt-0.5 text-[13px] text-muted">{t.body}</div>
              <div className="mt-2.5 flex gap-2">
                <button className="rounded-lg border border-line px-2.5 py-1 text-xs text-muted hover:text-text" onClick={() => snooze(t.id, t.title, t.body, 10)}>Remind me in 10 min</button>
                <button className="rounded-lg px-2.5 py-1 text-xs text-muted hover:text-text" onClick={() => dismiss(t.id)}>Dismiss</button>
              </div>
            </div>
            <button aria-label="Close" className="text-faint hover:text-text" onClick={() => dismiss(t.id)}><X size={15} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}
