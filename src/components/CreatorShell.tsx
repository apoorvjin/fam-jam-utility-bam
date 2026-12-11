import { Star } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "../lib/store";
import { CATEGORY_LABEL, categoryColor, type ToolMeta } from "../tools/registry";
import { IconButton } from "./ui";

/** Frame for tools that make something from typed details (no input files): preview on the left, settings and save on the right. */
export function CreatorShell({ tool, children, side, footer }: { tool: ToolMeta; children: ReactNode; side: ReactNode; footer: ReactNode }) {
  const favorites = useStore((s) => s.prefs.favorites[s.prefs.activeProfile] ?? []);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const setView = useStore((s) => s.setView);
  const fav = favorites.includes(tool.id);
  const Icon = tool.icon;
  const color = categoryColor(tool.category);
  return (
    <div className="flex h-full min-h-0">
      <div className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-8 pb-16 pt-7">
          <button onClick={() => setView({ name: "category", category: tool.category })} className="mb-3 text-xs font-medium text-faint hover:text-text">
            {CATEGORY_LABEL[tool.category]} ›
          </button>
          <div className="mb-7 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}>
              <Icon size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] font-bold tracking-tight">{tool.name}</h1>
              <p className="mt-0.5 text-[15px] text-muted">{tool.blurb}</p>
            </div>
            <IconButton label={fav ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFavorite(tool.id)} className="h-10 w-10">
              <Star size={19} className={fav ? "fill-warn text-warn" : ""} />
            </IconButton>
          </div>
          {children}
        </div>
      </div>
      <aside className="flex w-[352px] shrink-0 flex-col border-l border-line bg-panel">
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6">{side}</div>
        <div className="space-y-3 border-t border-line p-5">{footer}</div>
      </aside>
    </div>
  );
}
