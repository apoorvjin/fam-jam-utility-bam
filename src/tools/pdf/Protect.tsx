import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, IconButton, Notice, Section, TextInput, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { toolById } from "../registry";

export default function Protect() {
  const tool = toolById("pdf.protect")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [print, setPrint] = useState(true);
  const [copy, setCopy] = useState(true);
  const mismatch = pw2.length > 0 && pw !== pw2;
  const ok = pw.length >= 4 && pw === pw2;

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && ok}
      runLabel={ok ? "Lock with password" : "Type a password twice"}
      onRun={() => run("pdf.protect", { inputs: files.ready.map(pdfInput), options: { password: pw, allowPrinting: print, allowCopying: copy } })}
      options={
        <>
          <Section title="Password">
            <Field label="Password" hint="At least 4 characters. Strong AES-256 encryption.">
              <div className="relative">
                <TextInput type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
                <IconButton label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1" onClick={() => setShow(!show)}>
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </IconButton>
              </div>
            </Field>
            <Field label="Type it again">
              <TextInput type={show ? "text" : "password"} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
            </Field>
            {mismatch && <div className="text-xs text-danger">The passwords don’t match.</div>}
          </Section>
          <Section title="What others can do after opening">
            <Toggle checked={print} onChange={setPrint} label="Print" />
            <Toggle checked={copy} onChange={setCopy} label="Copy text" />
          </Section>
          <Notice kind="warn">Write the password down somewhere safe — nobody (not even this app) can open the file without it.</Notice>
        </>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="pdf" multiple /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
