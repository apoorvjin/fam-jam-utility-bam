import { useEffect, useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Button, Field, Notice, NumberInput, Section, Segmented, TextInput, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { call, pickFolder } from "../../lib/api";
import { dirName, fileName } from "../../lib/format";
import { currentOutDir } from "../../lib/store";
import { toolById } from "../registry";

type Plan = { from: string; to: string };

export default function Rename() {
  const tool = toolById("photo.rename")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const [pattern, setPattern] = useState("Photo_{n}");
  const [start, setStart] = useState<number | null>(1);
  const [digits, setDigits] = useState(3);
  const [byDate, setByDate] = useState(true);
  const [inPlace, setInPlace] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState("");
  const outDir = inPlace ? null : folder ?? (files.ready[0] ? `${dirName(files.ready[0].original)}/Renamed` : currentOutDir());
  const options = { pattern, start: start ?? 1, digits, sortByDate: byDate, inPlace };

  useEffect(() => {
    if (!files.ready.length) return setPlans([]);
    const t = setTimeout(() => {
      call<Plan[]>("preview_rename", { inputs: files.ready.map((f) => f.original), options, outDir })
        .then((p) => { setPlans(p); setError(""); })
        .catch((e) => { setPlans([]); setError(String(e)); });
    }, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files.ready.length, pattern, start, digits, byDate, inPlace, outDir]);

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && !error && plans.length > 0}
      runLabel={inPlace ? `Rename ${files.ready.length} files` : `Copy & rename ${files.ready.length} files`}
      onRun={() => run("photo.rename", { inputs: files.ready.map((f) => f.original), options, outDir })}
      options={
        <>
          <Section title="New names">
            <Field label="Pattern" hint={<>Use <b>{"{n}"}</b> for the number, <b>{"{date}"}</b> for the date taken, <b>{"{name}"}</b> for the old name.</>}>
              <TextInput value={pattern} onChange={(e) => setPattern(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {["Photo_{n}", "Goa_2026_{n}", "{date}_{n}", "{name}_edited"].map((p) => (
                <button key={p} onClick={() => setPattern(p)} className="rounded-lg border border-line px-2 py-1 text-xs text-muted hover:text-text">{p}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Start at"><NumberInput value={start} onChange={setStart} min={0} /></Field>
              <Field label="Digits">
                <Segmented size="sm" value={digits} onChange={setDigits} options={[{ value: 1, label: "1" }, { value: 2, label: "01" }, { value: 3, label: "001" }]} />
              </Field>
            </div>
            <Toggle checked={byDate} onChange={setByDate} label="Number in the order they were taken" />
          </Section>
          <Section title="Where">
            <Toggle checked={inPlace} onChange={setInPlace} label="Rename the original files" hint="Off = keep originals and put renamed copies in a folder (safer)." />
            {!inPlace && (
              <div className="space-y-2">
                <div className="truncate rounded-lg bg-bg px-3 py-2 text-xs text-muted" title={outDir ?? ""}>{outDir ?? "Choose a folder"}</div>
                <Button size="sm" onClick={async () => setFolder(await pickFolder())}>Choose folder…</Button>
              </div>
            )}
          </Section>
          {error && <Notice kind="error">{error}</Notice>}
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="image" multiple />
      ) : (
        <div className="space-y-4">
          <FileListToolbar api={files} sortByName={false} />
          {plans.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-panel text-left text-xs text-faint">
                  <tr><th className="px-4 py-2 font-medium">Now</th><th className="px-4 py-2 font-medium">Becomes</th></tr>
                </thead>
                <tbody>
                  {plans.slice(0, 200).map((p) => (
                    <tr key={p.from} className="border-t border-line">
                      <td className="truncate px-4 py-2 text-muted">{fileName(p.from)}</td>
                      <td className="truncate px-4 py-2 font-medium">{fileName(p.to)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <FileList api={files} sortable={false} />
        </div>
      )}
    </ToolShell>
  );
}
