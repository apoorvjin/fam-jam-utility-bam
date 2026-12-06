import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, RotateCcw, RotateCw, Trash2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { DropZone, FileList, useFiles } from "../../components/FileList";
import { Thumb } from "../../components/Thumb";
import { ToolShell } from "../../components/ToolShell";
import { Button, IconButton, Notice, Section } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput, type FileItem } from "../../lib/files";
import { newId } from "../../lib/store";
import { toolById } from "../registry";

type P = { key: string; page: number; rotate: number };

export default function Organize() {
  const tool = toolById("pdf.organize")!;
  const files = useFiles(["pdf"], false);
  const { job, run, cancel, reset } = useJob();
  const f = files.ready[0];
  const [pages, setPages] = useState<P[]>([]);
  const fresh = (n: number) => Array.from({ length: n }, (_, i) => ({ key: newId(), page: i + 1, rotate: 0 }));

  useEffect(() => setPages(f ? fresh(f.pages ?? 0) : []), [f?.id, f?.pages]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setPages((cur) => arrayMove(cur, cur.findIndex((p) => p.key === e.active.id), cur.findIndex((p) => p.key === e.over!.id)));
  };
  const rotateAll = (d: number) => setPages((cur) => cur.map((p) => ({ ...p, rotate: (p.rotate + d + 360) % 360 })));
  const changed = f && (pages.length !== f.pages || pages.some((p, i) => p.page !== i + 1 || p.rotate !== 0));

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={!!f && pages.length > 0 && !!changed}
      runLabel={!f ? "Add a PDF" : pages.length === 0 ? "Keep at least one page" : changed ? `Save ${pages.length} pages` : "Make a change first"}
      onRun={() => run("pdf.organize", { input: pdfInput(f), pages: pages.map((p) => ({ doc: 0, page: p.page, rotate: p.rotate })) })}
      options={
        <>
          <Section title="All pages">
            <div className="flex gap-2">
              <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => rotateAll(-90)} disabled={!f}>Rotate left</Button>
              <Button size="sm" icon={<RotateCw size={14} />} onClick={() => rotateAll(90)} disabled={!f}>Rotate right</Button>
            </div>
            <Button size="sm" variant="ghost" icon={<Undo2 size={14} />} onClick={() => f && setPages(fresh(f.pages ?? 0))} disabled={!changed}>
              Undo all changes
            </Button>
          </Section>
          <Notice>Drag pages to re-order. Hover a page to rotate, copy or delete it. Your original PDF is not changed.</Notice>
          {f && <div className="text-sm text-muted">{pages.length} of {f.pages} pages kept</div>}
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="pdf" multiple={false} />
      ) : (
        <div className="space-y-5">
          <FileList api={files} sortable={false} />
          {f && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={pages.map((p) => p.key)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-4">
                  {pages.map((p, i) => (
                    <PageCard
                      key={p.key}
                      p={p}
                      index={i}
                      item={f}
                      onRotate={(d) => setPages((cur) => cur.map((x) => (x.key === p.key ? { ...x, rotate: (x.rotate + d + 360) % 360 } : x)))}
                      onDelete={() => setPages((cur) => cur.filter((x) => x.key !== p.key))}
                      onDuplicate={() => setPages((cur) => { const n = [...cur]; n.splice(i + 1, 0, { ...p, key: newId() }); return n; })}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}
    </ToolShell>
  );
}

function PageCard({ p, index, item, onRotate, onDelete, onDuplicate }: { p: P; index: number; item: FileItem; onRotate: (d: number) => void; onDelete: () => void; onDuplicate: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.key });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={isDragging ? "z-10 opacity-80" : ""}>
      <div className="group relative rounded-xl border border-line bg-card p-2 hover:border-line-strong">
        <div {...attributes} {...listeners} className="flex h-[170px] cursor-grab items-center justify-center active:cursor-grabbing" aria-label={`Page ${p.page}, drag to move`}>
          <div style={{ transform: `rotate(${p.rotate}deg)`, transition: "transform .2s" }}>
            <Thumb item={item} page={p.page} size={118} className="!h-[150px] border-0 bg-white shadow" />
          </div>
        </div>
        <div className="absolute inset-x-2 bottom-2 flex justify-center gap-0.5 rounded-lg bg-panel/95 p-0.5 opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <IconButton label="Rotate left" onClick={() => onRotate(-90)}><RotateCcw size={14} /></IconButton>
          <IconButton label="Rotate right" onClick={() => onRotate(90)}><RotateCw size={14} /></IconButton>
          <IconButton label="Duplicate page" onClick={onDuplicate}><Copy size={14} /></IconButton>
          <IconButton label="Delete page" onClick={onDelete} className="hover:!text-danger"><Trash2 size={14} /></IconButton>
        </div>
      </div>
      <div className="mt-1.5 text-center text-xs text-faint">
        {index + 1}
        {p.page !== index + 1 && <span className="text-faint/70"> (was {p.page})</span>}
      </div>
    </div>
  );
}
