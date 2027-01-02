import { Hand, Minus, Music2, Plus, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Button, Field, IconButton, Notice, Segmented, Slider, TextInput } from "../../components/ui";
import { pickFiles } from "../../lib/api";
import { fileName } from "../../lib/format";
import { bpmOf, fitTaps, LEAST_TAPS, nearestBeat } from "../../lib/video/beats";
import { listen, Stopped } from "../../lib/video/engine";
import { clock, parseClock, type Music, type Video } from "../../lib/video/model";
import { secondsOf } from "../../lib/video/plan";
import type { Player } from "../../lib/video/player";
import { startIn, videoCode } from "../../lib/video/youtube";
import { Working, type Work } from "./MediaPanel";
import type { Dock } from "./SongDock";

type Props = { v: Video; /** Change the music; the clips are laid out again on the new beat unless they were arranged by hand. */ setMusic: (m: Music, group?: string) => void; player: Player; dock: RefObject<Dock | null>; state: "loading" | "ready" | "failed" };
type Kind = Music["kind"];

/** A time box that only changes things once a whole time has been typed. */
function TimeInput({ value, onChange, label }: { value: number; onChange: (t: number) => void; label: string }) {
  const [text, setText] = useState(clock(value, true));
  useEffect(() => setText(clock(value, true)), [value]);
  const done = () => { const t = parseClock(text); if (t === null) setText(clock(value, true)); else if (Math.abs(t - value) > 0.04) onChange(t); };
  return <TextInput aria-label={label} value={text} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Enter" && done()} className="!w-24 text-center tabular-nums" />;
}

/** The song as a picture: click where the video should start. */
function Wave({ m, seconds, set }: { m: Extract<Music, { kind: "file" }>; seconds: number; set: (t: number) => void }) {
  const d = m.song.duration; const at = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(d, ((e.clientX - r.left) / r.width) * d)); };
  return (
    <div className="relative h-16 cursor-pointer touch-none overflow-hidden rounded-lg bg-bg" data-testid="wave" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(at(e)); }} onPointerMove={(e) => e.buttons === 1 && set(at(e))}>
      <svg viewBox={`0 0 ${m.song.wave.length} 100`} preserveAspectRatio="none" className="h-full w-full"><path d={m.song.wave.map((a, i) => `M${i} ${50 - a * 46}V${50 + a * 46}`).join("")} stroke="var(--muted)" strokeWidth="1" /></svg>
      <div className="absolute inset-y-0 rounded border-x-2 border-accent bg-accent/25" style={{ left: `${(m.start / d) * 100}%`, width: `${Math.min(100 - (m.start / d) * 100, (seconds / d) * 100)}%` }} />
    </div>
  );
}

export function MusicPanel({ v, setMusic, player, dock, state }: Props) {
  const m = v.music;
  const [kind, setKind] = useState<Kind>(m.kind);
  const [work, setWork] = useState<Work>(null); const [error, setError] = useState("");
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const open = async (path?: string) => {
    const p = path ?? (await pickFiles("song", false))[0];
    if (!p) return;
    stop.current = new AbortController(); setError(""); setWork({ f: 0.02, message: "Listening to the song…" });
    try {
      const song = await listen(p, { signal: stop.current.signal, onProgress: (f, message) => setWork({ f, message }) });
      setMusic({ kind: "file", path: p, name: fileName(p).replace(/\.[^.]+$/, ""), song, start: song.start, gain: 1, every: 1 });
    } catch (e: any) { if (!(e instanceof Stopped)) setError(String(e?.message ?? e)); }
    setWork(null);
  };
  // Songs dropped on the window arrive here from the editor.
  useEffect(() => { const h = (e: Event) => { setKind("file"); open((e as CustomEvent<string>).detail); }; window.addEventListener("fjub-song", h); return () => window.removeEventListener("fjub-song", h); });

  const pick = (k: Kind) => { setKind(k); setError(""); if (k === "none" && m.kind !== "none") setMusic({ kind: "none", bpm: Math.round(bpmOf(m)) || 120 }); };
  return (
    <div className="space-y-5">
      <Segmented<Kind> value={kind} onChange={pick} options={[{ value: "file", label: "My music file" }, { value: "youtube", label: "YouTube link" }, { value: "none", label: "No song" }]} size="sm" />
      {error && <Notice kind="error">{error}</Notice>}
      {kind === "file" && <>
        {work ? <Working work={work} stop={() => stop.current?.abort()} /> : m.kind !== "file" ? (
          <div className="rounded-xl border border-dashed border-line-strong px-4 py-7 text-center">
            <Music2 className="mx-auto text-accent" size={26} />
            <p className="mt-2 text-sm">The app finds the beat and cuts your clips to it. The song is saved in the video.</p>
            <Button variant="primary" className="mt-4" onClick={() => open()}>Choose a song</Button>
          </div>
        ) : <>
          <div className="flex items-center gap-3">
            <Music2 size={18} className="shrink-0 text-accent" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{m.name}</div><div className="text-xs text-faint" data-testid="bpm">{Math.round(m.song.bpm)} beats a minute · {clock(m.song.duration)}</div></div>
            <Button size="sm" onClick={() => open()}>Change</Button>
          </div>
          <Field label="Which part of the song?" hint="Click where the video should start. It moves to the nearest beat.">
            <Wave m={m} seconds={secondsOf(v) || v.seconds} set={(t) => { const b = m.song.beats.reduce((a, x) => (Math.abs(x - t) < Math.abs(a - t) ? x : a), m.song.beats[0] ?? 0); if (b !== m.start) setMusic({ ...m, start: b }, "song-start"); }} />
          </Field>
          <div className="flex items-center gap-2 text-[13px] text-muted">Starts at <TimeInput label="Start of the song" value={m.start} onChange={(start) => setMusic({ ...m, start: Math.min(start, Math.max(0, m.song.duration - 3)) })} /><Button size="sm" icon={<Sparkles size={13} />} onClick={() => setMusic({ ...m, start: m.song.start })}>Liveliest part</Button></div>
          <Field label="Count the beat" hint="If cuts feel twice too quick or too slow, change this.">
            <Segmented<0.5 | 1 | 2> size="sm" value={m.every} onChange={(every) => setMusic({ ...m, every })} options={[{ value: 2, label: "Half" }, { value: 1, label: "As found" }, { value: 0.5, label: "Double" }]} />
          </Field>
          <Field label={`Song volume, ${Math.round(m.gain * 100)}%`}><Slider min={0} max={1.5} step={0.05} value={m.gain} onChange={(gain) => setMusic({ ...m, gain }, "gain")} /></Field>
          <Notice>Use music you may share. Instagram can mute a video that has a well-known song saved in it. For those, use “YouTube link” or “No song” and add the song in Instagram.</Notice>
        </>}
      </>}
      {kind === "youtube" && <YouTube m={m.kind === "youtube" ? m : null} setMusic={setMusic} dock={dock} state={state} player={player} />}
      {kind === "none" && m.kind === "none" && <>
        <p className="text-sm text-muted">Cuts follow a steady count. Good when you'll add a song in Instagram, or want only the clips' own sound.</p>
        <Field label={`Beats a minute: ${m.bpm}`} hint="Most pop songs are between 90 and 130."><Slider min={60} max={180} value={m.bpm} onChange={(bpm) => setMusic({ ...m, bpm }, "bpm")} /></Field>
      </>}
    </div>
  );
}

function YouTube({ m, setMusic, dock, state, player }: { m: Extract<Music, { kind: "youtube" }> | null } & Omit<Props, "v">) {
  const [link, setLink] = useState(m?.link ?? ""); const [error, setError] = useState("");
  const [taps, setTaps] = useState<number[]>([]);
  const use = () => {
    const code = videoCode(link);
    if (!code) return setError("That isn't a YouTube link. Copy it from YouTube's Share button.");
    setError(""); setTaps([]);
    const start = startIn(link);
    setMusic({ kind: "youtube", link: link.trim(), video: code, title: "", by: "", length: 0, taps: [], gap: 0, at: start, start });
  };
  const live = useRef({ m, taps }); live.current = { m, taps };
  const tap = () => {
    const { m: now, taps: before } = live.current;
    if (!now) return;
    if (player.playing) player.pause(true);
    if (state === "ready" && dock.current?.now() === null) { setError("The song isn't playing yet. Press play on it, above, then tap along."); return; }
    setError("");
    // With the player: the song's own time. Without it: any clock does, as only the gaps matter.
    const t = state === "ready" ? dock.current?.time() : performance.now() / 1000;
    if (t === null || t === undefined) return;
    // A long pause, or jumping back in the song, starts a new try.
    const last = before[before.length - 1];
    const list = before.length && (t < last || t - last > 3) ? [t] : [...before.slice(-63), t];
    setTaps(list); live.current.taps = list;
    const fit = fitTaps(list);
    if (fit) {
      const known = state === "ready";
      const at = known ? nearestBeat(fit, list[0]) : now.start;
      // Stay near the moment already chosen (or given in the link), on a beat.
      const start = known && now.start > 0 ? nearestBeat(fit, now.start) : at;
      setMusic({ ...now, taps: list, gap: fit.gap, at, start }, "taps");
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "b" && !e.repeat && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) tap(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const steady = taps.length >= LEAST_TAPS ? !!fitTaps(taps) : null;
  const setStart = (t: number) => m && setMusic({ ...m, start: m.gap > 0 && state === "ready" ? nearestBeat({ gap: m.gap, at: m.at }, t) : Math.max(0, t) });
  return (
    <div className="space-y-5">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); use(); }}>
        <TextInput aria-label="YouTube link" placeholder="https://youtu.be/…" value={link} onChange={(e) => setLink(e.target.value)} /><Button type="submit" variant={m ? "secondary" : "primary"}>Use</Button>
      </form>
      {error && <Notice kind="error">{error}</Notice>}
      {!m && <ol className="list-decimal space-y-1.5 pl-5 text-[13px] text-muted"><li>Paste a song's link. It plays here in YouTube's own player.</li><li>Tap along, and your clips are cut to the beat.</li><li>Save the video, then add the same song in Instagram.</li></ol>}
      {m && <>
        {m.title && <div><div className="text-sm font-medium">{m.title}</div><div className="text-xs text-faint">{m.by}</div></div>}
        <div className="rounded-xl border border-line bg-card p-4 text-center">
          <p className="text-[13px] text-muted">{state === "ready" ? "Play the song above, then tap the button (or the B key) on every beat." : "Play the song, then tap the button (or the B key) on every beat."}</p>
          <button type="button" onPointerDown={(e) => { if (e.button === 0) { e.preventDefault(); tap(); } }} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); tap(); } }} className="mx-auto mt-3 flex h-20 w-20 select-none flex-col items-center justify-center rounded-full bg-accent text-sm font-semibold text-white active:scale-95"><Hand size={22} /> Tap</button>
          <p className="mt-3 text-[13px]" data-testid="tap-result" aria-live="polite">{steady === false ? "Those taps were uneven. Keep going, as steadily as you can." : m.gap > 0 ? <><b>{Math.round(60 / m.gap)} beats a minute.</b> Keep tapping to make it more exact.</> : taps.length ? `${Math.max(1, LEAST_TAPS - taps.length)} more…` : `${LEAST_TAPS} taps are enough.`}</p>
          {taps.length > 0 && <button className="mt-1 inline-flex items-center gap-1 text-xs text-muted hover:text-text hover:underline" onClick={() => { setTaps([]); setMusic({ ...m, taps: [], gap: 0 }); }}><RotateCcw size={11} /> Start over</button>}
        </div>
        <Field label="The video starts at this point in the song">
          <div className="flex items-center gap-1.5">
            <IconButton label="One beat earlier" disabled={!m.gap} onClick={() => setStart(m.start - m.gap)}><Minus size={15} /></IconButton>
            <TimeInput label="Start of the song" value={m.start} onChange={setStart} />
            <IconButton label="One beat later" disabled={!m.gap} onClick={() => setStart(m.start + m.gap)}><Plus size={15} /></IconButton>
            {state === "ready" && <Button size="sm" onClick={() => { const t = dock.current?.time(); if (t !== null && t !== undefined) setStart(t); }}>Use this moment</Button>}
          </div>
        </Field>
        <Notice>The song is not saved in the video, because YouTube and Instagram don't allow that. You add it in Instagram at the end, and the Finish tab shows where it should start.</Notice>
      </>}
    </div>
  );
}
