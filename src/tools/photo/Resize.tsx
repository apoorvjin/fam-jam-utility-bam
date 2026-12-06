import { BookmarkPlus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CropBox, type CropRect } from "../../components/CropBox";
import { DropZone, FileList, FileListToolbar, useFiles } from "../../components/FileList";
import { ToolShell } from "../../components/ToolShell";
import { Button, ColorInput, Field, IconButton, Notice, NumberInput, Section, Segmented, Slider, TextInput, Toggle } from "../../components/ui";
import { useJob } from "../../components/useJob";
import { fileUrl } from "../../lib/api";
import { bytes } from "../../lib/format";
import { PHOTO_PRESETS, defaultResize, describeSettings, toPixels, toResizeOptions, type PhotoPreset, type ResizeSettings } from "../../lib/presets";
import { newId, useStore } from "../../lib/store";
import { toolById } from "../registry";

export default function Resize({ presetId }: { presetId?: string }) {
  const tool = toolById("photo.resize")!;
  const files = useFiles(["image"], true);
  const { job, run, cancel, reset } = useJob();
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const myPresets: PhotoPreset[] = prefs.customPresets
    .filter((p) => p.profileId === prefs.activeProfile)
    .map((p) => ({ id: p.id, name: p.name, group: "Mine", hint: describeSettings(p.settings), emoji: "⭐", settings: p.settings }));
  const allPresets = [...myPresets, ...PHOTO_PRESETS];

  const [s, setS] = useState<ResizeSettings>(defaultResize);
  const [preset, setPreset] = useState<string>("custom");
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [presetName, setPresetName] = useState("");
  const set = (patch: Partial<ResizeSettings>) => {
    setS((cur) => ({ ...cur, ...patch }));
    setPreset("custom");
  };

  const applyPreset = (id: string) => {
    const p = allPresets.find((x) => x.id === id);
    if (p) {
      setS({ ...p.settings });
      setPreset(id);
    } else setPreset("custom");
  };
  useEffect(() => {
    if (presetId) applyPreset(presetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId]);

  const selected = files.ready.find((f) => f.id === selectedId) ?? files.ready[0];
  const single = files.ready.length === 1;
  const pxW = toPixels(s.width || 0, s.unit, s.dpi);
  const pxH = toPixels(s.height || 0, s.unit, s.dpi);
  const aspect = useMemo(() => {
    if (pxW && pxH) return pxW / pxH;
    return null;
  }, [pxW, pxH]);
  const showCrop = single && selected && s.fit === "fill" && !!aspect;
  const limit = s.maxKb != null || s.minKb != null;
  const currentPreset = allPresets.find((p) => p.id === preset);

  const saveMine = () => {
    const name = presetName.trim() || `${describeSettings(s)}`;
    updatePrefs({ customPresets: [...prefs.customPresets, { id: `mine-${newId()}`, profileId: prefs.activeProfile, name, settings: s }] });
    setPresetName("");
  };
  const deleteMine = (id: string) => updatePrefs({ customPresets: prefs.customPresets.filter((p) => p.id !== id) });

  const tag = currentPreset ? currentPreset.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "") : "";

  return (
    <ToolShell
      tool={tool}
      job={job}
      onCancel={cancel}
      onReset={reset}
      canRun={files.ready.length > 0 && (s.width > 0 || s.height > 0)}
      runLabel={files.ready.length > 1 ? `Resize ${files.ready.length} photos` : "Resize photo"}
      onRun={() => run("photo.resize", { inputs: files.ready.map((f) => f.path), options: toResizeOptions(s, showCrop ? crop : null, tag) })}
      resultExtra={<ResizeWarnings details={job?.status === "done" ? job.outcome.details : null} />}
      options={
        <>
          <Section title="Ready-made sizes">
            <select
              value={preset}
              onChange={(e) => applyPreset(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm outline-none focus:border-accent"
              aria-label="Preset"
            >
              <option value="custom">Custom size</option>
              {(["Mine", "Documents", "Social", "Screens & print"] as const).map((g) => {
                const list = allPresets.filter((p) => p.group === g);
                return list.length ? (
                  <optgroup key={g} label={g === "Mine" ? "My presets" : g}>
                    {list.map((p) => (
                      <option key={p.id} value={p.id}>{`${p.emoji}  ${p.name}`}</option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
            {currentPreset && (
              <div className="flex items-start gap-2 text-xs text-muted">
                <span className="flex-1">{currentPreset.hint}</span>
                {currentPreset.group === "Mine" && (
                  <IconButton label="Delete my preset" className="h-6 w-6" onClick={() => { deleteMine(currentPreset.id); setPreset("custom"); }}>
                    <Trash2 size={13} />
                  </IconButton>
                )}
              </div>
            )}
          </Section>

          <Section title="Size">
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <Field label="Width"><NumberInput value={s.width || null} placeholder="auto" onChange={(v) => set({ width: v ?? 0 })} min={0} allowEmpty /></Field>
              <div className="pb-2.5 text-faint">×</div>
              <Field label="Height"><NumberInput value={s.height || null} placeholder="auto" onChange={(v) => set({ height: v ?? 0 })} min={0} allowEmpty /></Field>
            </div>
            <Segmented value={s.unit} onChange={(unit) => set({ unit })} options={[{ value: "px", label: "px" }, { value: "mm", label: "mm" }, { value: "cm", label: "cm" }, { value: "in", label: "inch" }]} />
            {s.unit !== "px" && (
              <Field label="Print quality (dpi)" hint="300 dpi is standard for prints and passport photos.">
                <Segmented value={s.dpi} onChange={(dpi) => set({ dpi })} options={[{ value: 150, label: "150" }, { value: 200, label: "200" }, { value: 300, label: "300" }, { value: 600, label: "600" }]} />
              </Field>
            )}
            <div className="text-xs text-faint">
              {pxW || pxH ? <>Result: <b className="text-muted">{pxW || "auto"} × {pxH || "auto"} px</b>. Leave one side empty to keep the photo’s shape.</> : "Enter a width and/or height."}
            </div>
          </Section>

          <Section title="When the shape is different">
            <Segmented
              size="sm"
              value={s.fit}
              onChange={(fit) => set({ fit })}
              options={[
                { value: "fill", label: "Crop", title: "Fill the size, trim the edges" },
                { value: "fit", label: "Add bars", title: "Show everything, add coloured bars" },
                { value: "within", label: "Keep shape", title: "Fit inside the size" },
                { value: "stretch", label: "Stretch", title: "Squash to the exact size" },
              ]}
            />
            {s.fit === "fit" && <Field label="Bar colour"><ColorInput value={s.background} onChange={(background) => set({ background })} /></Field>}
          </Section>

          <Section title="File size">
            <Toggle checked={limit} onChange={(on) => set(on ? { maxKb: 100, minKb: null } : { maxKb: null, minKb: null })} label="Limit the file size" hint="For forms that say e.g. “20 KB to 50 KB”. Saves as JPG." />
            {limit && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="At least"><NumberInput value={s.minKb} onChange={(minKb) => set({ minKb })} placeholder="no min" suffix="KB" allowEmpty /></Field>
                <Field label="At most"><NumberInput value={s.maxKb} onChange={(maxKb) => set({ maxKb })} placeholder="no max" suffix="KB" allowEmpty /></Field>
              </div>
            )}
            {limit && <Toggle checked={s.allowShrink} onChange={(allowShrink) => set({ allowShrink })} label="Allow fewer pixels if needed" />}
          </Section>

          {!limit && (
            <Section title="Save as">
              <Segmented value={s.format} onChange={(format) => set({ format })} options={[{ value: "same", label: "Same" }, { value: "jpeg", label: "JPG" }, { value: "png", label: "PNG" }, { value: "webp", label: "WebP" }]} />
              {(s.format === "jpeg" || s.format === "same") && (
                <Field label={`JPG quality: ${s.quality}%`}><Slider value={s.quality} onChange={(quality) => set({ quality })} min={40} max={100} /></Field>
              )}
            </Section>
          )}

          <Section title="My presets">
            <div className="flex gap-2">
              <TextInput placeholder="Name, e.g. Riya school form" value={presetName} onChange={(e) => setPresetName(e.target.value)} className="h-9" />
              <Button size="sm" className="h-9" icon={<BookmarkPlus size={15} />} onClick={saveMine}>Save</Button>
            </div>
          </Section>
        </>
      }
    >
      {files.files.length === 0 ? (
        <DropZone api={files} kind="image" multiple />
      ) : (
        <div className="space-y-5">
          {selected && (
            <div className="rounded-2xl border border-line bg-panel p-4">
              {showCrop ? (
                <>
                  <CropBox src={fileUrl(selected.path)} aspect={aspect} value={crop} onChange={setCrop} guides={preset.startsWith("passport") || preset === "us-2x2" || preset === "exam-photo" ? "passport" : "thirds"} />
                  <div className="mt-3 text-center text-xs text-faint">
                    Drag the box to choose what to keep{preset.startsWith("passport") || preset === "us-2x2" ? " — fit the face inside the oval" : ""}.
                  </div>
                </>
              ) : (
                <div className="flex justify-center">
                  <img src={fileUrl(selected.path)} alt="" className="max-h-[360px] rounded-lg" />
                </div>
              )}
            </div>
          )}
          {files.files.length > 1 && s.fit === "fill" && <Notice>With several photos, each one is cropped around its centre. Resize one photo at a time to choose the crop yourself.</Notice>}
          <FileListToolbar api={files} />
          <FileList api={files} sortable={false} onSelect={(f) => setSelectedId(f.id)} selectedId={selected?.id} />
        </div>
      )}
    </ToolShell>
  );
}

function ResizeWarnings({ details }: { details: any }) {
  if (!Array.isArray(details)) return null;
  const warnings = details.filter((d) => d.warning);
  const one = details.length === 1 ? details[0] : null;
  return (
    <>
      {one && (
        <div className="text-xs text-muted">
          {one.width}×{one.height} px · {bytes(one.sizeBytes)}{one.quality ? ` · quality ${one.quality}%` : ""}
        </div>
      )}
      {warnings.slice(0, 3).map((w: any) => (
        <Notice key={w.output} kind="warn">{w.warning}</Notice>
      ))}
    </>
  );
}
