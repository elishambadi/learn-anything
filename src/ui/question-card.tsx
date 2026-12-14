"use client";

import { ArrowDown, ArrowUp, Check, CheckCircle2, XCircle } from "lucide-react";
import type { PublicQuestion } from "@/quiz/serialize";
import { cn } from "@/ui/utils";

export type QuestionResult = {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: unknown;
  explanation: string;
};

const TYPE_LABEL: Record<PublicQuestion["type"], string> = {
  true_false: "True or false",
  radio: "Single choice",
  multi: "Select all",
  order: "Reorder",
};

function correctIds(question: PublicQuestion, answer: unknown): string[] {
  if (question.type === "true_false") {
    return [(answer as { value?: boolean })?.value ? "true" : "false"];
  }
  if (question.type === "radio") {
    const id = (answer as { optionId?: string })?.optionId;
    return id ? [id] : [];
  }
  if (question.type === "multi") {
    return (answer as { optionIds?: string[] })?.optionIds ?? [];
  }
  return (answer as { itemIds?: string[] })?.itemIds ?? [];
}

function answerText(question: PublicQuestion, answer: unknown): string {
  const ids = correctIds(question, answer);
  const text = (id: string) =>
    question.options.find((option) => option.id === id)?.text ??
    (id === "true" ? "True" : id === "false" ? "False" : id);
  return ids.map(text).join(question.type === "order" ? " → " : " · ");
}

export function isAnswered(question: PublicQuestion, response: unknown): boolean {
  if (question.type === "true_false") return typeof response === "boolean";
  if (question.type === "radio") return typeof response === "string";
  if (question.type === "multi")
    return Array.isArray(response) && response.length > 0;
  return Array.isArray(response) && response.length === question.options.length;
}

export function QuestionCard({
  question,
  index,
  response,
  onResponse,
  result,
  disabled,
}: {
  question: PublicQuestion;
  index: number;
  response: unknown;
  onResponse: (value: unknown) => void;
  result: QuestionResult | undefined;
  disabled: boolean;
}) {
  const correct = result ? correctIds(question, result.correctAnswer) : [];

  function toggleMulti(optionId: string) {
    const current = Array.isArray(response) ? (response as string[]) : [];
    onResponse(
      current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId],
    );
  }

  function moveOrder(optionId: string, delta: number) {
    const current = Array.isArray(response)
      ? [...(response as string[])]
      : question.options.map((option) => option.id);
    const position = current.indexOf(optionId);
    const next = position + delta;
    if (position === -1 || next < 0 || next >= current.length) return;
    [current[position], current[next]] = [current[next], current[position]];
    onResponse(current);
  }

  function optionTone(optionId: string) {
    if (!result) return "";
    if (correct.includes(optionId)) return "border-ok/40 bg-ok-soft";
    const selected = Array.isArray(response)
      ? (response as string[]).includes(optionId)
      : response === optionId;
    if (selected) return "border-danger/40 bg-danger-soft";
    return "opacity-60";
  }

  return (
    <article className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] text-faint">{index + 1}</span>
        <span className="t-label">{TYPE_LABEL[question.type]}</span>
        <span className="t-label">· {question.difficulty}</span>
        {result && (
          <span
            className={cn(
              "ml-auto inline-flex items-center gap-1 text-[11px] font-medium",
              result.isCorrect ? "text-ok" : "text-danger",
            )}
          >
            {result.isCorrect ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            {result.isCorrect ? "Correct" : "Incorrect"}
          </span>
        )}
      </div>

      <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-ink text-pretty">
        {question.prompt}
      </p>

      <div className="mt-4">
        {question.type === "true_false" && (
          <div className="grid grid-cols-2 gap-2">
            {[true, false].map((value) => {
              const selected = response === value;
              const id = String(value);
              const tone = result
                ? correct.includes(id)
                  ? "border-ok/40 bg-ok-soft"
                  : selected
                    ? "border-danger/40 bg-danger-soft"
                    : "opacity-60"
                : "";
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onResponse(value)}
                  aria-pressed={selected}
                  className={cn(
                    "focus-ring rounded-lg border px-4 py-2.5 text-sm transition-colors",
                    "border-line text-muted hover:border-line-strong hover:text-ink",
                    selected && !result && "border-accent-line bg-accent-soft text-ink",
                    tone,
                  )}
                >
                  {value ? "True" : "False"}
                </button>
              );
            })}
          </div>
        )}

        {(question.type === "radio" || question.type === "multi") && (
          <div className="space-y-2">
            {question.options.map((option) => {
              const selected =
                question.type === "radio"
                  ? response === option.id
                  : Array.isArray(response) &&
                    (response as string[]).includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    question.type === "radio"
                      ? onResponse(option.id)
                      : toggleMulti(option.id)
                  }
                  aria-pressed={selected}
                  className={cn(
                    "focus-ring flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm leading-relaxed transition-colors",
                    "border-line text-muted hover:border-line-strong hover:text-ink",
                    selected && !result && "border-accent-line bg-accent-soft text-ink",
                    optionTone(option.id),
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border",
                      question.type === "radio" ? "rounded-full" : "rounded",
                      selected ? "border-accent bg-accent" : "border-line-strong",
                    )}
                  >
                    {selected && <Check className="h-3 w-3 text-accent-ink" />}
                  </span>
                  <span className="min-w-0">{option.text}</span>
                </button>
              );
            })}
          </div>
        )}

        {question.type === "order" && (
          <div className="space-y-1.5">
            {(Array.isArray(response)
              ? (response as string[])
              : question.options.map((option) => option.id)
            ).map((id, position, list) => {
              const option = question.options.find(
                (candidate) => candidate.id === id,
              );
              return (
                <div
                  key={id}
                  className="flex items-center gap-2.5 rounded-lg border border-line bg-raised px-3 py-2"
                >
                  <span className="w-4 text-[11px] tabular-nums text-faint">
                    {position + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-[13px] text-ink">
                    {option?.text ?? id}
                  </span>
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      disabled={disabled || position === 0}
                      onClick={() => moveOrder(id, -1)}
                      className="focus-ring rounded p-1 text-faint transition-colors hover:text-ink disabled:opacity-25"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || position === list.length - 1}
                      onClick={() => moveOrder(id, 1)}
                      className="focus-ring rounded p-1 text-faint transition-colors hover:text-ink disabled:opacity-25"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {result && (
        <div className="mt-3.5 border-t border-line pt-3">
          {!result.isCorrect && (
            <p className="t-small text-ink">
              Answer: {answerText(question, result.correctAnswer)}
            </p>
          )}
          <p className="t-small mt-1">{result.explanation}</p>
        </div>
      )}
    </article>
  );
}
