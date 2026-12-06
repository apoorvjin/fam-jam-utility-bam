import { useState } from "react";
import { CropBox, type CropRect } from "../../components/CropBox";
import { DropZone, FileList, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, NumberInput, Section, Select, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { fileUrl } from "../../lib/api";
import { toolById } from "../registry";

const SIZES = [
  { value: "35x45", label: "Passport 35 × 45 mm (India, UK, EU…)", w: 35, h: 45 },
  { value: "51x51", label: "US passport / visa 2 × 2 in", w: 50.8, h: 50.8 },
  { value: "40x50", label: "Photo 40 × 50 mm", w: 40, h: 50 },
  { value: "25x35", label: "Small / stamp 25 × 35 mm", w: 25, h: 35 },
  { value: "custom", label: "Custom size…", w: 35, h: 45 },
];

type Paper = "photo4x6" | "photo5x7" | "a4" | "letter";
const PAPERS: { value: Paper; label: string; mm: [number, number] }[] = [
  { value: "photo4x6", label: "4 × 6 in photo paper (10 × 15 cm)", mm: [101.6, 152.4] },
  { value: "photo5x7", label: "5 × 7 in photo paper", mm: [127, 177.8] },
  { value: "a4", label: "A4 paper", mm: [210, 297] },
  { value: "letter", label: "US Letter paper", mm: [215.9, 279.4] },
];

function layout(pw: number, ph: number, paper: [number, number], gap: number) {
  const fit = (aw: number, ah: number) => [Math.max(0, Math.floor((aw - 8 + gap) / (pw + gap))), Math.max(0, Math.floor((ah - 8 + gap) / (ph + gap)))];
  const [c1, r1] = fit(paper[0], paper[1]);
  const [c2, r2] = fit(paper[1], paper[0]);
  return c2 * r2 > c1 * r1 ? { cols: c2, rows: r2, landscape: true } : { cols: c1, rows: r1, landscape: false };
}

export default function PrintSheet() {
  const tool = toolById("photo.printSheet")!;
  const files = useFiles(["image"], false);
  const { job, run, cancel, reset } = useJob();
  const [size, setSize] = useState("35x45");
  const [cw, setCw] = useState<number | null>(35);
  const [ch, setCh] = useState<number | null>(45);
  const [paper, setPaper] = useState<Paper>("photo4x6");
  const [gap, setGap] = useState<number | null>(3);
  const [cutLines, setCutLines] = useState(true);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const preset = SIZES.find((s) => s.value === size)!;
  const pw = size === "custom" ? cw ?? 35 : preset.w;
  const ph = size === "custom" ? ch ?? 45 : preset.h;
  const paperInfo = PAPERS.find((p) => p.value === paper)!;
  const l = layout(pw, ph, paperInfo.mm, gap ?? 3);
  const f = files.ready[0];
  const sheetW = l.landscape ? paperInfo.mm[1] : paperInfo.mm[0];
  const sheetH = l.landscape ? paperInfo.mm[0] : paperInfo.mm[1];
  const scale = 260 / Math.max(sheetW, sheetH);

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={!!f && l.cols * l.rows > 0}
      runLabel={l.cols * l.rows > 0 ? `Make sheet with ${l.cols * l.rows} photos` : "Photo is bigger than the paper"}
      onRun={() => run("photo.printSheet", { input: f.path, options: { photoWidthMm: pw, photoHeightMm: ph, paper, gapMm: gap ?? 3, copies: 0, cutLines, crop } })}
      hint="Print at 100% / “actual size” (not “fit to page”) so the photos come out the right size."
      options={
        <>
          <Section title="Photo size">
            <Select value={size} onChange={setSize} options={SIZES.map(({ value, label }) => ({ value, label }))} />
            {size === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Width"><NumberInput value={cw} onChange={setCw} min={10} suffix="mm" /></Field>
                <Field label="Height"><NumberInput value={ch} onChange={setCh} min={10} suffix="mm" /></Field>
              </div>
            )}
          </Section>
          <Section title="Paper">
            <Select value={paper} onChange={setPaper} options={PAPERS.map(({ value, label }) => ({ value, label }))} />
            <Field label="Space between photos"><NumberInput value={gap} onChange={setGap} min={0} max={20} suffix="mm" /></Field>
            <Toggle checked={cutLines} onChange={setCutLines} label="Thin cutting lines" />
          </Section>
          <Section title="Sheet preview">
            <div className="flex justify-center rounded-xl border border-line bg-bg p-4">
              <div className="relative bg-white shadow" style={{ width: sheetW * scale, height: sheetH * scale }}>
                {Array.from({ length: l.rows }).map((_, r) =>
                  Array.from({ length: l.cols }).map((_, c) => {
                    const gx = (sheetW - (l.cols * pw + (l.cols - 1) * (gap ?? 3))) / 2;
                    const gy = (sheetH - (l.rows * ph + (l.rows - 1) * (gap ?? 3))) / 2;
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="absolute bg-tag-photo/40 outline outline-1 outline-black/20"
                        style={{ left: (gx + c * (pw + (gap ?? 3))) * scale, top: (gy + r * (ph + (gap ?? 3))) * scale, width: pw * scale, height: ph * scale }}
                      />
                    );
                  }),
                )}
              </div>
            </div>
            <div className="text-center text-xs text-faint">{l.cols * l.rows} photos ({l.cols} × {l.rows})</div>
          </Section>
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="image" multiple={false} title="Drop a passport-style photo here" />
      ) : (
        <div className="space-y-5">
          {f && (
            <div className="rounded-2xl border border-line bg-panel p-4">
              <CropBox src={fileUrl(f.path)} aspect={pw / ph} value={crop} onChange={setCrop} guides="passport" />
              <div className="mt-3 text-center text-xs text-faint">Drag the box so the face fits the oval, with a little space above the head.</div>
            </div>
          )}
          <FileList api={files} sortable={false} />
          <Notice>Use a photo taken against a plain light wall, face straight to the camera. Check the exact rules for your country’s documents.</Notice>
        </div>
      )}
    </ToolShell>
  );
}
