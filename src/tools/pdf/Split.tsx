import { useState } from "react";
import { DropZone, FileList, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, NumberInput, Section, Segmented, TextInput } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { parsePages } from "../../lib/format";
import { toolById } from "../registry";

type Mode = "ranges" | "everyN" | "eachPage" | "extract";

export default function Split() {
  const tool = toolById("pdf.split")!;
  const files = useFiles(["pdf"], false);
  const { job, run, cancel, reset } = useJob();
  const [mode, setMode] = useState<Mode>("ranges");
  const [spec, setSpec] = useState("");
  const [n, setN] = useState(1);
  const f = files.ready[0];
  const count = f?.pages ?? 0;

  const groups = (() => {
    if (!f) return 0;
    if (mode === "eachPage") return count;
    if (mode === "everyN") return Math.ceil(count / Math.max(1, n));
    if (mode === "extract") return parsePages(spec, count) ? 1 : 0;
    const parts = spec.split(/[,;]/).filter((p) => p.trim());
    return parts.length && parts.every((p) => parsePages(p, count)) ? parts.length : 0;
  })();
  const valid = !!f && groups > 0 && (mode === "eachPage" || mode === "everyN" || spec.trim() !== "");

  const modeParam =
    mode === "ranges" ? { kind: "ranges", spec } : mode === "extract" ? { kind: "extract", spec } : mode === "everyN" ? { kind: "everyN", n } : { kind: "eachPage" };

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={valid}
      runLabel={valid ? (groups === 1 ? "Make 1 file" : `Make ${groups} files`) : "Choose how to split"}
      onRun={() => run("pdf.split", { input: pdfInput(f), mode: modeParam })}
      options={
        <Section title="How to split">
          <Segmented
            value={mode}
            onChange={setMode}
            size="sm"
            options={[
              { value: "ranges", label: "Ranges" },
              { value: "extract", label: "Pick pages" },
              { value: "everyN", label: "Every N" },
              { value: "eachPage", label: "Each page" },
            ]}
          />
          {mode === "ranges" && (
            <Field label="Page ranges" hint="Each range becomes its own file. Example: 1-3, 4-10, 11-end">
              <TextInput placeholder="1-3, 4-10, 11-end" value={spec} onChange={(e) => setSpec(e.target.value)} />
            </Field>
          )}
          {mode === "extract" && (
            <Field label="Pages to keep" hint="These pages go into one new file. Example: 1, 3, 5-7">
              <TextInput placeholder="1, 3, 5-7" value={spec} onChange={(e) => setSpec(e.target.value)} />
            </Field>
          )}
          {mode === "everyN" && (
            <Field label="Pages per file">
              <NumberInput value={n} onChange={(v) => setN(Math.max(1, Math.round(v ?? 1)))} min={1} suffix="pages" />
            </Field>
          )}
          {mode === "eachPage" && <Notice>Every page becomes its own PDF ({count} files).</Notice>}
          {f && groups === 0 && spec.trim() && <Notice kind="warn">Those page numbers don’t fit this PDF ({count} pages).</Notice>}
        </Section>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="pdf" multiple={false} /> : <FileList api={files} sortable={false} />}
    </ToolShell>
  );
}
