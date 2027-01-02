import { ExternalLink } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Button } from "../../components/ui";
import { call, openLink } from "../../lib/api";
import type { Outside } from "../../lib/video/player";
import { playerProblem, watchLink } from "../../lib/video/youtube";

export type Dock = Outside & { /** The song's time this instant, playing or not. Null when the player can't say. */ time: () => number | null };
export type About = { title: string; by: string; length: number };

/** YouTube's own player, always in view while its song is used. */
export const SongDock = forwardRef<Dock, { video: string; start: number; onAbout: (a: About) => void; onState: (s: "loading" | "ready" | "failed") => void }>(function SongDock({ video, start, onAbout, onState }, ref) {
  const [page, setPage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const live = useRef({ ready: false, playing: false, t: 0, at: 0 });
  const tell = useRef({ onAbout, onState }); tell.current = { onAbout, onState };

  useEffect(() => {
    live.current = { ready: false, playing: false, t: 0, at: 0 };
    setProblem(null); tell.current.onState("loading");
    const fail = (why: string) => { live.current.ready = false; setProblem(why); tell.current.onState("failed"); };
    let origin = "";
    call<string>("song_player").then((url) => { if (!url) return fail(playerProblem("offline")); origin = new URL(url).origin; setPage(`${url}?v=${video}&t=${Math.floor(start)}`); }).catch((e) => fail(String(e?.message ?? e)));
    const late = window.setTimeout(() => { if (!live.current.ready) fail(playerProblem("slow")); }, 15_000);
    const hear = (e: MessageEvent) => {
      const m = e.data;
      if (!origin || e.origin !== origin || e.source !== frame.current?.contentWindow || m?.from !== "fjub-song" || m.id !== video) return;
      const l = live.current;
      if (m.type === "ready") { window.clearTimeout(late); l.ready = true; setProblem(null); tell.current.onState("ready"); tell.current.onAbout({ title: String(m.title ?? ""), by: String(m.by ?? ""), length: +m.length || 0 }); }
      if (m.type === "state") { l.playing = !!m.playing; l.t = +m.t || 0; l.at = performance.now(); }
      if (m.type === "time") { l.playing = true; l.t = +m.t || 0; l.at = performance.now(); }
      if (m.type === "error") { window.clearTimeout(late); fail(playerProblem(m.code)); }
    };
    window.addEventListener("message", hear);
    return () => { window.clearTimeout(late); window.removeEventListener("message", hear); };
    // The start only matters when the player opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video]);

  useImperativeHandle(ref, () => {
    const send = (m: object) => { if (live.current.ready) frame.current?.contentWindow?.postMessage(m, page ? new URL(page).origin : "*"); };
    const time = () => { const l = live.current; return l.ready ? l.t + (l.playing ? (performance.now() - l.at) / 1000 : 0) : null; };
    return {
      play: (t) => { live.current.playing = false; send({ cmd: "play", t }); },
      pause: () => send({ cmd: "pause" }),
      now: () => (live.current.ready ? (live.current.playing ? time() : null) : null),
      time,
      get working() { return live.current.ready; },
    };
  }, [page]);

  return (
    <div className="border-b border-line bg-black" data-testid="song-dock">
      {problem ? (
        <div className="space-y-2.5 bg-panel p-4 text-[13px] leading-relaxed">
          <p>{problem}</p>
          <p className="text-muted">You can still use the song: open it in your browser, press play, then come back here and tap along.</p>
          <Button size="sm" icon={<ExternalLink size={14} />} onClick={() => openLink(watchLink(video, start))}>Open the song in my browser</Button>
        </div>
      ) : page && <iframe ref={frame} src={page} title="Song on YouTube" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" className="block h-[212px] w-full border-0" />}
    </div>
  );
});
