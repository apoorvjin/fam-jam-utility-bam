export function bytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 KB";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

export function savedPercent(before: number, after: number): number {
  if (!before || after >= before) return 0;
  return Math.round((1 - after / before) * 100);
}

export function fileName(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}

export function dirName(path: string): string {
  const i = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return i > 0 ? path.slice(0, i) : path;
}

export function stem(path: string): string {
  const n = fileName(path);
  const i = n.lastIndexOf(".");
  return i > 0 ? n.slice(0, i) : n;
}

export function ext(path: string): string {
  const n = fileName(path);
  const i = n.lastIndexOf(".");
  return i > 0 ? n.slice(i + 1).toLowerCase() : "";
}

export function timeShort(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function dayLabel(ms: number): string {
  const d = new Date(ms);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** Parse "1-3, 7, 9-end" into page numbers. Returns null when invalid. */
export function parsePages(spec: string, count: number): number[] | null {
  const s = spec.trim();
  if (!s) return Array.from({ length: count }, (_, i) => i + 1);
  const out: number[] = [];
  for (const raw of s.split(/[,;]/)) {
    const part = raw.trim().toLowerCase();
    if (!part) continue;
    const one = (x: string): number | null => {
      const t = x.trim();
      if (t === "end" || t === "last") return count;
      const n = Number(t);
      return Number.isInteger(n) && n >= 1 && n <= count ? n : null;
    };
    if (part.includes("-")) {
      const [a, b] = part.split("-");
      const from = a.trim() ? one(a) : 1;
      const to = b.trim() ? one(b) : count;
      if (from == null || to == null) return null;
      if (from <= to) for (let i = from; i <= to; i++) out.push(i);
      else for (let i = from; i >= to; i--) out.push(i);
    } else {
      const n = one(part);
      if (n == null) return null;
      out.push(n);
    }
  }
  return out.length ? out : null;
}
