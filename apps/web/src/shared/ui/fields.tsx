"use client";

import { useId, useState, type ReactNode } from "react";

import { cleanText } from "@/shared/text";

/** Compact form fields that save as you type. */

const INPUT =
  "block min-h-9 w-full rounded-lg border border-control bg-surface px-2.5 py-1 text-sm disabled:opacity-60";

type FieldProps = { label: string; hint?: string; children: ReactNode };

function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">
        {label}
        {hint && ` (${hint})`}
      </span>
      {children}
    </label>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  /** Otherwise an empty field keeps the last value. */
  canBeEmpty?: boolean;
  rows?: number;
};

export function TextField({ label, value, onChange, maxLength, canBeEmpty, rows }: TextFieldProps) {
  /** What is being typed. `null` shows the saved value. */
  const [draft, setDraft] = useState<string | null>(null);
  const props = {
    value: draft ?? value,
    maxLength,
    className: INPUT,
    onChange: ({ target }: { target: { value: string } }) => {
      setDraft(target.value);
      const text = cleanText(target.value).trim();
      if (text || canBeEmpty) onChange(text);
    },
    onBlur: () => setDraft(null),
  };
  return (
    <Field label={label}>
      {rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />}
    </Field>
  );
}

type NumberFieldProps = {
  label: string;
  unit?: string;
  value: number | null;
  onChange: (value: number) => void;
  /** Called for an empty field. Otherwise it keeps the last value. */
  onClear?: () => void;
  min: number;
  max: number;
  step?: number;
};

export function NumberField({
  label,
  unit,
  value,
  onChange,
  onClear,
  min,
  max,
  step = 1,
}: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === null ? "" : String(Math.round(value * 100) / 100));
  const typed = Number(shown);
  const isInvalid =
    draft !== null && (draft.trim() === "" ? !onClear : !(typed >= min && typed <= max));
  const messageId = useId();
  return (
    <div>
      <Field label={label} hint={unit}>
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={shown}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? messageId : undefined}
          className={`${INPUT} tabular-nums ${isInvalid ? "border-together" : ""}`}
          onChange={({ target }) => {
            setDraft(target.value);
            if (target.value.trim() === "") return onClear?.();
            const next = Number(target.value);
            if (next >= min && next <= max) onChange(next);
          }}
          onBlur={() => setDraft(null)}
        />
      </Field>
      {isInvalid && (
        <p id={messageId} className="mt-1 text-xs text-together">
          Use a number from {min} to {max}.
        </p>
      )}
    </div>
  );
}

type SelectFieldProps<T extends string> = {
  label: string;
  value: T;
  options: Record<T, string> | [T, string][];
  onChange: (value: T) => void;
};

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: SelectFieldProps<T>) {
  const entries = Array.isArray(options) ? options : (Object.entries(options) as [T, string][]);
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={({ target }) => onChange(target.value as T)}
        className={INPUT}
      >
        {entries.map(([name, text]) => (
          <option key={name} value={name}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

type CheckboxFieldProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function CheckboxField({ label, checked, onChange, disabled }: CheckboxFieldProps) {
  return (
    <label className={`flex min-h-8 items-center gap-2.5 text-sm ${disabled ? "opacity-50" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={({ target }) => onChange(target.checked)}
        className="size-4 shrink-0 accent-primary"
      />
      {label}
    </label>
  );
}

export function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-line pt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
