import { FlipHorizontal, FlipVertical, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { CropBox, type CropRect } from "../../components/CropBox";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Button, Notice, Section, Segmented, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { fileUrl } from "../../lib/api";
import { toolById } from "../registry";

const RATIOS: { value: string; label: string; r: number | null }[] = [
  { value: "free", label: "Free", r: null },
  { value: "1", label: "1:1", r: 1 },
  { value: "4:3", label: "4:3", r: 4 / 3 },
  { value: "3:4", label: "3:4", r: 3 / 4 },
  { value: "16:9", label: "16:9", r: 16 / 9 },
];

/** Draw the photo rotated/flipped so the crop box matches what will be saved. */
function useTransformed(src: string | null, rotate: number, fh: boolean, fv: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return setUrl(null);
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const max = 1400;
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * s);
      const h = Math.round(img.naturalHeight * s);
      const swap = rotate % 180 !== 0;
      const c = document.createElement("canvas");
      c.width = swap ? h : w;
      c.height = swap ? w : h;
      const ctx = c.getContext("2d")!;
      ctx.translate(c.width / 2, c.height / 2);
      // Same order as the saved result: turn first, then mirror/flip.
      ctx.scale(fh ? -1 : 1, fv ? -1 : 1);
      ctx.rotate((rotate * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      if (alive) setUrl(c.toDataURL("image/jpeg", 0.85));
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src, rotate, fh, fv]);
  return url;
}

export default function Edit() {
  const tool = toolById("photo.edit")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const [rotate, setRotate] = useState(0);
  const [fh, setFh] = useState(false);
  const [fv, setFv] = useState(false);
  const [cropOn, setCropOn] = useState(true);
  const [ratio, setRatio] = useState("free");
  const [crop, setCrop] = useState<CropRect | null>(null);
  const first = files.ready[0];
  const preview = useTransformed(first ? fileUrl(first.path) : null, rotate, fh, fv);
  const r = RATIOS.find((x) => x.value === ratio)?.r ?? null;
  const fullCrop = !crop || (crop.x < 0.001 && crop.y < 0.001 && crop.w > 0.999 && crop.h > 0.999);
  const changed = rotate !== 0 || fh || fv || (cropOn && !fullCrop);

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && changed}
      runLabel={changed ? (files.ready.length > 1 ? `Apply to ${files.ready.length} photos` : "Save photo") : "Rotate, flip or crop first"}
      onRun={() => run("photo.edit", { inputs: files.ready.map((f) => f.path), options: { rotate, flipHorizontal: fh, flipVertical: fv, crop: cropOn && !fullCrop ? crop : null, format: "same", quality: 92 } })}
      options={
        <>
          <Section title="Turn">
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" icon={<RotateCcw size={15} />} onClick={() => setRotate((rotate + 270) % 360)}>Left</Button>
              <Button size="sm" icon={<RotateCw size={15} />} onClick={() => setRotate((rotate + 90) % 360)}>Right</Button>
              <Button size="sm" icon={<FlipHorizontal size={15} />} onClick={() => setFh(!fh)} className={fh ? "!border-accent" : ""}>Mirror</Button>
              <Button size="sm" icon={<FlipVertical size={15} />} onClick={() => setFv(!fv)} className={fv ? "!border-accent" : ""}>Flip</Button>
            </div>
          </Section>
          <Section title="Crop">
            <Toggle checked={cropOn} onChange={setCropOn} label="Crop" />
            {cropOn && <Segmented size="sm" value={ratio} onChange={setRatio} options={RATIOS.map(({ value, label }) => ({ value, label }))} />}
          </Section>
          {files.ready.length > 1 && <Notice>The same turn and crop area are applied to every photo.</Notice>}
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="image" multiple />
      ) : (
        <div className="space-y-5">
          {preview && (
            <div className="rounded-2xl border border-line bg-panel p-4">
              {cropOn ? <CropBox src={preview} aspect={r} value={crop} onChange={setCrop} /> : <div className="flex justify-center"><img src={preview} alt="" className="max-h-[440px] rounded-lg" /></div>}
            </div>
          )}
          <FileListToolbar api={files} sortByName={false} />
          <FileList api={files} sortable={false} />
        </div>
      )}
    </ToolShell>
  );
}
