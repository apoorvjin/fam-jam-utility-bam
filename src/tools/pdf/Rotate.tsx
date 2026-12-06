import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Section, Segmented, TextInput } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { toolById } from "../registry";

export default function Rotate() {
  const tool = toolById("pdf.rotate")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [degrees, setDegrees] = useState(90);
  const [pages, setPages] = useState("");
  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel="Rotate"
      onRun={() => run("pdf.rotate", { inputs: files.ready.map(pdfInput), degrees, pages })}
      hint="Want to rotate single pages visually? Use Organize pages."
      options={
        <Section title="Rotation">
          <Segmented value={degrees} onChange={setDegrees} options={[{ value: 90, label: "↻ Right" }, { value: 180, label: "Upside down" }, { value: 270, label: "↺ Left" }]} />
          <Field label="Which pages" hint="Leave empty for all pages, or e.g. 2, 4-6">
            <TextInput placeholder="All pages" value={pages} onChange={(e) => setPages(e.target.value)} />
          </Field>
        </Section>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="pdf" multiple /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
