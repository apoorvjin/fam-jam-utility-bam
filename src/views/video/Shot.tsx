import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { fileUrl } from "../../lib/api";
import { still } from "../../lib/video/engine";
import type { Media } from "../../lib/video/model";

/** A small picture from a photo or video, fetched once it scrolls into view. */
export function Shot({ media, at = 0, x = 0.5, y = 0.5, className }: { media: Media | undefined; at?: number; x?: number; y?: number; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!el.current) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setSeen(true); }, { rootMargin: "200px" });
    io.observe(el.current);
    return () => io.disconnect();
  }, []);
  const key = media ? `${media.copy ?? media.path} ${at.toFixed(1)}` : "";
  useEffect(() => {
    if (!seen || !media || media.broken) { setSrc(null); return; }
    let on = true;
    // Wait a moment, so dragging a slider doesn't ask for every step on the way.
    const t = window.setTimeout(() => still(media, Math.round(at * 10) / 10, 160).then((p) => { if (on) setSrc(fileUrl(p)); }).catch(() => {}), 60);
    return () => { on = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seen]);
  return (
    <div ref={el} className={clsx("overflow-hidden bg-card", className)}>
      {src && <img src={src} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: `${x * 100}% ${y * 100}%` }} />}
    </div>
  );
}
