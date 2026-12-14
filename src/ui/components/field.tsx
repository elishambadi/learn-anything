import type * as React from "react";
import { cn } from "@/ui/utils";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="t-label">{label}</span>
      <div className="mt-2">{children}</div>
      {error ? (
        <span className="t-small mt-2 block text-danger">{error}</span>
      ) : hint ? (
        <span className="t-small mt-2 block text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "focus-ring h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-faint focus-visible:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "focus-ring w-full resize-none rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] leading-6 text-ink placeholder:text-faint focus-visible:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}
