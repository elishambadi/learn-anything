"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/ui/utils";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  hint?: string;
  icon?: LucideIcon;
};

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "focus-ring flex items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-40",
              active
                ? "border-accent-line bg-accent-soft"
                : "border-line bg-surface hover:border-line-strong",
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-accent" : "text-faint",
                )}
              />
            )}
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  "block text-sm font-medium",
                  active ? "text-ink" : "text-muted",
                )}
              >
                {option.label}
              </span>
              {option.hint && (
                <span className="t-small block text-faint">{option.hint}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
