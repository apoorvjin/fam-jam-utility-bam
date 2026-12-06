import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, NumberInput, PositionPicker, Section, Select, Toggle, type Position } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { toolById } from "../registry";
import { PagePreview, anchorStyle, ptToPx } from "./PagePreview";

const FORMATS = [
  { value: "{n}", label: "1, 2, 3" },
  { value: "Page {n}", label: "Page 1" },
  { value: "Page {n} of {total}", label: "Page 1 of 10" },
  { value: "{n} / {total}", label: "1 / 10" },
  { value: "- {n} -", label: "- 1 -" },
];

export default function PageNumbers() {
  const tool = toolById("pdf.pageNumbers")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [format, setFormat] = useState("Page {n} of {total}");
  const [position, setPosition] = useState<Position>("bottomCenter");
  const [size, setSize] = useState<number | null>(11);
  const [start, setStart] = useState<number | null>(1);
  const [skipFirst, setSkipFirst] = useState(false);
  const first = files.ready[0];
  const sample = format.replace("{n}", String(skipFirst ? "" : start ?? 1)).replace("{total}", String(first?.pages ?? 10));

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel="Add page numbers"
      onRun={() => run("pdf.pageNumbers", { inputs: files.ready.map(pdfInput), options: { format, position, fontSize: size ?? 11, startAt: start ?? 1, skipFirst, marginMm: 10 } })}
      options={
        <>
          <Section title="Style">
            <Field label="Format"><Select value={format} onChange={setFormat} options={FORMATS} /></Field>
            <Field label="Text size"><NumberInput value={size} onChange={setSize} min={6} max={36} suffix="pt" /></Field>
            <Field label="Position">
              <PositionPicker value={position} onChange={setPosition} allowed={["topLeft", "topCenter", "topRight", "bottomLeft", "bottomCenter", "bottomRight"]} />
            </Field>
          </Section>
          <Section title="Numbering">
            <Field label="First number"><NumberInput value={start} onChange={setStart} min={0} /></Field>
            <Toggle checked={skipFirst} onChange={setSkipFirst} label="Skip the cover page" hint="Page 1 gets no number; numbering starts on page 2." />
          </Section>
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="pdf" multiple />
      ) : (
        <div className="grid grid-cols-[1fr_auto] gap-6">
          <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>
          {first && (
            <PagePreview item={first}>
              {!skipFirst && (
                <div style={{ ...anchorStyle(position, ptToPx(28)), fontSize: ptToPx(size ?? 11), color: "#333", fontFamily: "Helvetica, Arial, sans-serif", whiteSpace: "nowrap" }}>{sample}</div>
              )}
            </PagePreview>
          )}
        </div>
      )}
    </ToolShell>
  );
}
