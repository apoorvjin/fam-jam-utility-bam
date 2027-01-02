import { Command } from "cmdk";
import { CalendarDays, Clock, Clapperboard, PartyPopper, Receipt, Home, Moon, Settings, Star, Sun } from "lucide-react";
import { useEffect } from "react";
import { PHOTO_PRESETS } from "../lib/presets";
import { useStore } from "../lib/store";
import { TOOLS, categoryColor } from "../tools/registry";

export function CommandPalette() {
  const open = useStore((s) => s.paletteOpen);
  const setOpen = useStore((s) => s.setPalette);
  const openTool = useStore((s) => s.openTool);
  const setView = useStore((s) => s.setView);
  const openCalendar = useStore((s) => s.openCalendar);
  const prefs = useStore((s) => s.prefs);
  const update = useStore((s) => s.updatePrefs);
  const favs = prefs.favorites[prefs.activeProfile] ?? [];
  const mine = prefs.customPresets.filter((p) => p.profileId === prefs.activeProfile);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useStore.getState().paletteOpen);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  if (!open) return null;
  const go = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };
  const itemCls = "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px]";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-[12vh] backdrop-blur-[2px]" onClick={() => setOpen(false)}>
      <div className="w-[620px] overflow-hidden rounded-2xl border border-line-strong bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Command label="Search tools" loop>
          <Command.Input autoFocus placeholder="What do you want to do? Try “merge”, “passport”, “50 kb”…" className="h-14 w-full border-b border-line bg-transparent px-5 focus-visible:outline-none text-[15px] text-text outline-none placeholder:text-faint" />
          <Command.List className="max-h-[420px] overflow-y-auto p-2">
            <Command.Empty className="px-4 py-8 text-center text-sm text-faint">No matching tool. Try another word.</Command.Empty>
            <Command.Group heading="Tools">
              {TOOLS.map((t) => (
                <Command.Item key={t.id} value={`${t.name} ${t.keywords.join(" ")} ${t.blurb}`} onSelect={go(() => openTool(t.id))} className={itemCls}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `color-mix(in srgb, ${categoryColor(t.category)} 15%, transparent)`, color: categoryColor(t.category) }}>
                    <t.icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{t.name}</div>
                    <div className="truncate text-xs text-faint">{t.blurb}</div>
                  </div>
                  {favs.includes(t.id) && <Star size={13} className="fill-warn text-warn" />}
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Photo sizes">
              {[...mine.map((p) => ({ id: p.id, name: p.name, emoji: "⭐", hint: "My preset" })), ...PHOTO_PRESETS].map((p) => (
                <Command.Item key={p.id} value={`${p.name} ${p.hint} preset photo size`} onSelect={go(() => openTool("photo.resize", [], p.id))} className={itemCls}>
                  <span className="flex h-8 w-8 items-center justify-center text-lg">{p.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{p.name}</div>
                    <div className="truncate text-xs text-faint">{p.hint}</div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Go to">
              <Command.Item value="home today start" onSelect={go(() => setView({ name: "home" }))} className={itemCls}><Home size={16} /> Home</Command.Item>
              <Command.Item value="bills renewals due payments electricity rent insurance subscription emi" onSelect={go(() => setView({ name: "bills" }))} className={itemCls}><Receipt size={16} /> Bills &amp; renewals</Command.Item>
              <Command.Item value="invites invitation party birthday wedding greeting card wishes diwali christmas eid holi rsvp guests guest list" onSelect={go(() => setView({ name: "invites" }))} className={itemCls}><PartyPopper size={16} /> Invites &amp; greeting cards</Command.Item>
              <Command.Item value="video create reel reels instagram edit clips movie film slideshow music song beat youtube story status" onSelect={go(() => setView({ name: "video" }))} className={itemCls}><Clapperboard size={16} /> Video Create</Command.Item>
              <Command.Item value="calendar events birthdays school dates import export ics google apple outlook" onSelect={go(() => openCalendar())} className={itemCls}><CalendarDays size={16} /> Calendar</Command.Item>
              <Command.Item value="recent history files made" onSelect={go(() => setView({ name: "recent" }))} className={itemCls}><Clock size={16} /> Recent</Command.Item>
              <Command.Item value="settings preferences family output folder" onSelect={go(() => setView({ name: "settings" }))} className={itemCls}><Settings size={16} /> Settings</Command.Item>
              <Command.Item value="theme dark light mode switch" onSelect={go(() => update({ theme: prefs.theme === "light" ? "dark" : "light" }))} className={itemCls}>
                {prefs.theme === "light" ? <Moon size={16} /> : <Sun size={16} />} Switch to {prefs.theme === "light" ? "dark" : "light"} mode
              </Command.Item>
              {prefs.profiles.filter((p) => p.id !== prefs.activeProfile).map((p) => (
                <Command.Item key={p.id} value={`switch profile family ${p.name}`} onSelect={go(() => update({ activeProfile: p.id }))} className={itemCls}>
                  <span>{p.emoji}</span> Switch to {p.name}
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
