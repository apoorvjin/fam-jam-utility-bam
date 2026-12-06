import { Star } from "lucide-react";
import { useStore } from "../lib/store";
import type { ToolMeta } from "../tools/registry";

export function ToolCard({ tool, files }: { tool: ToolMeta; files?: string[] }) {
  const openTool = useStore((s) => s.openTool);
  const fav = useStore((s) => (s.prefs.favorites[s.prefs.activeProfile] ?? []).includes(tool.id));
  const color = tool.category === "pdf" ? "var(--tag-pdf)" : "var(--tag-photo)";
  const Icon = tool.icon;
  return (
    <button
      onClick={() => openTool(tool.id, files)}
      className="group relative flex flex-col items-start gap-3 rounded-2xl border border-line bg-panel p-4 text-left transition-all hover:-translate-y-0.5 hover:border-line-strong hover:bg-card hover:shadow-[var(--shadow)]"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>
        <Icon size={20} />
      </div>
      <div>
        <div className="text-[14.5px] font-semibold">{tool.name}</div>
        <div className="mt-1 text-[12.5px] leading-snug text-muted">{tool.blurb}</div>
      </div>
      {fav && <Star size={14} className="absolute right-3 top-3 fill-warn text-warn" />}
    </button>
  );
}
