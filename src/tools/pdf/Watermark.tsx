import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { ColorInput, Field, PositionPicker, Section, Segmented, Slider, TextInput, type Position } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { toolById } from "../registry";
import { PagePreview, anchorStyle, ptToPx } from "./PagePreview";

export default function Watermark() {
  const tool = toolById("pdf.watermark")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [text, setText] = useState("CONFIDENTIAL");
  const [size, setSize] = useState(60);
  const [opacity, setOpacity] = useState(25);
  const [angle, setAngle] = useState(45);
  const [color, setColor] = useState("#d64545");
  const [position, setPosition] = useState<Position>("center");
  const [pages, setPages] = useState("");
  const first = files.ready[0];

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && text.trim().length > 0}
      runLabel="Add watermark"
      onRun={() => run("pdf.watermark", { inputs: files.ready.map(pdfInput), options: { text, fontSize: size, opacity: opacity / 100, angle, color, position, pages } })}
      options={
        <>
          <Section title="Text">
            <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. COPY, DRAFT, For passport office only" />
            <div className="flex flex-wrap gap-1.5">
              {["CONFIDENTIAL", "COPY", "DRAFT", "SAMPLE", "PAID"].map((t) => (
                <button key={t} onClick={() => setText(t)} className="rounded-lg border border-line px-2 py-1 text-xs text-muted hover:text-text">{t}</button>
              ))}
            </div>
            <div className="text-xs text-faint">English letters, numbers and common symbols are supported.</div>
          </Section>
          <Section title="Look">
            <Field label={`Size: ${size} pt`}><Slider value={size} onChange={setSize} min={12} max={150} /></Field>
            <Field label={`See-through: ${100 - opacity}%`}><Slider value={opacity} onChange={setOpacity} min={5} max={100} /></Field>
            <Field label="Angle">
              <Segmented value={angle} onChange={setAngle} options={[{ value: 0, label: "Flat" }, { value: 45, label: "Diagonal" }, { value: 90, label: "Upright" }]} />
            </Field>
            <Field label="Colour"><ColorInput value={color} onChange={setColor} /></Field>
            <Field label="Position"><PositionPicker value={position} onChange={setPosition} /></Field>
          </Section>
          <Section title="Pages">
            <TextInput placeholder="All pages" value={pages} onChange={(e) => setPages(e.target.value)} />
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
              <div style={{ ...anchorStyle(position, 16), color, opacity: opacity / 100, fontSize: ptToPx(size), fontFamily: "Helvetica, Arial, sans-serif", whiteSpace: "nowrap" }}>
                <div style={{ transform: `rotate(${-angle}deg)` }}>{text}</div>
              </div>
            </PagePreview>
          )}
        </div>
      )}
    </ToolShell>
  );
}
