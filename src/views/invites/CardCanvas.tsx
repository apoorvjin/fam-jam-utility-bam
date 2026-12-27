import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { cardFonts } from "../../lib/invites/fonts";
import type { Fitted } from "../../lib/invites/layout";
import { ratioOf, type Invite } from "../../lib/invites/model";
import { drawCard, type CardOptions } from "../../lib/invites/render";

// Drawing happens one card at a time so a page full of thumbnails never freezes the window.
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(job: () => Promise<T>): Promise<T> => {
  const p = queue.then(() => new Promise<void>((r) => requestAnimationFrame(() => r()))).then(job);
  queue = p.catch(() => undefined);
  return p;
};

/** What the drawing depends on: guests and e-mail text don't change the picture. */
const look = (i: Invite) => { const { guests: _g, updated: _u, photo, ...rest } = i; return JSON.stringify([rest, photo && { ...photo, data: photo.data.length + photo.data.slice(-24) }]); };

export function CardCanvas({ invite, width, countryCode, part, eager, className, onFit, label }: { invite: Invite; width: number; countryCode: string; part?: CardOptions["part"]; /** Draw straight away (the main preview), not only when scrolled into view. */ eager?: boolean; className?: string; onFit?: (f: Fitted) => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(!!eager);
  const [failed, setFailed] = useState("");
  const key = useMemo(() => look(invite), [invite]);
  const fit = useRef(onFit);
  fit.current = onFit;

  useEffect(() => {
    if (near || !ref.current) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "300px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near) return;
    let live = true;
    const draw = async () => {
      await cardFonts();
      if (!live || !ref.current) return;
      // Twice the size shown: small letters are much clearer scaled down.
      const off = document.createElement("canvas");
      const f = await drawCard(off, invite, width * 2, { countryCode, part });
      if (!live || !ref.current) return;
      const c = ref.current;
      c.width = off.width; c.height = off.height;
      c.getContext("2d")!.drawImage(off, 0, 0);
      c.dataset.ready = "1";
      setFailed("");
      fit.current?.(f);
    };
    (eager ? draw() : inTurn(() => (live ? draw() : Promise.resolve()))).catch((e) => live && setFailed(String(e?.message ?? e)));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, key, width, countryCode, part, eager]);

  return (
    <>
      <canvas ref={ref} role="img" aria-label={label} style={{ width: "100%", aspectRatio: String(1 / ratioOf(invite.shape)) }} className={clsx("block bg-card", className)} />
      {failed && <div className="p-2 text-xs text-danger">{failed}</div>}
    </>
  );
}
