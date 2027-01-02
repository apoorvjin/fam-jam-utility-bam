import clsx from "clsx";
import { FolderOpen, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, Card, Field, IconButton, Section, Segmented, TextInput, Toggle } from "../components/ui";
import { notify } from "../lib/notify";
import { useToasts } from "../lib/toasts";
import { confirmDialog, pickFolder } from "../lib/api";
import { PROFILE_COLORS, PROFILE_EMOJI, newId, useStore, type Profile } from "../lib/store";

export default function Settings() {
  const prefs = useStore((s) => s.prefs);
  const update = useStore((s) => s.updatePrefs);
  const [newName, setNewName] = useState("");

  const setProfile = (id: string, patch: Partial<Profile>) => update({ profiles: prefs.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const addProfile = () => {
    const name = newName.trim();
    if (!name) return;
    const n = prefs.profiles.length;
    const p: Profile = { id: newId(), name, emoji: PROFILE_EMOJI[(n + 1) % PROFILE_EMOJI.length], color: PROFILE_COLORS[n % PROFILE_COLORS.length] };
    update({ profiles: [...prefs.profiles, p], favorites: { ...prefs.favorites, [p.id]: ["pdf.merge", "photo.resize"] } });
    setNewName("");
  };
  const removeProfile = async (p: Profile) => {
    if (prefs.profiles.length <= 1) return;
    if (!(await confirmDialog(`Remove ${p.name}? Their presets and favourites are removed. Files are not touched.`))) return;
    const profiles = prefs.profiles.filter((x) => x.id !== p.id);
    update({
      profiles,
      activeProfile: prefs.activeProfile === p.id ? profiles[0].id : prefs.activeProfile,
      customPresets: prefs.customPresets.filter((c) => c.profileId !== p.id),
    });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-8 px-10 pb-16 pt-9">
        <div>
          <h1 className="text-[34px] font-bold tracking-tight">Settings</h1>
          <p className="mt-1 text-[15px] text-muted">Make Fam Jam work the way your family likes.</p>
        </div>

        <Card className="space-y-5 p-6">
          <Section title="Family members">
            <p className="text-sm text-muted">Each person gets their own favourites, photo presets and recent list on this computer. No passwords, no accounts.</p>
            <div className="space-y-2">
              {prefs.profiles.map((p) => (
                <div key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2">
                  <select
                    aria-label="Picture"
                    value={p.emoji}
                    onChange={(e) => setProfile(p.id, { emoji: e.target.value })}
                    className="h-9 w-14 rounded-lg border border-line bg-card text-center text-lg"
                  >
                    {PROFILE_EMOJI.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                  <TextInput value={p.name} onChange={(e) => setProfile(p.id, { name: e.target.value })} className="h-9 max-w-56" aria-label="Name" />
                  <div className="flex gap-1">
                    {PROFILE_COLORS.map((c) => (
                      <button key={c} aria-label={`Colour ${c}`} onClick={() => setProfile(p.id, { color: c })} className={clsx("h-5 w-5 rounded-full", p.color === c && "ring-2 ring-text ring-offset-2 ring-offset-bg")} style={{ background: c }} />
                    ))}
                  </div>
                  <div className="flex-1" />
                  {p.id === prefs.activeProfile ? (
                    <span className="text-xs font-medium text-accent">Using now</span>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => update({ activeProfile: p.id })}>Switch</Button>
                  )}
                  <IconButton label={`Remove ${p.name}`} disabled={prefs.profiles.length <= 1} onClick={() => removeProfile(p)}>
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <TextInput placeholder="Add someone, e.g. Mom" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addProfile()} className="max-w-72" />
              <Button icon={<Plus size={16} />} onClick={addProfile} disabled={!newName.trim()}>Add</Button>
            </div>
          </Section>
        </Card>

        <Card className="space-y-5 p-6">
          <Section title="Where results are saved">
            <Segmented
              value={prefs.outputMode}
              onChange={(outputMode) => update({ outputMode })}
              options={[{ value: "beside", label: "Next to the original file" }, { value: "folder", label: "Always in one folder" }]}
            />
            {prefs.outputMode === "folder" && (
              <div className="flex items-center gap-2">
                <div className="flex-1 truncate rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-muted">{prefs.outputFolder ?? "No folder chosen yet"}</div>
                <Button icon={<FolderOpen size={16} />} onClick={async () => { const f = await pickFolder(); if (f) update({ outputFolder: f }); }}>Choose…</Button>
              </div>
            )}
            <p className="text-xs text-faint">New files always get a new name like “Report (compressed).pdf”. Originals are never changed or overwritten.</p>
            <Toggle checked={prefs.openFolderAfter} onChange={(openFolderAfter) => update({ openFolderAfter })} label="Show the result in its folder when done" />
          </Section>
        </Card>

        <Card className="space-y-5 p-6">
          <Section title="Look & feel">
            <Segmented value={prefs.theme} onChange={(theme) => update({ theme })} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "Match computer" }]} />
            <Toggle checked={prefs.largeText} onChange={(largeText) => update({ largeText })} label="Larger text" hint="Easier reading for everyone." />
          </Section>
        </Card>

        <Card className="space-y-4 p-6">
          <Section title="Reminders">
            <Toggle checked={prefs.reminders.enabled} onChange={(enabled) => update({ reminders: { ...prefs.reminders, enabled } })} label="Show calendar reminders" hint="A message appears (and your computer shows a notification) when an event or bill reminder is due. Reminders only appear while Fam Jam is open. If you open it later, you still see reminders from the last day." />
            <Field label="“On the day” reminders ring at">
              <TextInput type="time" className="!w-40" value={prefs.reminders.allDayTime} onChange={(e) => e.target.value && update({ reminders: { ...prefs.reminders, allDayTime: e.target.value } })} />
            </Field>
            <Button size="sm" onClick={async () => { const ok = await notify("Fam Jam reminders work", "You will see messages like this when something is due."); useToasts.getState().push({ id: "test", title: "Fam Jam reminders work", body: ok ? "You should also see a notification from your computer." : "Notifications are blocked for this app. Allow them in your computer's settings to see them outside the app." }); }}>Send a test reminder</Button>
          </Section>
        </Card>

        <Card className="space-y-3 p-6 text-sm text-muted">
          <Section title="Privacy">
            <p>🔒 Everything happens on this computer. Files are never uploaded, there is no account and nothing is tracked.</p>
            <p>Settings and the recent list are stored in this computer’s app data folder. Clearing the recent list never deletes files.</p>
            <p>The app uses the internet only when you ask: to follow a web calendar, play a YouTube song in Video Create, or open WhatsApp, e-mail or a map.</p>
          </Section>
          <div className="pt-2 text-xs text-faint">Fam Jam Utility Bam · version 1.0.0. Video Create uses FFmpeg (ffmpeg.org), a separate free program under the LGPL 2.1 licence.</div>
        </Card>
      </div>
    </div>
  );
}
