/** The video's code from any kind of YouTube or YouTube Music link, or null. */
export function videoCode(link: string): string | null {
  const t = link.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  const code = host === "youtu.be" ? u.pathname.slice(1).split("/")[0] : /^youtube(-nocookie)?\.com$/.test(host) ? (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]+)/)?.[1] ?? "") : "";
  return /^[\w-]{11}$/.test(code) ? code : null;
}

/** "t=1m5s", "t=65" or "start=65" in a link, in seconds. */
export function startIn(link: string): number {
  const v = link.match(/[?&#](?:t|start)=([\dhms]+)/)?.[1] ?? "";
  if (/^\d+$/.test(v)) return +v;
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + (+(m[3] ?? 0)) : 0;
}

export const watchLink = (code: string, t = 0) => `https://www.youtube.com/watch?v=${code}${t >= 1 ? `&t=${Math.floor(t)}s` : ""}`;

/** Why YouTube's player wouldn't play, in plain words. */
export function playerProblem(code: number | string): string {
  if (code === "offline") return "YouTube couldn't be reached. Check your internet connection.";
  if (code === 2 || code === 100) return "That video wasn't found. It may be private or removed.";
  if (code === 101 || code === 150) return "The owner of this song doesn't allow it to play inside other apps.";
  return "YouTube's player didn't start here.";
}
