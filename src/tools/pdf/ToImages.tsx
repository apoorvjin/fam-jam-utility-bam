import { useState } from "react";
import { DropZone, FileList, useFiles } from "../../components/FileList";
import { Thumb } from "../../components/Thumb";
import { ToolShell } from "../../components/ToolShell";
import { Field, Notice, Section, Segmented, Slider, TextInput } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { call, writeFileBytes } from "../../lib/api";
import { dirName, parsePages, stem } from "../../lib/format";
import { canvasBytes, loadPdf, renderPage } from "../../lib/pdfjs";
import { currentOutDir, useStore } from "../../lib/store";
import { toolById } from "../registry";

export default function ToImages() {
  const tool = toolById("pdf.toImages")!;
  const files = useFiles(["pdf"], false);
  const { job, reset, setLocal, cancelFlag } = useJob();
  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  const [dpi, setDpi] = useState(150);
  const [quality, setQuality] = useState(90);
  const [spec, setSpec] = useState("");
  const f = files.ready[0];
  const pages = f ? parsePages(spec, f.pages ?? 0) : null;

  const runLocal = async () => {
    if (!f || !pages) return;
    cancelFlag.current = false;
    const outputs: string[] = [];
    let total = 0;
    try {
      const doc = await loadPdf(f.path, f.password);
      const dir = currentOutDir() ?? dirName(f.path);
      for (let i = 0; i < pages.length; i++) {
        if (cancelFlag.current) {
          setLocal({ status: "cancelled" });
          return;
        }
        setLocal({ status: "running", fraction: i / pages.length, message: `Page ${pages[i]} of ${f.pages}` });
        const canvas = await renderPage(doc, pages[i], dpi / 72);
        const bytesOut = await canvasBytes(canvas, format === "png" ? "image/png" : "image/jpeg", quality / 100);
        const target = await call<string>("unique_path", { dir, base: stem(f.name), tag: `page ${pages[i]}`, ext: format });
        await writeFileBytes(target, bytesOut);
        outputs.push(target);
        total += bytesOut.length;
        canvas.width = canvas.height = 0;
      }
      const outcome = {
        summary: `Saved ${outputs.length} page${outputs.length === 1 ? "" : "s"} of ${f.name} as ${format.toUpperCase()}`,
        outputs,
        before: f.size,
        after: total,
        details: null,
      };
      setLocal({ status: "done", outcome });
      const { prefs } = useStore.getState();
      await call("add_history", {
        entry: { id: `${Date.now()}-pdf.toImages`, tool: "pdf.toImages", title: outcome.summary, outputs, before: f.size, after: total, at: Date.now(), profile: prefs.activeProfile },
      });
      useStore.getState().refreshHistory();
    } catch (e: any) {
      setLocal({ status: "error", error: String(e?.message ?? e), needsPassword: false });
    }
  };

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={() => (cancelFlag.current = true)}
      onReset={reset}
      canRun={!!f && !!pages}
      runLabel={pages ? `Save ${pages.length} image${pages.length === 1 ? "" : "s"}` : "Check the page numbers"}
      onRun={runLocal}
      options={
        <>
          <Section title="Picture type">
            <Segmented value={format} onChange={setFormat} options={[{ value: "jpg", label: "JPG (smaller)" }, { value: "png", label: "PNG (sharpest)" }]} />
            {format === "jpg" && (
              <Field label={`Quality: ${quality}%`}>
                <Slider value={quality} onChange={setQuality} min={50} max={100} />
              </Field>
            )}
          </Section>
          <Section title="Sharpness">
            <Segmented
              value={dpi}
              onChange={setDpi}
              options={[
                { value: 72, label: "Screen", title: "72 dpi" },
                { value: 150, label: "Good", title: "150 dpi" },
                { value: 300, label: "Print", title: "300 dpi" },
              ]}
            />
            <div className="text-xs text-faint">{dpi} dpi — an A4 page becomes about {Math.round(8.27 * dpi)} × {Math.round(11.69 * dpi)} pixels.</div>
          </Section>
          <Section title="Pages">
            <TextInput placeholder="All pages (or e.g. 1-3, 5)" value={spec} onChange={(e) => setSpec(e.target.value)} />
            {f && !pages && <Notice kind="warn">This PDF has {f.pages} pages.</Notice>}
          </Section>
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="pdf" multiple={false} />
      ) : (
        <div className="space-y-5">
          <FileList api={files} sortable={false} />
          {f && pages && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
              {pages.slice(0, 60).map((p) => (
                <div key={p} className="text-center">
                  <Thumb item={f} page={p} size={120} className="mx-auto !h-[160px] w-full" />
                  <div className="mt-1 text-xs text-faint">Page {p}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
