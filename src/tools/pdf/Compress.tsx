import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, NumberInput, Section, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { bytes } from "../../lib/format";
import { toolById } from "../registry";
import clsx from "clsx";

type Level = "light" | "balanced" | "strong";
const LEVELS: { value: Level; title: string; text: string }[] = [
  { value: "light", title: "Light", text: "Tidy up only. Looks exactly the same." },
  { value: "balanced", title: "Email & uploads", text: "Pictures at 150 dpi. Recommended." },
  { value: "strong", title: "Smallest", text: "Pictures at 96 dpi. Fine on screens." },
];

export default function Compress() {
  const tool = toolById("pdf.compress")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [level, setLevel] = useState<Level>("balanced");
  const [grayscale, setGrayscale] = useState(false);
  const [useTarget, setUseTarget] = useState(false);
  const [targetKb, setTargetKb] = useState<number | null>(1024);
  const total = files.ready.reduce((n, f) => n + f.size, 0);
  const details: any[] = job?.status === "done" && Array.isArray(job.outcome.details) ? job.outcome.details : [];

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && (!useTarget || (targetKb ?? 0) > 0)}
      runLabel={files.ready.length > 1 ? `Compress ${files.ready.length} PDFs` : "Compress PDF"}
      onRun={() =>
        run("pdf.compress", {
          inputs: files.ready.map(pdfInput),
          options: { level, grayscale, targetKb: useTarget ? targetKb : null },
        })
      }
      resultExtra={
        details.some((d) => d && !d.reachedTarget) ? (
          <Notice kind="warn">Some files could not get under {targetKb} KB — we made them as small as possible.</Notice>
        ) : details.some((d) => d?.keptOriginal) ? (
          <Notice>Some files were already as small as they can be, so we kept a copy as-is.</Notice>
        ) : null
      }
      options={
        <>
          <Section title="How small?">
            <div className="space-y-2" role="radiogroup">
              {LEVELS.map((l) => (
                <button
                  key={l.value}
                  role="radio"
                  aria-checked={level === l.value}
                  disabled={useTarget}
                  onClick={() => setLevel(l.value)}
                  className={clsx(
                    "w-full rounded-xl border px-3.5 py-3 text-left transition-colors disabled:opacity-40",
                    level === l.value && !useTarget ? "border-accent bg-accent-soft" : "border-line hover:bg-card",
                  )}
                >
                  <div className="text-sm font-semibold">{l.title}</div>
                  <div className="text-xs text-muted">{l.text}</div>
                </button>
              ))}
            </div>
          </Section>
          <Section title="Options">
            <Toggle checked={useTarget} onChange={setUseTarget} label="Aim for a file size" hint="For forms that say “max 1 MB”." />
            {useTarget && (
              <Field label="Maximum size">
                <NumberInput value={targetKb} onChange={setTargetKb} min={20} suffix="KB" allowEmpty />
              </Field>
            )}
            <Toggle checked={grayscale} onChange={setGrayscale} label="Black & white pictures" hint="Saves more space for scanned documents." />
          </Section>
          {files.ready.length > 0 && <Notice>Total now: {bytes(total)}. Your originals are never changed.</Notice>}
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="pdf" multiple />
      ) : (
        <div className="space-y-3">
          <FileListToolbar api={files} sortByName={false} />
          <FileList api={files} sortable={false} />
        </div>
      )}
    </ToolShell>
  );
}
