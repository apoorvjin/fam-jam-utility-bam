import { lazy, Suspense, useEffect } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { Sidebar } from "./components/Sidebar";
import { Welcome } from "./components/Welcome";
import { onFileDrop } from "./lib/api";
import { useStore } from "./lib/store";
import { TOOL_COMPONENTS } from "./tools";
import CalendarView from "./views/Calendar";
import { useBills } from "./lib/billsStore";
import { Toasts } from "./components/Toasts";
import { useReminders } from "./lib/useReminders";
import { useSources } from "./lib/useSources";
import Bills from "./views/Bills";
import Category from "./views/Category";
import Home from "./views/Home";
import Recent from "./views/Recent";
import Settings from "./views/Settings";

// Loaded when first opened: the drawings and lettering would slow down starting the app.
const Invites = lazy(() => import("./views/Invites"));
const Videos = lazy(() => import("./views/Videos"));

function useTheme() {
  const theme = useStore((s) => s.prefs.theme);
  const large = useStore((s) => s.prefs.largeText);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const t = theme === "system" ? (media.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = t;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.largeText = String(large);
  }, [large]);
}

export default function App() {
  const ready = useStore((s) => s.ready);
  const view = useStore((s) => s.view);
  const setDragging = useStore((s) => s.setDragging);
  useTheme();
  useReminders();
  useSources();

  useEffect(() => {
    useStore.getState().init().then(() => useBills.getState().load());
    // Files dropped anywhere on the window go to whichever screen is open.
    return onFileDrop((paths) => window.dispatchEvent(new CustomEvent("fjub-drop", { detail: paths })), setDragging);
  }, [setDragging]);

  if (!ready) return null;
  const ToolView = view.name === "tool" ? TOOL_COMPONENTS[view.tool] : null;

  return (
    <div className="flex h-full">
      <Sidebar />
      <main className="min-w-0 flex-1">
        {view.name === "home" && <Home />}
        {view.name === "recent" && <Recent />}
        {view.name === "settings" && <Settings />}
        {view.name === "calendar" && <CalendarView key={view.key} date={view.date} />}
        {view.name === "bills" && <Bills />}
        {view.name === "invites" && <Suspense fallback={null}><Invites key={view.key} /></Suspense>}
        {view.name === "video" && <Suspense fallback={null}><Videos key={view.key} /></Suspense>}
        {view.name === "category" && <Category category={view.category} />}
        {view.name === "tool" && ToolView && <ToolView key={view.key} presetId={view.presetId} />}
      </main>
      <CommandPalette />
      <Welcome />
      <Toasts />
    </div>
  );
}
