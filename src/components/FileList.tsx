import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { ArrowDownAZ, GripVertical, KeyRound, Loader2, MapPin, Plus, Upload, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { pickFiles } from "../lib/api";
import { makeItems, unlockItem, type FileItem, type FileKind } from "../lib/files";
import { bytes } from "../lib/format";
import { useStore } from "../lib/store";
import { Thumb } from "./Thumb";
import { Button, IconButton, TextInput } from "./ui";
import { useDropTarget } from "./useJob";

/** File state + adding/removing, shared by every tool. */
/** `divert` can claim some dropped files for another purpose; it returns the ones left for the list. */
export function useFiles(accept: FileKind[], multiple: boolean, divert?: (paths: string[]) => string[]) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  const add = async (paths: string[]) => {
    if (!paths.length) return;
    setLoading(true);
    const { items, rejected } = await makeItems(multiple ? paths : paths.slice(0, 1), accept);
    setRejected(rejected);
    setFiles((cur) => (multiple ? [...cur, ...items.filter((i) => !cur.some((c) => c.original === i.original))] : items.slice(0, 1)));
    setLoading(false);
  };
  const browse = async () => add(await pickFiles(accept.includes("pdf") && !accept.includes("image") ? "pdf" : "image", multiple));
  const remove = (id: string) => setFiles((cur) => cur.filter((f) => f.id !== id));
  const update = (id: string, patch: Partial<FileItem>) => setFiles((cur) => cur.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const replace = (item: FileItem) => setFiles((cur) => cur.map((f) => (f.id === item.id ? item : f)));
  const clear = () => setFiles([]);

  useDropTarget((paths) => add(divert ? divert(paths) : paths));
  // Files handed over from Home / the command palette.
  useEffect(() => {
    const incoming = useStore.getState().takeIncoming();
    if (incoming.length) add(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = files.filter((f) => !f.error && !(f.encrypted && !f.password));
  return { files, setFiles, add, browse, remove, update, replace, clear, loading, rejected, ready };
}

export type FilesApi = ReturnType<typeof useFiles>;

export function DropZone({ api, kind, multiple, title, compact }: { api: FilesApi; kind: "pdf" | "image"; multiple: boolean; title?: string; compact?: boolean }) {
  const dragging = useStore((s) => s.dragging);
  const noun = kind === "pdf" ? (multiple ? "PDFs" : "a PDF") : multiple ? "photos" : "a photo";
  return (
    <button
      type="button"
      onClick={api.browse}
      className={clsx(
        "group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors",
        compact ? "py-6" : "py-16",
        dragging ? "border-accent bg-accent-soft" : "border-line-strong hover:border-accent hover:bg-accent-soft/40",
      )}
    >
      {api.loading ? (
        <Loader2 className="animate-spin text-accent" size={30} />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-transform group-hover:scale-105">
          <Upload size={26} />
        </div>
      )}
      <div className="mt-4 text-[15px] font-semibold">{title ?? `Drop ${noun} here`}</div>
      <div className="mt-1 text-sm text-muted">
        or <span className="text-accent underline-offset-2 group-hover:underline">click to choose</span>
        {kind === "image" && <span className="text-faint"> · JPG, PNG, HEIC, WebP…</span>}
      </div>
    </button>
  );
}

export function FileList({
  api,
  sortable = true,
  extra,
  showPageSpec,
  onSelect,
  selectedId,
}: {
  api: FilesApi;
  sortable?: boolean;
  extra?: (f: FileItem) => ReactNode;
  showPageSpec?: boolean;
  onSelect?: (f: FileItem) => void;
  selectedId?: string;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    api.setFiles((cur) => {
      const from = cur.findIndex((f) => f.id === e.active.id);
      const to = cur.findIndex((f) => f.id === e.over!.id);
      return arrayMove(cur, from, to);
    });
  };
  return (
    <div className="space-y-2">
      {api.rejected.length > 0 && <div className="text-xs text-warn">Skipped {api.rejected.join(", ")} — that kind of file doesn’t work with this tool.</div>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={api.files.map((f) => f.id)} strategy={verticalListSortingStrategy}>
          {api.files.map((f, i) => (
            <Row key={f.id} item={f} index={i} api={api} sortable={sortable && api.files.length > 1} extra={extra} showPageSpec={showPageSpec} onSelect={onSelect} selected={selectedId === f.id} />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}

function Row({ item, index, api, sortable, extra, showPageSpec, onSelect, selected }: {
  item: FileItem; index: number; api: FilesApi; sortable: boolean; extra?: (f: FileItem) => ReactNode; showPageSpec?: boolean;
  onSelect?: (f: FileItem) => void; selected?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !sortable });
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState("");
  const needsPassword = item.encrypted && !item.password;
  const meta = [
    item.kind === "pdf" && item.pages ? `${item.pages} page${item.pages === 1 ? "" : "s"}` : null,
    item.width ? `${item.width}×${item.height}` : null,
    item.size ? bytes(item.size) : null,
  ].filter(Boolean);

  const unlock = async () => {
    try {
      api.replace(await unlockItem(item, pw));
      setPwError("");
    } catch {
      setPwError("Wrong password");
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => onSelect?.(item)}
      className={clsx(
        "fade-in flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 transition-colors",
        selected ? "border-accent" : "border-line",
        isDragging && "z-10 shadow-xl",
        onSelect && "cursor-pointer hover:bg-card-hover",
      )}
    >
      {sortable ? (
        <button {...attributes} {...listeners} aria-label={`Move ${item.name}`} className="cursor-grab text-faint hover:text-text active:cursor-grabbing">
          <GripVertical size={16} />
        </button>
      ) : null}
      {sortable && <span className="w-5 text-center text-xs font-semibold text-faint">{index + 1}</span>}
      <Thumb item={item} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium" title={item.original}>
          {item.name}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {item.error ? <span className="text-danger">{item.error}</span> : meta.join(" · ")}
          {item.hasLocation && (
            <span className="inline-flex items-center gap-0.5 text-warn" title="This photo contains GPS location">
              <MapPin size={11} /> location
            </span>
          )}
          {item.encrypted && item.password && <span className="text-ok">🔓 unlocked</span>}
        </div>
        {needsPassword && (
          <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <KeyRound size={14} className="text-warn" />
            <TextInput type="password" placeholder="This PDF has a password — type it" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && unlock()} className="h-8 max-w-60 text-[13px]" />
            <Button size="sm" onClick={unlock}>Unlock</Button>
            {pwError && <span className="text-xs text-danger">{pwError}</span>}
          </div>
        )}
      </div>
      {showPageSpec && item.kind === "pdf" && !needsPassword && (
        <div onClick={(e) => e.stopPropagation()} className="w-36">
          <TextInput
            placeholder="All pages"
            value={item.pageSpec ?? ""}
            onChange={(e) => api.update(item.id, { pageSpec: e.target.value })}
            className="h-8 text-[13px]"
            title="Pages to include, e.g. 1-3, 7"
          />
        </div>
      )}
      {extra?.(item)}
      <IconButton label={`Remove ${item.name}`} onClick={(e) => { e.stopPropagation(); api.remove(item.id); }}>
        <X size={16} />
      </IconButton>
    </div>
  );
}

export function FileListToolbar({ api, sortByName = true }: { api: FilesApi; sortByName?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" icon={<Plus size={15} />} onClick={api.browse}>Add more</Button>
      {sortByName && api.files.length > 1 && (
        <Button size="sm" variant="ghost" icon={<ArrowDownAZ size={15} />} onClick={() => api.setFiles((c) => [...c].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })))}>
          Sort A–Z
        </Button>
      )}
      <div className="flex-1" />
      {api.files.length > 0 && <Button size="sm" variant="ghost" onClick={api.clear}>Clear all</Button>}
    </div>
  );
}
