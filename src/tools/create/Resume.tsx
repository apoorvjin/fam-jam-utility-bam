import clsx from "clsx";
import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, Copy, FileText, Image as ImageIcon, Lightbulb, Plus, Star, Trash2, TriangleAlert, Type, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Field, IconButton, Notice, Segmented, Select, TextInput, Toggle } from "../../components/ui";
import { pickFiles } from "../../lib/api";
import { docs } from "../../lib/docs";
import { fileName } from "../../lib/format";
import { renderPdfBytes } from "../../lib/pdfjs";
import { checkResume, summarizeIssues, type Issue } from "../../lib/resume/checks";
import { buildResumePdf, resumeText, TEMPLATES, type MadeResume } from "../../lib/resume/layout";
import {
  blankResume, MONTH_NAMES, newEducation, newExperience, newGroup, newProject, newSection, sampleResume, SECTION_INFO, uid, type Education, type Experience, type Project, type Resume, type ResumesDoc, type Section, type SectionKind,
} from "../../lib/resume/model";
import { loadPhoto } from "../../lib/resume/photo";
import { safeName, saveMade } from "../../lib/saveFile";
import { useStore } from "../../lib/store";
import { toolById } from "../registry";

const tool = toolById("create.resume")!;
const ACCENTS = ["#1f4e79", "#0b6e4f", "#7a2e8e", "#b3261e", "#c2570c", "#2b2d42", "#00695c"];
const textarea = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent";

// ----------------------------------------------------------------- saved list
function useResumes() {
  const [doc, setDoc] = useState<ResumesDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    docs.get<ResumesDoc>("resumes").then((d) => setDoc(d && Array.isArray(d.resumes) ? d : { version: 1, resumes: [], activeId: null })).catch((e) => {
      setError(String(e?.message ?? e));
      setDoc({ version: 1, resumes: [], activeId: null });
    });
  }, []);
  const change = useCallback((fn: (d: ResumesDoc) => ResumesDoc) => {
    setDoc((cur) => {
      if (!cur) return cur;
      const next = fn(cur);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => docs.set("resumes", next).catch((e) => setError(String(e?.message ?? e))), 500);
      return next;
    });
  }, []);
  return { doc, change, error };
}

export default function ResumeBuilder() {
  const { doc, change, error } = useResumes();
  if (!doc) return null;
  const current = doc.resumes.find((r) => r.id === doc.activeId) ?? doc.resumes[0] ?? null;
  const start = (r: Resume) => change((d) => ({ ...d, resumes: [...d.resumes, r], activeId: r.id }));

  if (!current)
    return (
      <div className="flex h-full items-center justify-center p-10">
        <div className="max-w-lg text-center">
          <h1 className="text-[28px] font-bold tracking-tight">Resume builder</h1>
          <p className="mt-2 text-[15px] text-muted">A clean one-column resume that employers' software reads correctly, with a check for dates and wording. It all stays on this computer.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="primary" size="lg" onClick={() => start(blankResume())}>Start from blank</Button>
            <Button size="lg" onClick={() => start(sampleResume())}>Start with an example</Button>
          </div>
          {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}
        </div>
      </div>
    );

  const set = (r: Resume) => change((d) => ({ ...d, resumes: d.resumes.map((x) => (x.id === r.id ? { ...r, updated: Date.now() } : x)) }));
  return (
    <Editor
      key={current.id}
      resume={current}
      all={doc.resumes}
      error={error}
      onChange={set}
      onSwitch={(id) => change((d) => ({ ...d, activeId: id }))}
      onNew={() => start(blankResume())}
      onDuplicate={() => start({ ...structuredClone(current), id: uid(), label: `${current.label} (copy)` })}
      onDelete={() => change((d) => { const rest = d.resumes.filter((x) => x.id !== current.id); return { ...d, resumes: rest, activeId: rest[0]?.id ?? null }; })}
    />
  );
}

// ----------------------------------------------------------------- editor screen
function Editor({ resume: r, all, error, onChange, onSwitch, onNew, onDuplicate, onDelete }: { resume: Resume; all: Resume[]; error: string | null; onChange: (r: Resume) => void; onSwitch: (id: string) => void; onNew: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const [made, setMade] = useState<MadeResume | null>(null);
  const [pages, setPages] = useState<HTMLCanvasElement[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  // Preview = the real PDF, drawn by pdf.js. Rebuilt a moment after you stop typing.
  const stamp = JSON.stringify([r.basics, r.sections, r.template, r.accent, r.paper, r.onePage]);
  useEffect(() => {
    const n = ++seq.current;
    setBusy(true);
    const t = window.setTimeout(async () => {
      try {
        const m = await buildResumePdf(r);
        const canvases = await renderPdfBytes(m.bytes, 760);
        if (n !== seq.current) return;
        setMade(m);
        setPages(canvases);
        setProblem(null);
      } catch (e: any) {
        if (n === seq.current) setProblem(String(e?.message ?? e));
      } finally {
        if (n === seq.current) setBusy(false);
      }
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    el.replaceChildren(...pages.map((c) => { c.style.width = "100%"; c.style.height = "auto"; c.className = "mb-3 rounded-md shadow-lg"; c.setAttribute("data-testid", "resume-page"); return c; }));
  }, [pages]);

  const issues = useMemo(() => checkResume(r, { pages: made?.pages, unsupported: made?.unsupported, fitted: made?.fits }), [r, made]);
  const counts = summarizeIssues(issues);
  const set = (patch: Partial<Resume>) => onChange({ ...r, ...patch });
  const setBasics = (patch: Partial<Resume["basics"]>) => onChange({ ...r, basics: { ...r.basics, ...patch } });
  const setSection = (i: number, s: Section) => set({ sections: r.sections.map((x, j) => (j === i ? s : x)) });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= r.sections.length) return;
    const a = [...r.sections];
    [a[i], a[j]] = [a[j], a[i]];
    set({ sections: a });
  };
  const baseName = safeName(r.basics.name || r.label, "resume");
  const fav = useStore((s) => (s.prefs.favorites[s.prefs.activeProfile] ?? []).includes(tool.id));

  const savePdf = async () => {
    setSaved(null);
    const p = await saveMade({ toolId: tool.id, defaultName: `${baseName}-resume.pdf`, filter: { name: "PDF", extensions: ["pdf"] }, title: `Resume for ${r.basics.name || r.label} (PDF)`, bytes: async () => (await buildResumePdf(r)).bytes });
    if (p) setSaved(p);
  };
  const saveTxt = async () => {
    setSaved(null);
    const p = await saveMade({ toolId: tool.id, defaultName: `${baseName}-resume.txt`, filter: { name: "Plain text", extensions: ["txt"] }, title: `Resume for ${r.basics.name || r.label} (text)`, bytes: new TextEncoder().encode(resumeText(r)) });
    if (p) setSaved(p);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-3">
        <div className="flex items-center gap-2">
          <h1 className="text-[20px] font-bold tracking-tight">Resume builder</h1>
          <IconButton label={fav ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFavorite(tool.id)}><Star size={16} className={fav ? "fill-warn text-warn" : ""} /></IconButton>
        </div>
        <Select className="!w-52" value={r.id} onChange={onSwitch} options={all.map((x) => ({ value: x.id, label: x.label || "Untitled" }))} />
        <TextInput className="!w-44" value={r.label} onChange={(e) => set({ label: e.target.value })} aria-label="Name of this resume" />
        <IconButton label="New resume" onClick={onNew}><Plus size={16} /></IconButton>
        <IconButton label="Make a copy" onClick={onDuplicate}><Copy size={16} /></IconButton>
        <IconButton label="Delete this resume" onClick={() => confirm(`Delete “${r.label}”? This cannot be undone.`) && onDelete()}><Trash2 size={16} /></IconButton>
        <div className="flex-1" />
        {saved && <span className="text-xs text-ok">Saved {fileName(saved)}</span>}
        <Button icon={<Type size={15} />} onClick={saveTxt}>Text</Button>
        <Button variant="primary" icon={<FileText size={15} />} onClick={savePdf} data-testid="resume-save-pdf">Save PDF</Button>
      </div>
      {error && <div className="px-6 pt-3"><Notice kind="error">{error}</Notice></div>}

      <div className="flex min-h-0 flex-1">
        {/* editor */}
        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl space-y-4 px-6 pb-20 pt-5">
            <Card title="Look">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Design">
                  <Segmented value={r.template} onChange={(v) => set({ template: v })} options={TEMPLATES.map((t) => ({ value: t.id, label: t.label }))} />
                </Field>
                <Field label="Paper">
                  <Segmented value={r.paper} onChange={(v) => set({ paper: v })} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
                </Field>
              </div>
              <p className="text-xs text-faint">{TEMPLATES.find((t) => t.id === r.template)?.blurb}</p>
              <Field label="Accent colour (Modern design and links)">
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENTS.map((c) => (
                    <button key={c} aria-label={`Colour ${c}`} onClick={() => set({ accent: c })} className={clsx("h-7 w-7 rounded-full border-2", r.accent === c ? "border-text" : "border-transparent")} style={{ background: c }} />
                  ))}
                  <input type="color" value={r.accent} onChange={(e) => set({ accent: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-line bg-bg" aria-label="Pick another colour" />
                </div>
              </Field>
              <Toggle checked={r.onePage} onChange={(v) => set({ onePage: v })} label="Fit on one page" hint="Shrinks the type slightly (never below 80%) if you are a little over." />
            </Card>

            <Card title="About you">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Full name"><TextInput value={r.basics.name} onChange={(e) => setBasics({ name: e.target.value })} placeholder="Meera Rao" /></Field>
                <Field label="Job title (optional)"><TextInput value={r.basics.title} onChange={(e) => setBasics({ title: e.target.value })} placeholder="Operations Manager" /></Field>
                <Field label="E-mail"><TextInput type="email" value={r.basics.email} onChange={(e) => setBasics({ email: e.target.value })} /></Field>
                <Field label="Phone"><TextInput value={r.basics.phone} onChange={(e) => setBasics({ phone: e.target.value })} placeholder="+91 98765 43210" /></Field>
                <Field label="City, country" className="md:col-span-2"><TextInput value={r.basics.location} onChange={(e) => setBasics({ location: e.target.value })} placeholder="Pune, India" /></Field>
              </div>
              <div className="space-y-2">
                <div className="text-[13px] font-medium text-muted">Links (LinkedIn, portfolio…)</div>
                {r.basics.links.map((l, i) => (
                  <div key={i} className="flex gap-2">
                    <TextInput className="!w-32" value={l.label} placeholder="LinkedIn" onChange={(e) => setBasics({ links: r.basics.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                    <TextInput value={l.url} placeholder="linkedin.com/in/yourname" onChange={(e) => setBasics({ links: r.basics.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                    <IconButton label="Remove link" onClick={() => setBasics({ links: r.basics.links.filter((_, j) => j !== i) })}><X size={15} /></IconButton>
                  </div>
                ))}
                {r.basics.links.length < 4 && <Button size="sm" icon={<Plus size={14} />} onClick={() => setBasics({ links: [...r.basics.links, { label: "", url: "" }] })}>Add a link</Button>}
              </div>
              <PhotoField photo={r.basics.photo} onChange={(p) => setBasics({ photo: p })} />
            </Card>

            {r.sections.map((s, i) => (
              <SectionCard key={s.id} s={s} i={i} n={r.sections.length} onChange={(x) => setSection(i, x)} onMove={(d) => move(i, d)} onRemove={() => set({ sections: r.sections.filter((_, j) => j !== i) })} />
            ))}

            <Card title="Add a section">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SECTION_INFO) as SectionKind[]).map((k) => (
                  <button key={k} title={SECTION_INFO[k].blurb} onClick={() => set({ sections: [...r.sections, newSection(k)] })} className="h-9 rounded-xl border border-line px-3.5 text-sm text-muted hover:border-line-strong hover:text-text">
                    + {SECTION_INFO[k].title}
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* preview and check */}
        <aside className="flex w-[480px] shrink-0 flex-col border-l border-line bg-panel">
          <div className="min-h-0 flex-1 overflow-y-auto bg-bg/60 p-4">
            {problem && <Notice kind="error">{problem}</Notice>}
            <div ref={holder} data-testid="resume-preview" className={clsx(busy && "opacity-60 transition-opacity")} />
            {!pages.length && !problem && <div className="py-20 text-center text-sm text-faint">Making the preview…</div>}
          </div>
          <CheckPanel issues={issues} counts={counts} pages={made?.pages} scale={made?.scale} />
        </aside>
      </div>
    </div>
  );
}

function CheckPanel({ issues, counts, pages, scale }: { issues: Issue[]; counts: { fix: number; improve: number; tip: number }; pages?: number; scale?: number }) {
  const [open, setOpen] = useState(true);
  const icon = { fix: <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />, improve: <TriangleAlert size={15} className="mt-0.5 shrink-0 text-warn" />, tip: <Lightbulb size={15} className="mt-0.5 shrink-0 text-faint" /> };
  return (
    <div className="max-h-[42%] shrink-0 overflow-y-auto border-t border-line" data-testid="resume-check">
      <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => setOpen(!open)}>
        <span className="text-[13px] font-semibold">Resume check</span>
        {counts.fix + counts.improve + counts.tip === 0 ? (
          <span className="flex items-center gap-1 text-xs text-ok"><CircleCheck size={14} /> Looks good</span>
        ) : (
          <span className="flex gap-2 text-xs">
            {counts.fix > 0 && <span className="text-danger">{counts.fix} to fix</span>}
            {counts.improve > 0 && <span className="text-warn">{counts.improve} to improve</span>}
            {counts.tip > 0 && <span className="text-faint">{counts.tip} tip{counts.tip === 1 ? "" : "s"}</span>}
          </span>
        )}
        <span className="ml-auto text-xs text-faint">{pages ? `${pages} page${pages === 1 ? "" : "s"}` : ""}{scale && scale < 1 ? ` · type ${Math.round(scale * 100)}%` : ""}</span>
      </button>
      {open && (
        <ul className="space-y-2 px-4 pb-3">
          {issues.map((x, i) => (
            <li key={i} className="flex gap-2 text-[13px] leading-snug">
              {icon[x.level]}
              <span><span className="font-medium">{x.where}.</span> <span className="text-muted">{x.text}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ----------------------------------------------------------------- pieces
function Card({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-panel p-5">
      <div className="flex items-center gap-1">
        <h2 className="flex-1 text-[13px] font-semibold uppercase tracking-wide text-faint">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

function PhotoField({ photo, onChange }: { photo: string | null; onChange: (p: string | null) => void }) {
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-medium text-muted">Photo (optional)</div>
      <div className="flex items-center gap-3">
        {photo && <img src={photo} alt="Your photo" className="h-16 w-[51px] rounded-md object-cover" />}
        <Button size="sm" icon={<ImageIcon size={14} />} onClick={async () => {
          setErr(null);
          const [p] = await pickFiles("image", false);
          if (!p) return;
          try { onChange(await loadPhoto(p)); } catch (e: any) { setErr(String(e?.message ?? e)); }
        }}>{photo ? "Change photo" : "Add a photo"}</Button>
        {photo && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
      </div>
      {err && <Notice kind="error">{err}</Notice>}
    </div>
  );
}

/** Month + year, because browsers have no month picker. Year alone is allowed ("2014"). */
function DateField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const y = value.slice(0, 4);
  const m = value.length > 4 ? value.slice(5, 7) : "";
  const make = (yy: string, mm: string) => (/^\d{4}$/.test(yy) ? (mm ? `${yy}-${mm}` : yy) : "");
  const [yearText, setYearText] = useState(y);
  useEffect(() => setYearText(y), [y]);
  return (
    <div className="flex gap-1.5" role="group" aria-label={label}>
      <Select className="!w-[110px]" value={m} onChange={(v) => onChange(make(yearText, v))} options={[{ value: "", label: "Month" }, ...MONTH_NAMES.map((n, i) => ({ value: String(i + 1).padStart(2, "0"), label: n.slice(0, 3) }))]} />
      <TextInput className="!w-[78px]" inputMode="numeric" maxLength={4} placeholder="Year" value={yearText} aria-label={`${label} year`} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setYearText(v); onChange(make(v, m)); }} />
    </div>
  );
}

function Bullets({ lines, onChange, placeholder }: { lines: string[]; onChange: (l: string[]) => void; placeholder: string }) {
  return (
    <div className="space-y-2">
      {lines.map((b, i) => (
        <div key={i} className="flex gap-2">
          <span className="mt-2.5 text-faint">•</span>
          <textarea rows={2} className={textarea} value={b} placeholder={placeholder} onChange={(e) => onChange(lines.map((x, j) => (j === i ? e.target.value.replace(/\n/g, " ") : x)))} />
          <IconButton label="Remove bullet" onClick={() => onChange(lines.filter((_, j) => j !== i))} className="mt-1"><X size={15} /></IconButton>
        </div>
      ))}
      <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange([...lines, ""])}>Add a bullet</Button>
    </div>
  );
}

function Entry({ title, children, onRemove, onMove }: { title: string; children: ReactNode; onRemove: () => void; onMove: (d: number) => void }) {
  return (
    <div className="space-y-3 rounded-xl border border-line bg-bg/40 p-4">
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1 truncate text-sm font-semibold">{title || "New entry"}</div>
        <IconButton label="Move up" onClick={() => onMove(-1)}><ArrowUp size={15} /></IconButton>
        <IconButton label="Move down" onClick={() => onMove(1)}><ArrowDown size={15} /></IconButton>
        <IconButton label="Remove" onClick={onRemove}><Trash2 size={15} /></IconButton>
      </div>
      {children}
    </div>
  );
}

function moved<T>(a: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= a.length) return a;
  const c = [...a];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

function SectionCard({ s, i, n, onChange, onMove, onRemove }: { s: Section; i: number; n: number; onChange: (s: Section) => void; onMove: (d: number) => void; onRemove: () => void }) {
  const actions = (
    <>
      <IconButton label="Move section up" disabled={i === 0} onClick={() => onMove(-1)}><ArrowUp size={15} /></IconButton>
      <IconButton label="Move section down" disabled={i === n - 1} onClick={() => onMove(1)}><ArrowDown size={15} /></IconButton>
      <IconButton label="Remove section" onClick={() => confirm(`Remove the “${s.title}” section?`) && onRemove()}><Trash2 size={15} /></IconButton>
    </>
  );
  const titleField = <Field label="Section heading"><TextInput value={s.title} onChange={(e) => onChange({ ...s, title: e.target.value } as Section)} /></Field>;
  const body = (() => {
    switch (s.kind) {
      case "summary":
        return <textarea rows={4} className={textarea} value={s.text} placeholder="Two or three lines: who you are, what you do best, one result you are proud of." onChange={(e) => onChange({ ...s, text: e.target.value })} />;
      case "experience":
        return (
          <>
            {s.items.map((e, k) => (
              <Entry key={e.id} title={[e.role, e.org].filter(Boolean).join(" · ")} onRemove={() => onChange({ ...s, items: s.items.filter((_, j) => j !== k) })} onMove={(d) => onChange({ ...s, items: moved(s.items, k, d) })}>
                <ExperienceFields e={e} onChange={(x) => onChange({ ...s, items: s.items.map((y, j) => (j === k ? x : y)) })} />
              </Entry>
            ))}
            <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ ...s, items: [...s.items, newExperience()] })}>Add a job</Button>
          </>
        );
      case "education":
        return (
          <>
            {s.items.map((e, k) => (
              <Entry key={e.id} title={[e.degree, e.school].filter(Boolean).join(" · ")} onRemove={() => onChange({ ...s, items: s.items.filter((_, j) => j !== k) })} onMove={(d) => onChange({ ...s, items: moved(s.items, k, d) })}>
                <EducationFields e={e} onChange={(x) => onChange({ ...s, items: s.items.map((y, j) => (j === k ? x : y)) })} />
              </Entry>
            ))}
            <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ ...s, items: [...s.items, newEducation()] })}>Add education</Button>
          </>
        );
      case "projects":
        return (
          <>
            {s.items.map((p, k) => (
              <Entry key={p.id} title={p.name} onRemove={() => onChange({ ...s, items: s.items.filter((_, j) => j !== k) })} onMove={(d) => onChange({ ...s, items: moved(s.items, k, d) })}>
                <ProjectFields p={p} onChange={(x) => onChange({ ...s, items: s.items.map((y, j) => (j === k ? x : y)) })} />
              </Entry>
            ))}
            <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ ...s, items: [...s.items, newProject()] })}>Add a project</Button>
          </>
        );
      case "skills":
        return (
          <>
            {s.groups.map((g, k) => (
              <div key={g.id} className="flex gap-2">
                <TextInput className="!w-36" value={g.label} placeholder="Tools" onChange={(e) => onChange({ ...s, groups: s.groups.map((x, j) => (j === k ? { ...x, label: e.target.value } : x)) })} />
                <TextInput value={g.items} placeholder="Excel, Tally, SAP (separate with commas)" onChange={(e) => onChange({ ...s, groups: s.groups.map((x, j) => (j === k ? { ...x, items: e.target.value } : x)) })} />
                <IconButton label="Remove group" onClick={() => onChange({ ...s, groups: s.groups.filter((_, j) => j !== k) })}><X size={15} /></IconButton>
              </div>
            ))}
            <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ ...s, groups: [...s.groups, newGroup()] })}>Add a group</Button>
          </>
        );
      default:
        return <textarea rows={4} className={textarea} value={s.lines.join("\n")} placeholder="One per line" onChange={(e) => onChange({ ...s, lines: e.target.value.split("\n") })} />;
    }
  })();
  return (
    <Card title={SECTION_INFO[s.kind].title} actions={actions}>
      {titleField}
      {body}
    </Card>
  );
}

function ExperienceFields({ e, onChange }: { e: Experience; onChange: (e: Experience) => void }) {
  const p = (patch: Partial<Experience>) => onChange({ ...e, ...patch });
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Job title"><TextInput value={e.role} onChange={(x) => p({ role: x.target.value })} /></Field>
        <Field label="Employer"><TextInput value={e.org} onChange={(x) => p({ org: x.target.value })} /></Field>
        <Field label="Started"><DateField label="Started" value={e.start} onChange={(v) => p({ start: v })} /></Field>
        <Field label="Ended">{e.current ? <div className="flex h-10 items-center text-sm text-muted">Present</div> : <DateField label="Ended" value={e.end} onChange={(v) => p({ end: v })} />}</Field>
        <Field label="Place (optional)"><TextInput value={e.location} onChange={(x) => p({ location: x.target.value })} /></Field>
        <div className="flex items-end pb-1"><Toggle checked={e.current} onChange={(v) => p({ current: v })} label="I still work here" /></div>
      </div>
      <Bullets lines={e.bullets} onChange={(b) => p({ bullets: b })} placeholder="What you did and what came of it. Start with a verb, add a number." />
    </>
  );
}

function EducationFields({ e, onChange }: { e: Education; onChange: (e: Education) => void }) {
  const p = (patch: Partial<Education>) => onChange({ ...e, ...patch });
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Degree or course"><TextInput value={e.degree} onChange={(x) => p({ degree: x.target.value })} placeholder="B.Com, Commerce" /></Field>
        <Field label="School or college"><TextInput value={e.school} onChange={(x) => p({ school: x.target.value })} /></Field>
        <Field label="Started (optional)"><DateField label="Started" value={e.start} onChange={(v) => p({ start: v })} /></Field>
        <Field label="Finished">{e.current ? <div className="flex h-10 items-center text-sm text-muted">Present</div> : <DateField label="Finished" value={e.end} onChange={(v) => p({ end: v })} />}</Field>
        <Field label="Place (optional)"><TextInput value={e.location} onChange={(x) => p({ location: x.target.value })} /></Field>
        <div className="flex items-end pb-1"><Toggle checked={e.current} onChange={(v) => p({ current: v })} label="Still studying" /></div>
      </div>
      <Bullets lines={e.details} onChange={(b) => p({ details: b })} placeholder="Grade, honours, thesis (optional)" />
    </>
  );
}

function ProjectFields({ p, onChange }: { p: Project; onChange: (p: Project) => void }) {
  const q = (patch: Partial<Project>) => onChange({ ...p, ...patch });
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Project name"><TextInput value={p.name} onChange={(x) => q({ name: x.target.value })} /></Field>
        <Field label="Link (optional)"><TextInput value={p.link} onChange={(x) => q({ link: x.target.value })} placeholder="github.com/you/project" /></Field>
        <Field label="From (optional)"><DateField label="From" value={p.start} onChange={(v) => q({ start: v })} /></Field>
        <Field label="To (optional)"><DateField label="To" value={p.end} onChange={(v) => q({ end: v })} /></Field>
      </div>
      <Bullets lines={p.bullets} onChange={(b) => q({ bullets: b })} placeholder="What it does and the result" />
    </>
  );
}
