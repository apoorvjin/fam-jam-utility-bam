import { CircleCheck, Copy, Download, ExternalLink, FolderOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Field, Notice, Toggle } from "../../components/ui";
import { openPath, pickSavePath, revealPath, type Outcome } from "../../lib/api";
import { bytes } from "../../lib/format";
import { cardFonts } from "../../lib/invites/fonts";
import { runJob, Stopped } from "../../lib/video/engine";
import { clock, mediaOf, SHAPES, shapeOf, title, type Video } from "../../lib/video/model";
import { planOf, sceneOf, secondsOf, type Box } from "../../lib/video/plan";
import { drawItem, saveItems } from "../../lib/video/titles";
import { Working, type Change, type Work } from "./MediaPanel";

export function FinishPanel({ v, change, guides, setGuides, pause, setBusy }: { v: Video; change: Change; guides: boolean; setGuides: (b: boolean) => void; pause: () => void; setBusy: (b: boolean) => void }) {
  const [work, setWork] = useState<Work>(null); const [done, setDone] = useState<Outcome | null>(null); const [error, setError] = useState(""); const [copied, setCopied] = useState(false);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const lost = v.clips.filter((c) => { const m = mediaOf(v, c); return !m || m.broken; }).length;
  const m = v.music; const { w, h } = shapeOf(v.shape); const seconds = secondsOf(v);
  const save = async () => {
    const path = await pickSavePath(`${title(v).replace(/[\\/:*?"<>|]/g, " ").trim() || "Video"}.mp4`, { name: "Video", extensions: ["mp4"] });
    if (!path) return;
    pause(); setError(""); setDone(null); setBusy(true); setWork({ f: 0, message: "Getting ready…" });
    stop.current = new AbortController();
    try {
      await cardFonts().catch(() => {});
      const boxes: Record<string, Box> = {};
      for (const i of v.items) boxes[i.id] = drawItem(i, w, h).box;
      const overlays = await saveItems(v.items, w, h);
      setDone(await runJob<Outcome>("video.make", { plan: planOf(sceneOf(v, boxes), overlays), output: /\.mp4$/i.test(path) ? path : `${path}.mp4`, title: title(v) }, { signal: stop.current.signal, onProgress: (f, message) => setWork({ f, message }) }));
    } catch (e: any) { if (!(e instanceof Stopped)) setError(String(e?.message ?? e)); }
    setWork(null); setBusy(false);
  };
  const song = m.kind === "youtube" ? [m.title, m.by].filter(Boolean).join(", ") : "";
  return (
    <div className="space-y-5">
      <Field label="Shape">
        <div className="grid grid-cols-2 gap-2">
          {SHAPES.map((s) => (
            <button key={s.id} role="radio" aria-checked={v.shape === s.id} disabled={!!work} onClick={() => change((x) => ({ ...x, shape: s.id }))} className={`flex items-center gap-3 rounded-xl border p-3 text-left ${v.shape === s.id ? "border-accent bg-accent-soft" : "border-line bg-card hover:border-line-strong"}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center"><span className="rounded-[3px] border-2 border-current text-accent" style={{ width: 30 * Math.min(1, s.w / s.h), height: 30 * Math.min(1, s.h / s.w) }} /></span>
              <span className="min-w-0"><span className="block text-[13px] font-medium">{s.label}</span><span className="block text-[11px] leading-tight text-faint">{s.hint}</span></span>
            </button>
          ))}
        </div>
      </Field>
      {v.shape === "9:16" && <Toggle checked={guides} onChange={setGuides} label="Show where Instagram's buttons go" hint="Keep titles out of the shaded parts. They are not in the saved video." />}
      {lost > 0 && <Notice kind="warn">{lost === 1 ? "One clip's file" : `${lost} clips' files`} can't be found. Swap or remove the clips marked with a triangle first.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {work ? <Working work={work} stop={() => stop.current?.abort()} /> : <Button variant="primary" size="lg" className="w-full" disabled={!v.clips.length || lost > 0} icon={<Download size={17} />} onClick={save}>Save the video</Button>}
      {!work && <p className="-mt-3 text-center text-xs text-faint">{v.clips.length ? `${clock(seconds)} long, ${w} × ${h}, MP4. No watermark.` : "Add some photos or videos first."}</p>}
      {done && (
        <div className="space-y-3 rounded-xl border border-line bg-card p-4" data-testid="video-done">
          <div className="flex items-center gap-2 text-sm font-medium"><CircleCheck size={18} className="text-ok" /> Your video is ready{done.after ? ` (${bytes(done.after)})` : ""}</div>
          <div className="flex gap-2"><Button size="sm" icon={<ExternalLink size={14} />} onClick={() => openPath(done.outputs[0])}>Play it</Button><Button size="sm" icon={<FolderOpen size={14} />} onClick={() => revealPath(done.outputs[0])}>Show in folder</Button></div>
        </div>
      )}
      {m.kind !== "file" && v.clips.length > 0 && (
        <div className="rounded-xl border border-line p-4" data-testid="song-steps">
          <h3 className="text-sm font-semibold">Add the song in Instagram</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] text-muted">
            <li>Send the saved video to your phone.</li>
            <li>In Instagram, start a new reel and choose the video.</li>
            {m.kind === "youtube" ? <>
              <li>Tap the music note and search for {song ? <b className="text-text">{song}</b> : "your song"}.</li>
              <li>Move the song so it starts at <b className="text-text" data-testid="song-start">{clock(m.start, true)}</b>. The cuts then land on the beat.</li>
            </> : <li>Tap the music note and choose a song of about {m.bpm} beats a minute.</li>}
          </ol>
          {song && <Button size="sm" className="mt-3" icon={<Copy size={13} />} onClick={() => navigator.clipboard.writeText(song).then(() => setCopied(true)).catch(() => setError("The song's name could not be copied. Select it above and copy it."))}>{copied ? "Copied" : "Copy the song's name"}</Button>}
          {m.kind === "youtube" && <p className="mt-3 text-xs text-faint">Instagram's version of a song can start a moment earlier or later than YouTube's. If the cuts feel off, nudge the song a little.</p>}
        </div>
      )}
    </div>
  );
}
