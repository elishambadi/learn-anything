"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, CheckCircle2, ChevronDown, Loader2 } from "lucide-react";
import type { PublicLesson } from "@/quiz/serialize";
import type { LessonSection, SectionVisual } from "@/ai/schemas";
import { Badge } from "@/ui/components/badge";
import { Button } from "@/ui/components/button";
import { cn } from "@/ui/utils";

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Visual copy is plain text, so markdown backticks would show up literally. */
function plain(text: string): string {
  return text.replace(/`/g, "");
}

function TableVisual({
  columns,
  rows,
}: {
  columns: string[];
  rows: string[][];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[520px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column}
                className="px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-faint"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={`${rowIndex}-${row.join("-")}`}
              className="border-b border-line last:border-0"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={`${cellIndex}-${cell}`}
                  className={cn(
                    "px-3.5 py-2.5 align-top text-[13px] leading-relaxed",
                    cellIndex === 0 ? "text-ink" : "text-muted",
                  )}
                >
                  {plain(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StepsVisual({
  items,
  numbered,
}: {
  items: Array<{ title: string; text: string }>;
  numbered?: boolean;
}) {
  if (!numbered) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className="border-l-2 border-accent-line pl-3"
          >
            <p className="text-sm font-medium text-ink">{plain(item.title)}</p>
            <p className="t-small mt-0.5">{plain(item.text)}</p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="flex gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-medium text-accent">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">{plain(item.title)}</p>
            <p className="t-small mt-0.5">{plain(item.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function TabsVisual({ items }: { items: Array<{ title: string; text: string }> }) {
  const [active, setActive] = useState(0);
  const current = items[active] ?? items[0];
  if (!current) return null;

  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-line">
        {items.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setActive(index)}
            aria-pressed={index === active}
            className={cn(
              "focus-ring -mb-px border-b-2 px-3 py-2 text-[13px] transition-colors",
              index === active
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-ink",
            )}
          >
            {plain(item.title)}
          </button>
        ))}
      </div>
      <p className="t-small pt-3">{plain(current.text)}</p>
    </div>
  );
}

function AccordionVisual({
  items,
}: {
  items: Array<{ title: string; text: string }>;
}) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <details key={item.title} className="group">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-medium text-ink">
            {plain(item.title)}
            <ChevronDown className="h-4 w-4 shrink-0 text-faint transition-transform group-open:rotate-180" />
          </summary>
          <p className="t-small pb-3">{plain(item.text)}</p>
        </details>
      ))}
    </div>
  );
}

function BulletsVisual({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-muted">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          <span>{plain(item)}</span>
        </li>
      ))}
    </ul>
  );
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="border-b border-line px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wide text-faint">
          {language}
        </span>
      </div>
      <pre className="overflow-x-auto p-3 text-[12px] leading-relaxed text-muted">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function SectionVisualBlock({ visual }: { visual: SectionVisual }) {
  switch (visual.kind) {
    case "table":
      return <TableVisual columns={visual.columns} rows={visual.rows} />;
    case "steps":
      return <StepsVisual items={visual.items} numbered />;
    case "roles":
      return <StepsVisual items={visual.items} />;
    case "accordion":
      return <AccordionVisual items={visual.items} />;
    case "tabs":
      return <TabsVisual items={visual.items} />;
    case "code":
      return <CodeBlock language={visual.language} code={visual.code} />;
    case "bullets":
      return <BulletsVisual items={visual.items} />;
    case "none":
      return null;
  }
}

function SectionBlock({ section }: { section: LessonSection }) {
  return (
    <section className="mt-8">
      <h2 className="t-heading mb-2">{section.heading}</h2>
      <div className="lesson-prose">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {section.body_markdown}
        </ReactMarkdown>
      </div>
      <div className="mt-4">
        <SectionVisualBlock visual={section.visual} />
      </div>
    </section>
  );
}

export function LessonExperience({
  lesson,
  completed,
}: {
  lesson: PublicLesson;
  completed: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bodyWords =
    lesson.sections.length > 0
      ? lesson.sections.reduce(
          (total, section) => total + wordCount(section.body_markdown),
          0,
        )
      : wordCount(lesson.contentMarkdown);
  const minutes = Math.max(2, Math.round(bodyWords / 220));

  async function markComplete() {
    if (done || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/lessons/${lesson.id}/complete`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Could not save.");
      setDone(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article>
      <header>
        <p className="t-label">{minutes} min read</p>
        <h1 className="t-title mt-2 text-balance">{lesson.title}</h1>
        {lesson.promise && (
          <p className="t-body mt-3 max-w-prose">{lesson.promise}</p>
        )}
      </header>

      {lesson.objectives.length > 0 && (
        <ul className="mt-6 space-y-1.5 border-l border-line pl-4">
          {lesson.objectives.map((objective) => (
            <li key={objective} className="t-small">
              {objective}
            </li>
          ))}
        </ul>
      )}

      {lesson.coreConcepts.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-1.5">
          {lesson.coreConcepts.map((concept) => (
            <Badge key={concept.id} tone="neutral">
              {concept.title}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-4">
        {lesson.sections.length > 0 ? (
          lesson.sections.map((section, index) => (
            <SectionBlock key={`${section.heading}-${index}`} section={section} />
          ))
        ) : (
          <div className="lesson-prose mt-8">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {lesson.contentMarkdown}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {lesson.assignment && (
        <div className="mt-10 rounded-xl border border-line bg-surface p-4">
          <p className="t-label">Try this</p>
          <p className="t-small mt-1.5 text-ink">{lesson.assignment}</p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          onClick={markComplete}
          disabled={done || busy}
        >
          {busy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving
            </>
          ) : done ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
              Completed
            </>
          ) : (
            "Mark complete"
          )}
        </Button>
        {error && <span className="t-small text-danger">{error}</span>}
      </div>
    </article>
  );
}
