import { useState } from "react";
import { PROFILE_COLORS, useStore } from "../lib/store";
import { Button, TextInput } from "./ui";

/** First-run welcome: say hello, explain privacy, ask for a name. */
export function Welcome() {
  const prefs = useStore((s) => s.prefs);
  const update = useStore((s) => s.updatePrefs);
  const [name, setName] = useState("");
  if (prefs.onboarded) return null;
  const done = () => {
    const n = name.trim();
    update({
      onboarded: true,
      profiles: prefs.profiles.map((p, i) => (i === 0 && n ? { ...p, name: n, color: PROFILE_COLORS[0] } : p)),
    });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="fade-in w-[520px] rounded-3xl border border-line-strong bg-panel p-8 shadow-2xl">
        <img src="/icon.png" alt="" className="h-16 w-16 rounded-2xl" />
        <h1 className="mt-5 text-[26px] font-bold tracking-tight">Welcome to Fam Jam Utility Bam</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          One home for everyday PDF and photo jobs — merging bills, shrinking scans for forms, passport photos and more.
        </p>
        <ul className="mt-5 space-y-2 text-sm">
          <li>🔒 <b>Private:</b> your files never leave this computer.</li>
          <li>🛟 <b>Safe:</b> originals are never changed — you always get a new copy.</li>
          <li>👨‍👩‍👧 <b>For the whole family:</b> everyone can have their own favourites and presets.</li>
        </ul>
        <div className="mt-6">
          <div className="mb-1.5 text-[13px] font-medium text-muted">What should we call you?</div>
          <TextInput autoFocus placeholder="Your first name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && done()} />
        </div>
        <Button variant="primary" size="lg" className="mt-6 w-full" onClick={done}>
          Let’s go
        </Button>
      </div>
    </div>
  );
}
