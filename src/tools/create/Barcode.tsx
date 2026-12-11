import { FileText, Image as ImageIcon, Printer, Shapes } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CreatorShell } from "../../components/CreatorShell";
import { Button, ColorInput, Field, Notice, Section, Segmented, TextInput, Toggle } from "../../components/ui";
import { BARCODE_TYPES, barcodeLayout, encodeBarcode, type BarcodeType } from "../../lib/codes/barcode";
import { CodeError, colorWarning, drawCanvas, toSvg } from "../../lib/codes/common";
import { codeSheetPdf, layoutPng, singleCodePdf } from "../../lib/codes/export";
import { fileName } from "../../lib/format";
import { safeName, saveMade } from "../../lib/saveFile";
import { toolById } from "../registry";

const tool = toolById("create.barcode")!;
const enc = new TextEncoder();

export default function Barcode() {
  const [type, setType] = useState<BarcodeType>("code128");
  const [value, setValue] = useState("");
  const [label, setLabel] = useState("");
  const [showText, setShowText] = useState(true);
  const [height, setHeight] = useState(50);
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [paper, setPaper] = useState<"a4" | "letter">("a4");
  const [sizeMm, setSizeMm] = useState(50);
  const [many, setMany] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spec = BARCODE_TYPES.find((t) => t.id === type)!;
  const colors = { fg, bg };

  const made = useMemo(() => {
    if (!value.trim()) return { ok: false as const, empty: true, message: "" };
    try {
      const b = encodeBarcode(type, value);
      return { ok: true as const, barcode: b, layout: barcodeLayout(b, { barHeight: height, showText, quiet: 10, label: label.trim() || undefined }) };
    } catch (e) {
      return { ok: false as const, empty: false, message: e instanceof CodeError ? e.message : String((e as Error).message ?? e) };
    }
  }, [type, value, label, showText, height]);

  useEffect(() => {
    if (made.ok && canvas.current) drawCanvas(canvas.current, made.layout, Math.max(2, Math.floor(420 / made.layout.width)), colors);
  }, [made, fg, bg]); // eslint-disable-line react-hooks/exhaustive-deps

  const warn = colorWarning(fg, bg);
  const text = made.ok ? made.barcode.text : "";
  const base = safeName(text, "barcode");
  const run = async (what: () => Promise<string | null>) => {
    setFailed(null);
    try {
      const p = await what();
      if (p) setSaved(p);
    } catch (e: any) {
      setFailed(String(e?.message ?? e));
    }
  };
  const lines = many.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const common = { toolId: tool.id };
  const L = () => (made as any).layout;

  return (
    <CreatorShell
      tool={tool}
      side={
        <>
          <Section title="Look">
            <Field label={`Bar height: ${height}`}><input type="range" min={20} max={120} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full" /></Field>
            <Toggle checked={showText} onChange={setShowText} label="Show the numbers under the bars" />
            <Field label="Code colour"><ColorInput value={fg} onChange={setFg} /></Field>
            <Field label="Background"><ColorInput value={bg} onChange={setBg} /></Field>
            {warn && <Notice kind="warn">{warn}</Notice>}
          </Section>
          <Section title="Print size">
            <Field label="Width"><div className="flex items-center gap-2"><TextInput type="number" min={25} max={190} value={sizeMm} onChange={(e) => setSizeMm(Math.max(25, Math.min(190, Number(e.target.value) || 50)))} /><span className="text-sm text-muted">mm</span></div></Field>
            <Segmented value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
          </Section>
        </>
      }
      footer={
        <>
          {failed && <Notice kind="error">{failed}</Notice>}
          {saved && <Notice kind="ok">Saved {fileName(saved)}</Notice>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="primary" disabled={!made.ok} icon={<ImageIcon size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.png`, filter: { name: "PNG picture", extensions: ["png"] }, title: `Barcode ${text} (PNG)`, bytes: () => layoutPng(L(), 1600, colors) }))}>PNG</Button>
            <Button disabled={!made.ok} icon={<Shapes size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.svg`, filter: { name: "SVG drawing", extensions: ["svg"] }, title: `Barcode ${text} (SVG)`, bytes: enc.encode(made.ok ? toSvg(made.layout, 4, colors) : "") }))}>SVG</Button>
          </div>
          <Button className="w-full" disabled={!made.ok} icon={<FileText size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.pdf`, filter: { name: "PDF", extensions: ["pdf"] }, title: `Barcode ${text} (PDF)`, bytes: () => singleCodePdf(L(), { paper, sizeMm: Math.max(sizeMm, 80), colors, title: spec.label }) }))}>PDF</Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {BARCODE_TYPES.map((t) => (
            <button key={t.id} onClick={() => setType(t.id)} className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${type === t.id ? "border-accent bg-accent/15" : "border-line hover:border-line-strong"}`}>
              <div className="text-sm font-semibold">{t.label}</div>
              <div className="text-xs text-muted">{t.blurb}</div>
            </button>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Field label="What it says" hint={spec.hint}>
              <TextInput value={value} onChange={(e) => setValue(e.target.value)} placeholder={spec.example} />
            </Field>
            <button className="text-xs text-accent hover:underline" onClick={() => setValue(spec.example)}>Use an example</button>
            <Field label="Words under the bars (optional)" hint="Replaces the numbers, for labels like “Rice – 5 kg”."><TextInput value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
          </div>
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-card p-4">
            {made.ok ? (
              <>
                <canvas ref={canvas} data-testid="barcode-preview" className="max-w-full" />
                <div className="text-xs text-faint">{made.barcode.text}{made.barcode.text !== value.replace(/[\s-]/g, "") && /^\d+$/.test(made.barcode.text) ? " (check digit added)" : ""}</div>
              </>
            ) : made.empty ? (
              <div className="text-center text-sm text-faint">Type what the barcode should say.</div>
            ) : (
              <Notice kind="warn">{made.message}</Notice>
            )}
          </div>
        </div>
        <Section title="Make many at once">
          <p className="text-sm text-muted">One value per line, all as {spec.label}. You get a print sheet to cut into labels.</p>
          <textarea value={many} onChange={(e) => setMany(e.target.value)} rows={4} placeholder={spec.example} className="w-full rounded-xl border border-line bg-bg px-3 py-2 font-mono text-sm outline-none focus:border-accent" />
          <Button disabled={!lines.length || lines.length > 500} icon={<Printer size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: "barcode-sheet.pdf", filter: { name: "PDF", extensions: ["pdf"] }, title: `${lines.length} barcodes on a print sheet`, bytes: async () => codeSheetPdf(lines.map((l) => ({ layout: barcodeLayout(encodeBarcode(type, l), { barHeight: height, showText, quiet: 10 }) })), { paper, sizeMm, colors, title: "Barcodes" }) }))}>
            Save sheet of {lines.length || "…"} labels
          </Button>
        </Section>
      </div>
    </CreatorShell>
  );
}
