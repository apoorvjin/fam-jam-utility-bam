import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, NumberInput, Section, Segmented, TextInput, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { toolById } from "../registry";

export default function FromImages() {
  const tool = toolById("pdf.fromImages")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = useState<number | null>(10);
  const [smaller, setSmaller] = useState(true);
  const [name, setName] = useState("");

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel={files.ready.length ? `Make PDF from ${files.ready.length} photo${files.ready.length === 1 ? "" : "s"}` : "Add photos"}
      onRun={() =>
        run("pdf.fromImages", {
          inputs: files.ready.map((f) => f.path),
          name: name || null,
          options: { pageSize, orientation, marginMm: margin ?? 0, jpegQuality: smaller ? 82 : null },
        })
      }
      options={
        <>
          <Section title="Page">
            <Field label="Paper size">
              <Segmented value={pageSize} onChange={setPageSize} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "fit", label: "Same as photo" }]} />
            </Field>
            {pageSize !== "fit" && (
              <Field label="Orientation">
                <Segmented value={orientation} onChange={setOrientation} options={[{ value: "auto", label: "Automatic" }, { value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
              </Field>
            )}
            <Field label="Margin">
              <NumberInput value={margin} onChange={setMargin} min={0} max={50} suffix="mm" />
            </Field>
          </Section>
          <Section title="File">
            <Field label="File name">
              <TextInput placeholder="Uses the first photo’s name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Toggle checked={smaller} onChange={setSmaller} label="Keep the PDF small" hint="Re-saves photos at good quality. Turn off to keep originals untouched." />
          </Section>
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="image" multiple title="Drop photos or scans here" />
      ) : (
        <div className="space-y-3">
          <FileListToolbar api={files} />
          <FileList api={files} />
          <DropZone api={files} kind="image" multiple compact title="Drop more photos" />
        </div>
      )}
    </ToolShell>
  );
}
