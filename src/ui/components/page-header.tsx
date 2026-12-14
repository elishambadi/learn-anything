import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type * as React from "react";

export function PageHeader({
  back,
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  back?: { href: string; label: string };
  eyebrow?: string;
  title: string;
  description?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header>
      {back && (
        <Link
          href={back.href}
          className="focus-ring mb-6 inline-flex items-center gap-1.5 text-[13px] text-faint transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="t-label mb-2">{eyebrow}</p>}
          <h1 className="t-title truncate">{title}</h1>
          {description && <p className="t-small mt-2">{description}</p>}
          {meta && <div className="t-small mt-2 text-faint">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </header>
  );
}
