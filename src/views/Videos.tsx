import { CalendarDays, Clapperboard, Copy, FolderOpen, ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, IconButton, Notice } from "../components/ui";
import { useDropTarget } from "../components/useJob";
import { call, pickFiles, pickFolder } from "../lib/api";
import { fileName } from "../lib/format";
import { clock, mediaOf, newId, newVideo, title, type Video } from "../lib/video/model";
import { secondsOf } from "../lib/video/plan";
import { useVideos } from "../lib/video/store";
import { Editor, type First } from "./video/Editor";
import { EventPicker } from "./video/EventPicker";
import { Shot } from "./video/Shot";

export default function Videos() {
  const { doc, loaded, error, load, upsert, remove, update } = useVideos();
  const [open, setOpen] = useState<{ v: Video; first?: First } | null>(null);
  const [gone, setGone] = useState<Video | null>(null); const [picking, setPicking] = useState(false); const [missing, setMissing] = useState("");
  useEffect(() => { load(); call("video_ready").catch((e) => setMissing(String(e?.message ?? e))); }, [load]);
  const begin = (first: First) => { if (first.paths.length) setOpen({ v: newVideo({ name: first.name ?? "" }), first }); };
  useDropTarget((paths) => { if (!open && loaded) begin({ paths }); });

  if (error && !loaded) return <div className="p-10"><Notice kind="error">{error}</Notice></div>;
  if (!loaded) return null;
  if (open) return <Editor key={open.v.id} start={open.v} first={open.first} close={() => setOpen(null)} />;

  const ways = [
    { icon: FolderOpen, label: "From a folder", hint: "The app picks the best moments in it.", go: async () => { const p = await pickFolder(); if (p) { update((d) => ({ ...d, folder: p })); begin({ paths: [p], name: fileName(p) }); } } },
    { icon: CalendarDays, label: "From a calendar event", hint: "Finds the photos and videos from those days.", go: () => setPicking(true) },
    { icon: ImagePlus, label: "From photos and videos", hint: "Choose the files yourself.", go: async () => begin({ paths: await pickFiles("media") }) },
  ];
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-10 pb-16 pt-9">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Clapperboard size={24} /></div>
          <div className="flex-1">
            <h1 className="text-[30px] font-bold tracking-tight">Video Create</h1>
            <p className="mt-0.5 text-[15px] text-muted">Turn your photos and clips into a reel, cut to the beat of a song. Everything stays on this computer.</p>
          </div>
        </div>
        {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}
        {missing && <div className="mt-4"><Notice kind="warn">{missing}</Notice></div>}
        {gone && <div className="mt-4"><Notice><span className="flex items-center gap-3"><span className="flex-1">Deleted “{title(gone)}”. Your photos and saved videos were not touched.</span><Button size="sm" onClick={() => { upsert(gone); setGone(null); }}>Undo</Button></span></Notice></div>}
        <div className="mt-7 grid gap-3 md:grid-cols-3">
          {ways.map((w) => (
            <button key={w.label} onClick={w.go} disabled={!!missing} className="flex flex-col items-start rounded-2xl border border-line bg-panel p-5 text-left hover:border-accent disabled:opacity-50">
              <w.icon size={22} className="text-accent" /><span className="mt-3 text-[15px] font-semibold">{w.label}</span><span className="mt-0.5 text-[13px] text-muted">{w.hint}</span>
            </button>
          ))}
        </div>
        {doc.videos.length > 0 && (
          <section className="mt-9">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">My videos</h2>
            <ul className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
              {[...doc.videos].sort((a, b) => b.updated - a.updated).map((v) => { const c = v.clips[0]; return (
                <li key={v.id} className="group relative" data-testid="my-video">
                  <button className="block w-full text-left" onClick={() => setOpen({ v })}>
                    <div className="relative aspect-[9/14] overflow-hidden rounded-xl border border-line group-hover:border-line-strong">{c && <Shot media={mediaOf(v, c)} at={c.from + 0.3} x={c.x} y={c.y} className="h-full w-full" />}<span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 text-[11px] text-white">{clock(secondsOf(v))}</span></div>
                    <div className="mt-1.5 truncate text-[13px] font-medium">{title(v)}</div>
                    <div className="text-xs text-faint">{v.clips.length} clips</div>
                  </button>
                  <div className="absolute right-1.5 top-1.5 flex gap-1 rounded-lg bg-panel/90 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <IconButton label={`Make a copy of ${title(v)}`} onClick={() => upsert({ ...v, id: newId(), name: `${title(v)} copy` })}><Copy size={14} /></IconButton>
                    <IconButton label={`Delete ${title(v)}`} onClick={() => { remove(v.id); setGone(v); }}><Trash2 size={14} /></IconButton>
                  </div>
                </li>
              ); })}
            </ul>
          </section>
        )}
      </div>
      {picking && <EventPicker close={() => setPicking(false)} pick={(e) => { setPicking(false); begin({ paths: [e.folder], days: e.days, name: e.title }); }} />}
    </div>
  );
}
