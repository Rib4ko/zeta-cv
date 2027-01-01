"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronRight, Loader2, X } from "lucide-react";
import { useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const BUTTON = {
  primary: "bg-tint text-white hover:bg-tint-press",
  gray: "bg-fill text-ink hover:bg-[#dfdfe5]",
  plain: "text-tint hover:bg-tint-soft",
  danger: "text-danger hover:bg-[#fdecea]",
};

export function Button({
  variant = "primary",
  busy = false,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      className={cn(
        "inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[14px] px-5 text-[17px] font-semibold transition-colors disabled:opacity-55",
        variant !== "primary" && "font-medium",
        BUTTON[variant],
        className
      )}
    >
      {busy && <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** A white block of rows on the grey page, with an optional title above and a note below. */
export function Group({
  title,
  note,
  children,
  className,
}: {
  title?: string;
  note?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={className}>
      {title && (
        <h2 id={id} className="mb-2 px-4 text-[15px] font-semibold text-ink">
          {title}
        </h2>
      )}
      <div className="divide-y divide-line overflow-hidden rounded-[14px] bg-surface">{children}</div>
      {note && <div className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{note}</div>}
    </section>
  );
}

/** One line in a group that opens something. */
export function Row({
  label,
  hint,
  value,
  leading,
  onClick,
  tone = "ink",
  chevron = true,
  disabled,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  value?: React.ReactNode;
  leading?: React.ReactNode;
  onClick: () => void;
  tone?: "ink" | "tint" | "danger";
  chevron?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-start transition-colors -outline-offset-3 hover:bg-[#f7f7fa] active:bg-fill disabled:opacity-55"
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-[17px] leading-snug",
            tone === "tint" && "text-tint",
            tone === "danger" && "text-danger"
          )}
        >
          {label}
        </span>
        {hint && <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{hint}</span>}
      </span>
      {value && <span className="max-w-[45%] truncate text-[16px] text-ink-2">{value}</span>}
      {chevron && (
        <ChevronRight className="h-5 w-5 shrink-0 text-[#a0a0a6] rtl:rotate-180" aria-hidden="true" />
      )}
    </button>
  );
}

const INPUT =
  "block w-full bg-transparent text-[17px] leading-snug text-ink outline-none placeholder:text-[#76767c]";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  dir?: "ltr" | "rtl" | "auto";
  optional?: boolean;
}

function FieldShell({
  id,
  label,
  optional,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  return (
    // The label wraps the field, so a tap anywhere in this area starts typing.
    <label htmlFor={id} className="block cursor-text px-4 pb-3 pt-2.5 transition-shadow focus-within:shadow-[inset_0_0_0_2px_var(--color-tint)] first:rounded-t-[14px] last:rounded-b-[14px]">
      <span className="mb-1 block text-[14px] text-ink-2">
        {label}
        {optional && <span> ({t.common.optional.toLowerCase()})</span>}
      </span>
      {children}
    </label>
  );
}

export function Field({
  label,
  value,
  onChange,
  optional,
  ...rest
}: FieldProps &
  Pick<React.InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "inputMode" | "list" | "onBlur">) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} optional={optional}>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT} {...rest} />
    </FieldShell>
  );
}

/** A text box that grows with what is typed in it. */
export const GrowingText = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { minRows?: number }
>(function GrowingText({ minRows = 1, className, ...rest }, outer) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  });
  return (
    <textarea
      {...rest}
      ref={(el) => {
        ref.current = el;
        if (typeof outer === "function") outer(el);
        else if (outer) outer.current = el;
      }}
      style={{ minHeight: `${minRows * 1.375}em` }}
      className={cn(INPUT, "resize-none overflow-hidden", className)}
    />
  );
});

export function TextField({
  label,
  value,
  onChange,
  optional,
  minRows = 3,
  ...rest
}: FieldProps & { minRows?: number }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} optional={optional}>
      <GrowingText
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minRows={minRows}
        {...rest}
      />
    </FieldShell>
  );
}

/** A box for long pasted text. It scrolls instead of growing, so the main button stays close. */
export function PasteBox({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  rows = 7,
}: Omit<FieldProps, "dir" | "optional"> & { disabled?: boolean; rows?: number }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block px-4 text-[15px] font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        dir="auto"
        rows={rows}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full resize-y rounded-[14px] bg-surface p-4 text-[17px] leading-snug outline-none placeholder:text-[#76767c] focus:shadow-[inset_0_0_0_2px_var(--color-tint)] disabled:text-ink-2"
      />
    </div>
  );
}

/** Pick one of a few options, each with room for an explanation. */
export function ChoiceList<T extends string | number>({
  title,
  value,
  options,
  onChange,
  note,
  disabled,
}: {
  title: string;
  value: T;
  options: { value: T; label: string; hint?: string; badge?: string }[];
  onChange: (value: T) => void;
  note?: string;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="disabled:opacity-55">
      <legend className="mb-2 px-4 text-[15px] font-semibold">{title}</legend>
      <div className="divide-y divide-line overflow-hidden rounded-[14px] bg-surface">
        {options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#f7f7fa] has-focus-visible:shadow-[inset_0_0_0_3px_var(--color-tint)]"
          >
            <input
              type="radio"
              name={name}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[17px] leading-snug">
                {o.label}
                {o.badge && (
                  <span className="rounded-full bg-tint-soft px-2 py-0.5 text-[13px] font-semibold text-tint">
                    {o.badge}
                  </span>
                )}
              </span>
              {o.hint && (
                <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{o.hint}</span>
              )}
            </span>
            <Check
              aria-hidden="true"
              strokeWidth={2.5}
              className={cn("h-5 w-5 shrink-0 text-tint", o.value !== value && "invisible")}
            />
          </label>
        ))}
      </div>
      {note && <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{note}</p>}
    </fieldset>
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[12px] bg-fill p-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-11 flex-1 rounded-[9px] px-2 text-[15px] transition-colors",
            o.value === value
              ? "bg-surface font-semibold shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
              : "text-ink-2 hover:text-ink"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center justify-between gap-4 px-4 py-2.5 text-start text-[17px] -outline-offset-3"
    >
      {label}
      <span
        aria-hidden="true"
        className={cn(
          "flex h-[31px] w-[51px] shrink-0 rounded-full p-[2px] transition-colors",
          checked ? "justify-end bg-[#2a9d49]" : "justify-start bg-[#8e8e93]"
        )}
      >
        <span className="h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_5px_rgb(0_0_0/0.2)]" />
      </span>
    </button>
  );
}

export function SliderRow({
  label,
  display,
  ...rest
}: {
  label: string;
  display: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="px-4 pt-3">
      <div className="flex justify-between text-[17px]">
        <label htmlFor={id}>{label}</label>
        <span className="tabular-nums text-ink-2" dir="ltr">
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="ios-slider"
        aria-valuetext={display}
        {...rest}
        onChange={(e) => rest.onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** A window over the page: from the bottom on phones, centred on larger screens. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  // Closing it while it is still on the page is what gives the focus back to the button that opened it.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="zeta-dialog zeta-no-print w-[calc(100%-32px)] max-w-[480px] rounded-[20px] bg-canvas p-0 text-ink shadow-[0_24px_60px_rgb(0_0_0/0.22)]"
    >
      <div className="max-h-[85dvh] overflow-y-auto overscroll-contain px-4 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-canvas px-5 pb-3 pt-4">
          <h2 id={titleId} className="text-[20px] font-bold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="grid h-11 w-11 -me-2 place-items-center rounded-full text-ink-2 hover:bg-fill"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** A problem, next to the button that caused it. */
export function Problem({ children }: { children?: React.ReactNode }) {
  return (
    <div role="alert">
      {children && (
        <p className="rounded-[14px] bg-[#fdecea] px-4 py-3 text-[16px] leading-snug text-[#8f1a13]">
          {children}
        </p>
      )}
    </div>
  );
}

/** Text the user edits as one line but the CV stores as a list, such as skills. */
export function useListText(items: string[], onItems: (items: string[]) => void) {
  const split = (value: string) =>
    value
      // Not inside brackets: "AWS (S3, SQS)" is one skill.
      .split(/[,،](?![^(]*\))/)
      .map((x) => x.trim())
      .filter(Boolean);
  const [text, setText] = useState(items.join(", "));
  const same = split(text).join("\n") === items.join("\n");
  // Follow changes made elsewhere, such as on the CV itself, without fighting the user's typing.
  useEffect(() => {
    if (!same) setText(items.join(", "));
  }, [same, items]);
  return [
    text,
    (value: string) => {
      setText(value);
      onItems(split(value));
    },
  ] as const;
}
