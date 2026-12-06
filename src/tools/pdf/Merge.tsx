import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, Section, TextInput, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { useState } from "react";
import { toolById } from "../registry";

export default function Merge() {
  const tool = toolById("pdf.merge")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [name, setName] = useState("");
  const [bookmarks, setBookmarks] = useState(true);
  const pages = files.ready.reduce((n, f) => n + (f.pages ?? 0), 0);

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length >= 2 && files.ready.length === files.files.length}
      runLabel={files.ready.length >= 2 ? `Merge ${files.ready.length} PDFs` : "Add at least 2 PDFs"}
      onRun={() => run("pdf.merge", { inputs: files.ready.map(pdfInput), name, bookmarks })}
      options={
        <>
          <Section title="New file">
            <Field label="File name" hint="Leave empty to use the first file’s name + “(merged)”.">
              <TextInput placeholder="e.g. Tax papers 2026" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Toggle checked={bookmarks} onChange={setBookmarks} label="Add bookmarks" hint="One bookmark per original file, so you can jump between them." />
          </Section>
          {files.files.length > 0 && (
            <Notice>
              {files.ready.length} files · {pages} pages in total. Drag rows to change the order. Type page numbers (like <b>1-3, 7</b>) to use only some pages.
            </Notice>
          )}
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="pdf" multiple />
      ) : (
        <div className="space-y-3">
          <FileListToolbar api={files} />
          <FileList api={files} showPageSpec />
          <DropZone api={files} kind="pdf" multiple compact title="Drop more PDFs" />
        </div>
      )}
    </ToolShell>
  );
}
