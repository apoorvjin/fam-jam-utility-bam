import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Notice } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { pdfInput } from "../../lib/files";
import { toolById } from "../registry";

export default function Unlock() {
  const tool = toolById("pdf.unlock")!;
  const files = useFiles(["pdf"], true);
  const { job, run, cancel, reset } = useJob();
  const unlocked = files.files.filter((f) => f.encrypted && f.password);
  const notLocked = files.files.filter((f) => !f.encrypted && !f.error);
  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={unlocked.length > 0}
      runLabel={unlocked.length ? `Remove password from ${unlocked.length} PDF${unlocked.length === 1 ? "" : "s"}` : "Type the password for each PDF"}
      onRun={() => run("pdf.unlock", { inputs: unlocked.map(pdfInput) })}
      options={
        <>
          <Notice>Add your locked PDFs, type each password in the list, and save copies that open without a password.</Notice>
          {notLocked.length > 0 && <Notice kind="warn">{notLocked.map((f) => f.name).join(", ")} {notLocked.length === 1 ? "has" : "have"} no password.</Notice>}
          <p className="text-xs text-faint">Only use this on files you own or are allowed to open.</p>
        </>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="pdf" multiple title="Drop password-protected PDFs here" /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
