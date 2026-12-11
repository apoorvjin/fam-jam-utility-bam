import { FileText, Image as ImageIcon, Printer, Shapes } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CreatorShell } from "../../components/CreatorShell";
import { Button, Field, Notice, Section, Segmented, Select, TextInput, Toggle, ColorInput } from "../../components/ui";
import { CodeError, colorWarning, drawCanvas, toSvg } from "../../lib/codes/common";
import { codeSheetPdf, layoutPng, singleCodePdf } from "../../lib/codes/export";
import { buildPayload, normalizeUrl, QR_KINDS, type QrKind } from "../../lib/codes/payloads";
import { ECC_CHOICES, qrLayout, qrMatrix, type Ecc } from "../../lib/codes/qr";
import { fileName } from "../../lib/format";
import { safeName, saveMade } from "../../lib/saveFile";
import { toolById } from "../registry";

const tool = toolById("create.qr")!;
const enc = new TextEncoder();

export default function Qr() {
  const [kind, setKind] = useState<QrKind>("url");
  const [all, setAll] = useState<Record<string, Record<string, string>>>({ wifi: { security: "WPA" } });
  const [ecc, setEcc] = useState<Ecc>("M");
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [transparent, setTransparent] = useState(false);
  const [showCaption, setShowCaption] = useState(true);
  const [customCaption, setCustomCaption] = useState("");
  const [paper, setPaper] = useState<"a4" | "letter">("a4");
  const [sizeMm, setSizeMm] = useState(40);
  const [many, setMany] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const spec = QR_KINDS.find((k) => k.id === kind)!;
  const fields = all[kind] ?? {};
  const setField = (key: string, v: string) => setAll((a) => ({ ...a, [kind]: { ...a[kind], [key]: v } }));
  const colors = { fg, bg: transparent ? null : bg };

  const made = useMemo(() => {
    try {
      const payload = buildPayload(kind, fields);
      const caption = showCaption ? (customCaption.trim() || spec.caption?.(fields) || "") : "";
      const m = qrMatrix(payload, ecc);
      return { ok: true as const, payload, matrix: m, layout: qrLayout(m, 4, caption ? { text: caption, size: 2.2 } : undefined), caption };
    } catch (e) {
      return { ok: false as const, message: e instanceof CodeError ? e.message : String((e as Error).message ?? e), empty: spec.fields.filter((f) => f.required).some((f) => !(fields[f.key] ?? "").trim()) };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, all, ecc, showCaption, customCaption]);

  useEffect(() => {
    if (made.ok && canvas.current) drawCanvas(canvas.current, made.layout, Math.max(2, Math.floor(300 / made.layout.width)), colors);
  }, [made, fg, bg, transparent]); // eslint-disable-line react-hooks/exhaustive-deps

  const warn = colorWarning(fg, colors.bg);
  const base = made.ok ? safeName(made.caption || spec.label, "qr-code") : "qr-code";
  const ok = made.ok;

  const run = async (what: () => Promise<string | null>) => {
    setFailed(null);
    try {
      const p = await what();
      if (p) setSaved(p);
    } catch (e: any) {
      setFailed(String(e?.message ?? e));
    }
  };
  const common = { toolId: tool.id };

  const manyLines = many.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const manyItems = () =>
    manyLines.map((line) => {
      const payload = kind === "url" ? normalizeUrl(line) : line;
      return { layout: qrLayout(qrMatrix(payload, ecc), 4), label: line };
    });

  return (
    <CreatorShell
      tool={tool}
      side={
        <>
          <Section title="Look">
            <Field label="Error correction" hint={ECC_CHOICES.find((c) => c.value === ecc)?.hint}>
              <Select value={ecc} onChange={setEcc} options={ECC_CHOICES.map((c) => ({ value: c.value, label: c.label }))} />
            </Field>
            <Field label="Code colour"><ColorInput value={fg} onChange={setFg} /></Field>
            <Field label="Background"><ColorInput value={bg} onChange={setBg} /></Field>
            <Toggle checked={transparent} onChange={setTransparent} label="Transparent background" hint="For PNG and SVG on a coloured page." />
            {warn && <Notice kind="warn">{warn}</Notice>}
            <Toggle checked={showCaption} onChange={setShowCaption} label="Words under the code" />
            {showCaption && <TextInput value={customCaption} onChange={(e) => setCustomCaption(e.target.value)} placeholder={spec.caption?.(fields) || "Scan me"} />}
          </Section>
          <Section title="Print size">
            <Field label="Code width"><div className="flex items-center gap-2"><TextInput type="number" min={15} max={180} value={sizeMm} onChange={(e) => setSizeMm(Math.max(15, Math.min(180, Number(e.target.value) || 40)))} /><span className="text-sm text-muted">mm</span></div></Field>
            <Segmented value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
          </Section>
        </>
      }
      footer={
        <>
          {failed && <Notice kind="error">{failed}</Notice>}
          {saved && <Notice kind="ok">Saved {fileName(saved)}</Notice>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="primary" disabled={!ok} icon={<ImageIcon size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.png`, filter: { name: "PNG picture", extensions: ["png"] }, title: `QR code “${made.ok ? made.caption || spec.label : ""}” (PNG)`, bytes: () => layoutPng((made as any).layout, 1200, colors) }))}>PNG</Button>
            <Button disabled={!ok} icon={<Shapes size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.svg`, filter: { name: "SVG drawing", extensions: ["svg"] }, title: `QR code “${made.ok ? made.caption || spec.label : ""}” (SVG)`, bytes: enc.encode(made.ok ? toSvg(made.layout, 10, colors) : "") }))}>SVG</Button>
          </div>
          <Button className="w-full" disabled={!ok} icon={<FileText size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `${base}.pdf`, filter: { name: "PDF", extensions: ["pdf"] }, title: `QR code “${made.ok ? made.caption || spec.label : ""}” (PDF)`, bytes: () => singleCodePdf((made as any).layout, { paper, sizeMm: Math.max(sizeMm, 60), colors, title: spec.label }) }))}>PDF, one per page</Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {QR_KINDS.map((k) => (
            <button key={k.id} onClick={() => setKind(k.id)} title={k.blurb} className={`h-9 rounded-xl border px-3.5 text-sm font-medium transition-colors ${kind === k.id ? "border-accent bg-accent/15 text-text" : "border-line text-muted hover:border-line-strong hover:text-text"}`}>
              {k.label}
            </button>
          ))}
        </div>
        <p className="-mt-3 text-sm text-faint">{spec.blurb}</p>

        <div className="grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {spec.fields.map((f) =>
              f.type === "checkbox" ? (
                <Toggle key={f.key} checked={fields[f.key] === "true"} onChange={(v) => setField(f.key, v ? "true" : "false")} label={f.label} />
              ) : (
                <Field key={f.key} label={f.label + (f.required ? "" : " (optional)")} hint={f.hint}>
                  {f.options ? (
                    <Select value={fields[f.key] ?? f.options[0].value} onChange={(v) => setField(f.key, v)} options={f.options} />
                  ) : f.multiline ? (
                    <textarea value={fields[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} placeholder={f.placeholder} rows={3} className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent" />
                  ) : (
                    <TextInput type={f.type === "password" ? "text" : "text"} value={fields[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} placeholder={f.placeholder} />
                  )}
                </Field>
              ),
            )}
          </div>
          <div>
            <div className="sticky top-4 flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-card p-4" style={{ backgroundImage: transparent ? "repeating-conic-gradient(#8883 0% 25%, transparent 0% 50%)" : undefined, backgroundSize: "16px 16px" }}>
              {made.ok ? (
                <>
                  <canvas ref={canvas} data-testid="qr-preview" className="max-w-full" style={{ imageRendering: "pixelated" }} />
                  <div className="text-xs text-faint">{made.matrix.size}×{made.matrix.size} squares · {enc.encode(made.payload).length} characters</div>
                </>
              ) : made.empty ? (
                <div className="text-center text-sm text-faint">Fill in the details and your code appears here.</div>
              ) : (
                <Notice kind="warn">{made.message}</Notice>
              )}
            </div>
          </div>
        </div>

        <Section title="Make many at once">
          <p className="text-sm text-muted">One {spec.id === "url" ? "web address" : "line of text"} per line. You get a print sheet with a label under each code, ready to cut.</p>
          <textarea value={many} onChange={(e) => setMany(e.target.value)} rows={4} placeholder={"example.org/room-1\nexample.org/room-2"} className="w-full rounded-xl border border-line bg-bg px-3 py-2 font-mono text-sm outline-none focus:border-accent" />
          <Button disabled={!manyLines.length || manyLines.length > 500} icon={<Printer size={16} />} onClick={() => run(() => saveMade({ ...common, defaultName: `qr-sheet.pdf`, filter: { name: "PDF", extensions: ["pdf"] }, title: `${manyLines.length} QR codes on a print sheet`, bytes: () => codeSheetPdf(manyItems(), { paper, sizeMm, colors, title: "QR codes" }) }))}>
            Save sheet of {manyLines.length || "…"} codes
          </Button>
        </Section>
      </div>
    </CreatorShell>
  );
}
