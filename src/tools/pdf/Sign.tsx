import { PenLine } from "lucide-react";
import { useState } from "react";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Button, Field, NumberInput, Notice, PositionPicker, Section, TextInput, Toggle, type Position } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { fileUrl, pickFiles } from "../../lib/api";
import { kindOf, makeItem, pdfInput, type FileItem } from "../../lib/files";
import { toolById } from "../registry";
import { PagePreview, anchorStyle, ptToPx } from "./PagePreview";

export default function Sign() {
  const tool = toolById("pdf.sign")!;
  const [sig, setSig] = useState<FileItem | null>(null);
  // A dropped picture becomes the signature; dropped PDFs go to the list.
  const files = useFiles(["pdf"], true, (paths) => {
    const img = paths.find((p) => kindOf(p) === "image");
    if (img) makeItem(img).then(setSig);
    return paths.filter((p) => kindOf(p) !== "image");
  });
  const { job, run, cancel, reset } = useJob();
  const [width, setWidth] = useState<number | null>(45);
  const [position, setPosition] = useState<Position>("bottomRight");
  const [pages, setPages] = useState("");
  const [removeWhite, setRemoveWhite] = useState(true);
  const first = files.ready[0];
  const mm = (v: number) => ptToPx((v * 72) / 25.4);

  const chooseSignature = async () => {
    const [p] = await pickFiles("image", false);
    if (p) setSig(await makeItem(p));
  };

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && !!sig && !sig.error}
      runLabel={sig ? "Place signature" : "Choose a signature picture"}
      onRun={() => run("pdf.sign", { inputs: files.ready.map(pdfInput), options: { image: sig!.path, widthMm: width ?? 45, position, pages, marginMm: 12, removeWhite } })}
      options={
        <>
          <Section title="Signature picture">
            {sig ? (
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-2">
                <img src={fileUrl(sig.path)} alt="Signature" className="h-14 flex-1 object-contain" />
                <Button size="sm" onClick={chooseSignature}>Change</Button>
              </div>
            ) : (
              <Button className="w-full" icon={<PenLine size={16} />} onClick={chooseSignature}>Choose signature picture</Button>
            )}
            <div className="text-xs text-faint">Tip: sign on white paper, take a photo, and pick it here (or drop it on the window). The paper turns see-through.</div>
            <Toggle checked={removeWhite} onChange={setRemoveWhite} label="Make the paper see-through" />
          </Section>
          <Section title="Placement">
            <Field label="Width on page"><NumberInput value={width} onChange={setWidth} min={10} max={200} suffix="mm" /></Field>
            <Field label="Position"><PositionPicker value={position} onChange={setPosition} /></Field>
            <Field label="Pages" hint="Empty = last page only. Or e.g. 1, 3-4, or 1-end for every page.">
              <TextInput placeholder="Last page" value={pages} onChange={(e) => setPages(e.target.value)} />
            </Field>
          </Section>
          <Notice>This adds a picture of your signature. It is not a certified digital signature.</Notice>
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
              {sig && <img src={fileUrl(sig.path)} alt="" style={{ ...anchorStyle(position, mm(12)), width: mm(width ?? 45), mixBlendMode: removeWhite ? "multiply" : "normal" }} />}
            </PagePreview>
          )}
        </div>
      )}
    </ToolShell>
  );
}
