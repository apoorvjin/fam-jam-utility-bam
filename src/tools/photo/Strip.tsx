import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Notice, Section } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { toolById } from "../registry";

export default function Strip() {
  const tool = toolById("photo.strip")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const withLocation = files.ready.filter((f) => f.hasLocation).length;
  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0}
      runLabel={files.ready.length > 1 ? `Clean ${files.ready.length} photos` : "Clean photo"}
      onRun={() => run("photo.strip", { inputs: files.ready.map((f) => f.path) })}
      options={
        <>
          <Section title="What gets removed">
            <ul className="space-y-1.5 text-sm text-muted">
              <li>📍 GPS location (where the photo was taken)</li>
              <li>📱 Phone / camera model and settings</li>
              <li>🕒 Date and time details</li>
              <li>🏷️ Hidden text, comments and editing history</li>
            </ul>
          </Section>
          {files.ready.length > 0 && (
            <Notice kind={withLocation ? "warn" : "ok"}>
              {withLocation ? `${withLocation} of ${files.ready.length} photo${files.ready.length === 1 ? " contains" : "s contain"} a GPS location.` : "None of these photos contain a GPS location."}
            </Notice>
          )}
          <Notice>JPG and PNG photos are cleaned without losing any quality. Clean copies are saved next to the originals.</Notice>
        </>
      }
    >
      {files.files.length === 0 ? <DropZone api={files} kind="image" multiple title="Drop photos you want to share safely" /> : <div className="space-y-3"><FileListToolbar api={files} sortByName={false} /><FileList api={files} sortable={false} /></div>}
    </ToolShell>
  );
}
