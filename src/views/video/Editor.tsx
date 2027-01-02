import { arrayMove } from "@dnd-kit/sortable";
import clsx from "clsx";
import { ArrowLeft, Download, Film, Images, Music2, Scissors, Type, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, IconButton, Notice } from "../../components/ui";
import { useDropTarget } from "../../components/useJob";
import { pickFiles, pickFolder, SONG_TYPES } from "../../lib/api";
import { fileName } from "../../lib/format";
import { cardFonts } from "../../lib/invites/fonts";
import { arrange, clipFor } from "../../lib/video/arrange";
import { addMedia, checkMedia, Stopped } from "../../lib/video/engine";
import { FPS, title, type Clip, type Item, type Media, type Music, type Video } from "../../lib/video/model";
import { lengthBeats } from "../../lib/video/plan";
import { Player } from "../../lib/video/player";
import { useVideos } from "../../lib/video/store";
import { forgetItems } from "../../lib/video/titles";
import { ClipPanel } from "./ClipPanel";
import { EventPicker, type FromEvent } from "./EventPicker";
import { FinishPanel } from "./FinishPanel";
import { MediaPanel, type Change, type Work } from "./MediaPanel";
import { MusicPanel } from "./MusicPanel";
import { SongDock, type Dock } from "./SongDock";
import { Stage } from "./Stage";
import { Timeline } from "./Timeline";
import { TitlePanel } from "./TitlePanel";

type Tab = "media" | "music" | "clip" | "titles" | "finish";
export type First = { paths: string[]; days?: [string, string]; name?: string };
const TABS: { id: Tab; label: string; icon: typeof Film }[] = [{ id: "media", label: "Clips", icon: Images }, { id: "music", label: "Music", icon: Music2 }, { id: "clip", label: "Edit clip", icon: Scissors }, { id: "titles", label: "Titles", icon: Type }, { id: "finish", label: "Finish", icon: Download }];

const laidOut = (v: Video): Video => ({ ...v, clips: arrange(v).clips, touched: false });
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function Editor({ start, first, close }: { start: Video; first?: First; close: () => void }) {
  const { upsert, error, update } = useVideos();
  const [v, setV] = useState(start);
  const [tab, setTab] = useState<Tab>("media");
  const [sel, setSel] = useState<{ kind: "clip" | "item"; id: string } | null>(null);
  const [work, setWork] = useState<Work>(null); const [note, setNote] = useState(""); const [picking, setPicking] = useState(false);
  const [guides, setGuides] = useState(false); const [busy, setBusy] = useState(false); const [trouble, setTrouble] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [player] = useState(() => new Player());
  const dock = useRef<Dock | null>(null);
  const steps = useRef<Video[]>([]); const last = useRef({ group: "", at: 0 }); const live = useRef(v);
  const stop = useRef<AbortController | null>(null);

  const put = useCallback((next: Video) => { live.current = next; setV(next); upsert(next); }, [upsert]);
  /** One step of undo per change; quick changes to the same thing (typing, dragging) count as one. */
  const change = useCallback<Change>((fn, group = "") => {
    const before = live.current; const next = fn(before);
    if (next === before) return;
    const now = Date.now();
    const joined = group !== "" && group === last.current.group && now - last.current.at < 1500;
    last.current = { group, at: now };
    if (!joined) steps.current = [...steps.current.slice(-60), before];
    put(next);
  }, [put]);
  const done = useCallback(() => { last.current = { group: "", at: 0 }; }, []);
  const undo = useCallback(() => {
    const prev = steps.current.pop();
    if (!prev) return;
    done(); put(prev);
  }, [put, done]);

  useEffect(() => {
    player.open(); player.onTrouble = setTrouble;
    return () => { player.close(); stop.current?.abort(); };
  }, [player]);
  // Shown at once, and again when the lettering for titles has loaded.
  const [fonts, setFonts] = useState(false);
  useEffect(() => { let on = true; cardFonts().catch(() => {}).finally(() => { if (on) { forgetItems(); setFonts(true); } }); return () => { on = false; }; }, []);
  useEffect(() => { player.show(v); }, [player, v, fonts]);
  useEffect(() => { player.outside = { get working() { return !!dock.current?.working; }, play: (t) => dock.current?.play(t), pause: () => dock.current?.pause(), now: () => dock.current?.now() ?? null }; }, [player]);

  const add = useCallback(async (f: First) => {
    if (!f.paths.length || stop.current) return;
    const mine = new AbortController(); stop.current = mine;
    setTab("media"); setNote(""); setWork({ f: 0, message: "Looking for photos and videos…" });
    try {
      const r = await addMedia(f.paths, live.current.media, { days: f.days, signal: mine.signal, onProgress: (x, message) => setWork({ f: x, message }) });
      const waits = live.current.touched && live.current.clips.length > 0;
      if (r.media.length) change((x) => { const n = { ...x, name: x.name || f.name || "", media: [...x.media, ...r.media] }; return waits ? n : laidOut(n); });
      const photos = r.media.filter((m) => m.kind === "photo").length; const films = r.media.length - photos;
      const got = [photos && plural(photos, "photo"), films && plural(films, "video")].filter(Boolean).join(" and ");
      setNote([
        got ? `Added ${got}.` : r.seen ? (f.days ? "No photos or videos from those days were found in that folder." : "Nothing new was found.") : "No photos or videos were found there.",
        r.unreadable.length && `${plural(r.unreadable.length, "file")} could not be opened: ${r.unreadable.slice(0, 3).map(fileName).join(", ")}${r.unreadable.length > 3 ? "…" : ""}`,
        r.tooMany && "There were too many to use at once, so only some were added. Try a smaller folder, or an event from your calendar.",
        got && waits && "Your own arrangement was kept. Swap the new ones in, or press “Arrange again”.",
      ].filter(Boolean).join(" "));
    } catch (e: any) { if (!mine.signal.aborted) setNote(e instanceof Stopped ? "" : String(e?.message ?? e)); }
    if (stop.current === mine) stop.current = null;
    setWork(null);
  }, [change]);

  useEffect(() => {
    let on = true;
    // A moment's wait, so a page shown twice in a row doesn't start twice.
    const t = window.setTimeout(() => {
      if (first) add(first);
      else if (live.current.media.length) checkMedia(live.current.media).then((media) => { if (on && media.some((m, i) => m !== live.current.media[i]) && media.length === live.current.media.length) { const n = { ...live.current, media }; live.current = n; setV(n); } }).catch(() => {});
    }, 0);
    return () => { on = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const folder = async () => { const p = await pickFolder(); if (p) { update((d) => ({ ...d, folder: p })); add({ paths: [p], name: fileName(p) }); } };
  const files = async () => add({ paths: await pickFiles("media") });
  const event = (e: FromEvent) => { setPicking(false); add({ paths: [e.folder], days: e.days, name: e.title }); };
  useDropTarget((paths) => {
    const isSong = (p: string) => SONG_TYPES.some((x) => p.toLowerCase().endsWith(`.${x}`));
    const song = paths.find(isSong); const rest = paths.filter((p) => !isSong(p));
    if (rest.length) add({ paths: rest });
    else if (song) { setTab("music"); setTimeout(() => window.dispatchEvent(new CustomEvent("fjub-song", { detail: song })), 50); }
  });

  const setMusic = (music: Music, group?: string) => change((x) => { const n = { ...x, music }; return x.touched || !x.clips.length ? n : laidOut(n); }, group);
  const select = useCallback((s: typeof sel) => { setSel(s); if (s) setTab(s.kind === "clip" ? "clip" : "titles"); }, []);
  const clip = sel?.kind === "clip" ? v.clips.find((c) => c.id === sel.id) ?? null : null;
  const item = sel?.kind === "item" ? v.items.find((i) => i.id === sel.id) ?? null : null;
  const onClip = (id: string, c: Partial<Clip>) => change((x) => ({ ...x, touched: true, clips: x.clips.map((y) => (y.id === id ? { ...y, ...c } : y)) }), `view-${id}`);
  const onItem = (id: string, c: Partial<Item>) => change((x) => ({ ...x, items: x.items.map((y) => (y.id === id ? { ...y, ...c } : y)) }), `place-${id}`);
  const removeItem = (id: string) => { change((x) => ({ ...x, items: x.items.filter((y) => y.id !== id) })); setSel(null); };
  const beatNow = () => { const t = player.n / FPS; const g = player.scene.g.times; let b = 0; while (b + 1 < g.length && g[b + 1] <= t + 0.02) b++; return Math.min(b, Math.max(0, lengthBeats(live.current) - 1)); };
  const use = (m: Media) => change((x) => {
    const k = m.moments.reduce((a, b) => (b.score > a.score && !x.clips.some((c) => c.media === m.id && Math.abs(c.from - b.start) < 1) ? b : a));
    return { ...x, touched: true, clips: [...x.clips, clipFor(x, { media: m, moment: k }, 4, 4 * (player.scene.g.times[1] || 0.5), x.clips.length)] };
  });

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && (el as HTMLInputElement).type !== "range") return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      // A focused button or clip has its own use for these keys.
      else if (el.closest("button,[role=dialog],input")) return;
      else if (e.key === " ") { e.preventDefault(); if (player.playing) player.pause(); else player.play(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const s = player.scene.placed.map((p) => p.first);
        const to = e.key === "ArrowRight" ? s.find((n) => n > player.n) : [...s].reverse().find((n) => n < player.n - 8);
        if (to !== undefined) { e.preventDefault(); player.seek(to); }
      } else if ((e.key === "Delete" || e.key === "Backspace") && sel) {
        if (sel.kind === "item") removeItem(sel.id);
        else { change((x) => ({ ...x, touched: true, clips: x.clips.filter((c) => c.id !== sel.id) })); setSel(null); }
      } else if (e.key === "Escape") setSel(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const m = v.music;
  return (
    <div className="flex h-full flex-col" data-testid="video-editor">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3">
        <IconButton label="Back to all videos" onClick={close}><ArrowLeft size={18} /></IconButton>
        <input aria-label="Name of the video" value={v.name} placeholder="Untitled video" onChange={(e) => change((x) => ({ ...x, name: e.target.value }), "name")} className="min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 py-1 text-[17px] font-semibold outline-none placeholder:text-faint hover:bg-card focus:bg-card" />
        <span className={clsx("text-xs", error ? "text-danger" : "text-faint")}>{error ?? (v.media.length ? "Saved" : "")}</span>
        <Button size="sm" icon={<Undo2 size={14} />} disabled={!steps.current.length || busy} onClick={undo}>Undo</Button>
        <Button size="sm" variant="primary" icon={<Download size={14} />} onClick={() => setTab("finish")}>Finish</Button>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-5">
          {trouble && <Notice kind="warn">{trouble}</Notice>}
          {v.clips.length ? <>
            <Stage v={v} player={player} clip={clip} item={item} onItem={onItem} onClip={onClip} onDone={done} select={select} removeItem={removeItem} guides={guides} />
            <Timeline v={v} player={player} selected={sel} select={select} done={done}
              reorder={(a, b) => change((x) => ({ ...x, touched: true, clips: arrayMove(x.clips, x.clips.findIndex((c) => c.id === a), x.clips.findIndex((c) => c.id === b)) }))}
              setBeats={(id, beats) => change((x) => ({ ...x, touched: true, clips: x.clips.map((c) => (c.id === id ? { ...c, beats } : c)) }), `beats-${id}`)} />
          </> : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong px-8 text-center">
              <Film size={34} className="text-accent" />
              <p className="mt-3 text-lg font-semibold">{work ? "Finding the best moments…" : title(v)}</p>
              <p className="mt-1 max-w-sm text-sm text-muted">{work ? "Blurry, dark and repeated shots are left out. Your files are not changed or sent anywhere." : "Drop a folder, photos or videos here, or use the buttons on the right."}</p>
            </div>
          )}
        </div>
        <aside className="flex w-[380px] shrink-0 flex-col border-l border-line bg-panel">
          {m.kind === "youtube" && <SongDock key={m.video} ref={dock} video={m.video} start={m.start} onState={setState} onAbout={(a) => { const now = live.current.music; if (now.kind === "youtube" && now.video === m.video && (a.title !== now.title || a.by !== now.by)) put({ ...live.current, music: { ...now, title: a.title, by: a.by, length: a.length } }); }} />}
          <div role="tablist" className="flex border-b border-line px-2">
            {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={clsx("flex flex-1 flex-col items-center gap-1 border-b-2 py-2.5 text-[11.5px] font-medium", tab === t.id ? "border-accent text-text" : "border-transparent text-muted hover:text-text")}><t.icon size={16} />{t.label}</button>)}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5" role="tabpanel" key={tab}>
            {tab === "media" && <MediaPanel v={v} change={change} work={work} stop={() => stop.current?.abort()} add={{ folder, files, event: () => setPicking(true) }} again={() => change(laidOut)} note={note} use={use} />}
            {tab === "music" && <MusicPanel v={v} setMusic={setMusic} player={player} dock={dock} state={state} />}
            {tab === "clip" && <ClipPanel v={v} clip={clip} change={change} select={(id) => setSel(id ? { kind: "clip", id } : null)} />}
            {tab === "titles" && <TitlePanel v={v} g={player.scene.g} item={item} now={beatNow} change={change} select={(id) => setSel(id ? { kind: "item", id } : null)} />}
            {tab === "finish" && <FinishPanel v={v} change={change} guides={guides} setGuides={setGuides} pause={() => player.pause()} setBusy={setBusy} />}
          </div>
        </aside>
      </div>
      {picking && <EventPicker pick={event} close={() => setPicking(false)} />}
    </div>
  );
}
