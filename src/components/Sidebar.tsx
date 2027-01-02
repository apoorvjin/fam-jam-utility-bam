import clsx from "clsx";
import { CalendarDays, Clapperboard, PartyPopper, Receipt, Sparkles, ChevronDown, Clock, FileText, Image, Plus, Search, Settings, Star, Sun } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PHOTO_PRESETS } from "../lib/presets";
import { useActiveProfile, useStore } from "../lib/store";
import { toolById } from "../tools/registry";
import { MiniCalendar } from "./MiniCalendar";

function Item({ icon, label, active, onClick, trailing }: { icon: ReactNode; label: string; active?: boolean; onClick: () => void; trailing?: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[14px] transition-colors",
        active ? "bg-card-hover font-semibold text-text" : "text-muted hover:bg-card hover:text-text",
      )}
    >
      <span className="flex w-5 justify-center">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}

function Group({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-5">
      <div className="flex items-center px-3">
        <button onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-1 text-[12px] font-medium text-faint hover:text-muted">
          {title} <ChevronDown size={12} className={clsx("transition-transform", !open && "-rotate-90")} />
        </button>
        {action}
      </div>
      {open && <div className="mt-1 space-y-0.5">{children}</div>}
    </div>
  );
}

export function Sidebar() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const openTool = useStore((s) => s.openTool);
  const openCalendar = useStore((s) => s.openCalendar);
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const setPalette = useStore((s) => s.setPalette);
  const profile = useActiveProfile();
  const favorites = (prefs.favorites[prefs.activeProfile] ?? []).map(toolById).filter(Boolean);
  const myPresets = prefs.customPresets.filter((p) => p.profileId === prefs.activeProfile);
  const quickPresets = PHOTO_PRESETS.filter((p) => ["passport-35x45", "exam-photo", "us-2x2"].includes(p.id));
  const is = (name: string, extra?: (v: any) => boolean) => view.name === name && (!extra || extra(view));
  const isMac = navigator.platform.toLowerCase().includes("mac");

  return (
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-line bg-sidebar">
      <div className="px-4 pb-2 pt-5">
        <div className="mb-4 flex items-center gap-2.5 px-1">
          <img src="/icon.png" alt="" className="h-8 w-8 rounded-lg" />
          <div className="leading-tight">
            <div className="text-[14px] font-bold">Fam Jam</div>
            <div className="text-[11px] text-faint">Utility Bam</div>
          </div>
        </div>
        <button
          onClick={() => setPalette(true)}
          className="flex h-9 w-full items-center gap-2 rounded-xl border border-line bg-bg px-3 text-[13px] text-faint hover:border-line-strong hover:text-muted"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Search tools…</span>
          <kbd className="rounded-md border border-line px-1.5 text-[10px]">{isMac ? "⌘" : "Ctrl"} K</kbd>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="space-y-0.5">
          <Item icon={<Sun size={17} className="text-accent" />} label="Home" active={is("home")} onClick={() => setView({ name: "home" })} />
          <Item icon={<Clock size={17} />} label="Recent" active={is("recent")} onClick={() => setView({ name: "recent" })} />
          <Item icon={<FileText size={17} />} label="PDF tools" active={is("category", (v) => v.category === "pdf") || (view.name === "tool" && view.tool.startsWith("pdf."))} onClick={() => setView({ name: "category", category: "pdf" })} />
          <Item icon={<Image size={17} />} label="Photo tools" active={is("category", (v) => v.category === "photo") || (view.name === "tool" && view.tool.startsWith("photo."))} onClick={() => setView({ name: "category", category: "photo" })} />
          <Item icon={<Sparkles size={17} />} label="Create" active={is("category", (v) => v.category === "create") || (view.name === "tool" && view.tool.startsWith("create."))} onClick={() => setView({ name: "category", category: "create" })} />
          {/* A new key each time, so clicking it from inside a card goes back to all cards. */}
          <Item icon={<PartyPopper size={17} />} label="Invites" active={is("invites")} onClick={() => setView({ name: "invites", key: Date.now() })} />
          <Item icon={<Clapperboard size={17} />} label="Video Create" active={is("video")} onClick={() => setView({ name: "video", key: Date.now() })} />
          <Item icon={<Receipt size={17} />} label="Bills & renewals" active={is("bills")} onClick={() => setView({ name: "bills" })} />
          <Item icon={<CalendarDays size={17} />} label="Calendar" active={is("calendar")} onClick={() => openCalendar()} />
        </div>

        <Group title="Calendar">
          <MiniCalendar />
        </Group>

        <Group title="Favourites">
          {favorites.length === 0 && <div className="px-3 py-1 text-xs text-faint">Star a tool to pin it here.</div>}
          {favorites.map((t) => (
            <Item key={t!.id} icon={<Star size={15} className="fill-warn text-warn" />} label={t!.name} active={view.name === "tool" && view.tool === t!.id} onClick={() => openTool(t!.id)} />
          ))}
        </Group>

        <Group title="Photo presets">
          {[...myPresets.map((p) => ({ id: p.id, name: p.name, emoji: "⭐" })), ...quickPresets].map((p) => (
            <Item key={p.id} icon={<span className="text-[14px]">{p.emoji}</span>} label={p.name} active={view.name === "tool" && view.presetId === p.id} onClick={() => openTool("photo.resize", [], p.id)} />
          ))}
        </Group>

        <Group
          title="Family"
          action={
            <button aria-label="Add family member" title="Add family member" onClick={() => setView({ name: "settings" })} className="text-faint hover:text-text">
              <Plus size={14} />
            </button>
          }
        >
          <div className="flex flex-wrap gap-1.5 px-2 pt-1">
            {prefs.profiles.map((p) => (
              <button
                key={p.id}
                onClick={() => updatePrefs({ activeProfile: p.id })}
                title={`Switch to ${p.name}`}
                className={clsx(
                  "flex h-8 items-center gap-1.5 rounded-full border pl-1 pr-2.5 text-[13px] transition-colors",
                  p.id === profile.id ? "border-transparent text-text" : "border-line text-muted hover:text-text",
                )}
                style={p.id === profile.id ? { background: `color-mix(in srgb, ${p.color} 22%, transparent)` } : undefined}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-[13px]" style={{ background: `color-mix(in srgb, ${p.color} 35%, transparent)` }}>
                  {p.emoji}
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </Group>
      </nav>

      <div className="border-t border-line p-3">
        <Item icon={<Settings size={17} />} label="Settings" active={is("settings")} onClick={() => setView({ name: "settings" })} />
        <div className="mt-2 px-3 text-[11px] leading-snug text-faint">🔒 Files never leave this computer.</div>
      </div>
    </aside>
  );
}
