import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, NumberInput, Section, Segmented, Slider, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { bytes } from "../../lib/format";
import { toolById } from "../registry";

export default function Compress() {
  const tool = toolById("photo.compress")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const [mode, setMode] = useState<"quality" | "size">("quality");
  const [quality, setQuality] = useState(75);
  const [targetKb, setTargetKb] = useState<number | null>(300);
  const [shrink, setShrink] = useState(true);
  const [maxSide, setMaxSide] = useState<number | null>(2560);
  const total = files.ready.reduce((n, f) => n + f.size, 0);
  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel={files.ready.length > 1 ? `Compress ${files.ready.length} photos` : "Compress"}
      onRun={() => run("photo.compress", { inputs: files.ready.map((f) => f.path), options: { quality, maxSide: shrink ? maxSide : null, targetKb: mode === "size" ? targetKb : null } })}
      options={
        <>
          <Section title="Aim for">
            <Segmented value={mode} onChange={setMode} options={[{ value: "quality", label: "Quality" }, { value: "size", label: "File size" }]} />
            {mode === "quality" ? (
              <Field label={`Quality: ${quality}%`} hint="75% is hard to tell apart from the original and much smaller.">
                <Slider value={quality} onChange={setQuality} min={30} max={95} />
              </Field>
            ) : (
              <Field label="Each photo at most"><NumberInput value={targetKb} onChange={setTargetKb} min={10} suffix="KB" allowEmpty /></Field>
            )}
          </Section>
          <Section title="Size">
            <Toggle checked={shrink} onChange={setShrink} label="Also make big photos smaller" hint="Phone photos are often 4000+ pixels — far more than screens need." />
            {shrink && <Field label="Longest side at most"><NumberInput value={maxSide} onChange={setMaxSide} min={200} suffix="px" allowEmpty /></Field>}
          </Section>
          {files.ready.length > 0 && <Notice>Selected: {bytes(total)}. Photos are saved as JPG (transparent PNGs stay PNG).</Notice>}
        </>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="image" multiple /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
