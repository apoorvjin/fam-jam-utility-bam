import { CalendarDays, CircleCheck, Clapperboard, ExternalLink, FolderOpen, PartyPopper } from "lucide-react";
import { openPath, revealPath, type HistoryEntry } from "../lib/api";
import { bytes, dayLabel, savedPercent, timeShort } from "../lib/format";
import { useStore } from "../lib/store";
import { categoryTag, toolById } from "../tools/registry";
import { IconButton, Tag } from "./ui";

export function HistoryList({ entries, empty }: { entries: HistoryEntry[]; empty?: string }) {
  const profiles = useStore((s) => s.prefs.profiles);
  const openTool = useStore((s) => s.openTool);
  const openCalendar = useStore((s) => s.openCalendar);
  const setView = useStore((s) => s.setView);
  if (!entries.length) return <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-faint">{empty ?? "Nothing here yet."}</div>;
  return (
    <ul className="divide-y divide-line/70">
      {entries.map((e) => {
        const tool = toolById(e.tool);
        const isCal = e.tool.startsWith("calendar.");
        const who = profiles.find((p) => p.id === e.profile);
        const pct = savedPercent(e.before, e.after);
        const first = e.outputs[0];
        return (
          <li key={e.id} className="group flex items-start gap-3 py-3">
            <CircleCheck size={20} className="mt-0.5 shrink-0 text-ok" />
            <div className="min-w-0 flex-1">
              <button className="block max-w-full truncate text-left text-[14.5px] font-medium hover:underline" onClick={() => first && openPath(first)} title={first}>
                {e.title}
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
                <span>{dayLabel(e.at)}</span>
                <span className="font-semibold text-accent">{timeShort(e.at)}</span>
                {tool && <Tag kind={categoryTag(tool.category)}>{tool.category === "pdf" ? "PDF" : tool.category === "photo" ? "Photo" : "Create"}</Tag>}
                {isCal && <Tag kind="more">Calendar</Tag>}
                {e.tool === "invites" && <Tag kind="more">Invites</Tag>}
                {e.tool === "video.make" && <Tag kind="more">Video</Tag>}
                {pct > 0 && <Tag kind="ok">−{pct}% · {bytes(e.before - e.after)} saved</Tag>}
                {who && profiles.length > 1 && <span>{who.emoji} {who.name}</span>}
              </div>
            </div>
            <div className="flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              {tool && <IconButton label={`Open ${tool.name} again`} onClick={() => openTool(tool.id)}><tool.icon size={15} /></IconButton>}
              {isCal && <IconButton label="Open calendar" onClick={() => openCalendar()}><CalendarDays size={15} /></IconButton>}
              {e.tool === "invites" && <IconButton label="Open invites" onClick={() => setView({ name: "invites" })}><PartyPopper size={15} /></IconButton>}
              {e.tool === "video.make" && <IconButton label="Open Video Create" onClick={() => setView({ name: "video" })}><Clapperboard size={15} /></IconButton>}
              {first && <IconButton label="Open file" onClick={() => openPath(first)}><ExternalLink size={15} /></IconButton>}
              {first && <IconButton label="Show in folder" onClick={() => revealPath(first)}><FolderOpen size={15} /></IconButton>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
