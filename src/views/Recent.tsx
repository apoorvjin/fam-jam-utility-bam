import { Trash2 } from "lucide-react";
import { HistoryList } from "../components/HistoryList";
import { Button, Segmented } from "../components/ui";
import { call, confirmDialog } from "../lib/api";
import { dayLabel } from "../lib/format";
import { useActiveProfile, useStore } from "../lib/store";

export default function Recent() {
  const history = useStore((s) => s.history);
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const refresh = useStore((s) => s.refreshHistory);
  const profile = useActiveProfile();
  const list = prefs.recentFilter === "me" ? history.filter((h) => h.profile === profile.id) : history;

  const groups: { day: string; items: typeof list }[] = [];
  for (const e of list) {
    const day = dayLabel(e.at);
    const g = groups.find((x) => x.day === day);
    if (g) g.items.push(e);
    else groups.push({ day, items: [e] });
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-10 pb-16 pt-9">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <h1 className="text-[34px] font-bold tracking-tight">Recent</h1>
            <p className="mt-1 text-[15px] text-muted">Everything you’ve made, newest first. Click a line to open the file.</p>
          </div>
          {prefs.profiles.length > 1 && (
            <Segmented
              className="w-64"
              value={prefs.recentFilter}
              onChange={(recentFilter) => updatePrefs({ recentFilter })}
              options={[{ value: "me", label: `Just ${profile.name}` }, { value: "all", label: "Everyone" }]}
            />
          )}
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 size={14} />}
            disabled={!list.length}
            onClick={async () => {
              if (await confirmDialog("Clear this list? Your files are not deleted.")) {
                await call("clear_history", { profile: prefs.recentFilter === "me" ? profile.id : null });
                refresh();
              }
            }}
          >
            Clear list
          </Button>
        </div>
        <div className="mt-8 space-y-8">
          {groups.length === 0 && <HistoryList entries={[]} empty="Nothing yet — results from every tool will be listed here." />}
          {groups.map((g) => (
            <section key={g.day}>
              <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">{g.day}</h2>
              <HistoryList entries={g.items} />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
