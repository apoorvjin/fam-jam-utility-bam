import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { ColorInput, Field, Notice, Section, Segmented, Slider } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { toolById } from "../registry";

export default function Convert() {
  const tool = toolById("photo.convert")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const [format, setFormat] = useState<"jpeg" | "png" | "webp">("jpeg");
  const [quality, setQuality] = useState(90);
  const [background, setBackground] = useState("#ffffff");
  const heic = files.files.filter((f) => /\.hei[cf]$/i.test(f.original)).length;
  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel={`Convert to ${format === "jpeg" ? "JPG" : format.toUpperCase()}`}
      onRun={() => run("photo.convert", { inputs: files.ready.map((f) => f.path), options: { format, quality, background } })}
      options={
        <>
          <Section title="Convert to">
            <Segmented value={format} onChange={setFormat} options={[{ value: "jpeg", label: "JPG" }, { value: "png", label: "PNG" }, { value: "webp", label: "WebP" }]} />
            <div className="text-xs text-faint">
              {format === "jpeg" && "Works everywhere. Best for photos."}
              {format === "png" && "Perfect quality and transparency. Bigger files."}
              {format === "webp" && "Modern web format (saved without any quality loss)."}
            </div>
          </Section>
          {format === "jpeg" && (
            <Section title="JPG settings">
              <Field label={`Quality: ${quality}%`}><Slider value={quality} onChange={setQuality} min={50} max={100} /></Field>
              <Field label="Background for transparent areas"><ColorInput value={background} onChange={setBackground} /></Field>
            </Section>
          )}
          {heic > 0 && <Notice kind="ok">{heic} iPhone HEIC photo{heic === 1 ? "" : "s"} will be converted.</Notice>}
        </>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="image" multiple title="Drop photos here (HEIC, PNG, WebP, JPG…)" /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
