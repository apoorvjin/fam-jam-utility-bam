import clsx from "clsx";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  icon,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
}) {
  return (
    <button
      {...rest}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-6 text-[15px]",
        variant === "primary" && "bg-accent text-white hover:bg-accent-strong shadow-[0_6px_18px_-6px_var(--accent)]",
        variant === "secondary" && "bg-card border border-line hover:bg-card-hover text-text",
        variant === "ghost" && "text-muted hover:text-text hover:bg-card",
        variant === "danger" && "bg-card border border-line text-danger hover:bg-card-hover",
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-card-hover hover:text-text transition-colors disabled:opacity-40",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <div className="mb-1.5 text-[13px] font-medium text-muted">{label}</div>
      {children}
      {hint && <div className="mt-1.5 text-xs text-faint leading-relaxed">{hint}</div>}
    </label>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={clsx(
        "h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm text-text placeholder:text-faint outline-none focus:border-accent transition-colors",
        className,
      )}
    />
  );
}

export function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  suffix,
  placeholder,
  className,
  allowEmpty,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  placeholder?: string;
  className?: string;
  allowEmpty?: boolean;
}) {
  return (
    <div className={clsx("relative", className)}>
      <input
        type="number"
        inputMode="decimal"
        value={value ?? ""}
        min={min}
        max={max}
        step={step ?? "any"}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return onChange(allowEmpty ? null : 0);
          const n = Number(raw);
          if (Number.isFinite(n)) onChange(n);
        }}
        className={clsx(
          "h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm text-text outline-none focus:border-accent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
          suffix && "pr-12",
        )}
      />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-faint">{suffix}</span>}
    </div>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className={clsx("h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm text-text outline-none focus:border-accent", className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; title?: string }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" className={clsx("flex rounded-xl border border-line bg-bg p-1 gap-1", className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={clsx(
            "flex-1 rounded-lg font-medium transition-colors",
            size === "md" ? "h-8 px-3 text-[13px]" : "h-7 px-2 text-xs",
            value === o.value ? "bg-card-hover text-text shadow-sm" : "text-muted hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={clsx("mt-0.5 relative h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-line-strong")}
      >
        <span className={clsx("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
      <span>
        <span className="block text-sm">{label}</span>
        {hint && <span className="block text-xs text-faint mt-0.5">{hint}</span>}
      </span>
    </label>
  );
}

export function Slider({ value, onChange, min, max, step = 1 }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  return (
    <input
      type="range"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[var(--accent)]"
    />
  );
}

export function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-bg p-1" />
      <TextInput value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" />
    </div>
  );
}

export type Position =
  | "topLeft" | "topCenter" | "topRight"
  | "middleLeft" | "center" | "middleRight"
  | "bottomLeft" | "bottomCenter" | "bottomRight";

const POSITIONS: Position[] = ["topLeft", "topCenter", "topRight", "middleLeft", "center", "middleRight", "bottomLeft", "bottomCenter", "bottomRight"];

export function PositionPicker({ value, onChange, allowed }: { value: Position; onChange: (p: Position) => void; allowed?: Position[] }) {
  return (
    <div className="grid w-[124px] grid-cols-3 gap-1.5 rounded-xl border border-line bg-bg p-2" role="radiogroup" aria-label="Position on page">
      {POSITIONS.map((p) => {
        const enabled = !allowed || allowed.includes(p);
        return (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={value === p}
            aria-label={p.replace(/([A-Z])/g, " $1").toLowerCase()}
            disabled={!enabled}
            onClick={() => onChange(p)}
            className={clsx(
              "h-8 rounded-md border transition-colors",
              value === p ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong",
              !enabled && "opacity-25",
            )}
          >
            <span className={clsx("mx-auto block h-2 w-2 rounded-full", value === p ? "bg-accent" : "bg-faint")} />
          </button>
        );
      })}
    </div>
  );
}

export function Tag({ kind, children }: { kind: "pdf" | "photo" | "more" | "ok" | "warn"; children: ReactNode }) {
  const color = { pdf: "var(--tag-pdf)", photo: "var(--tag-photo)", more: "var(--tag-more)", ok: "var(--ok)", warn: "var(--warn)" }[kind];
  return (
    <span
      className="inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-semibold"
      style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}
    >
      {children}
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("rounded-2xl border border-line bg-panel", className)}>{children}</div>;
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-faint">{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error" | "ok"; children: ReactNode }) {
  const color = { info: "var(--tag-photo)", warn: "var(--warn)", error: "var(--danger)", ok: "var(--ok)" }[kind];
  return (
    <div
      className="rounded-xl px-3 py-2.5 text-[13px] leading-relaxed"
      style={{ color: "var(--text)", background: `color-mix(in srgb, ${color} 12%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 30%, transparent)` }}
    >
      {children}
    </div>
  );
}
