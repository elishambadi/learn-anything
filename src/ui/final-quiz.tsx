"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Loader2, RotateCcw } from "lucide-react";
import type { PublicQuestion } from "@/quiz/serialize";
import { Button, button } from "@/ui/components/button";
import { Progress } from "@/ui/components/progress";
import {
  QuestionCard,
  isAnswered,
  type QuestionResult,
} from "@/ui/question-card";

type SubmitResult = {
  score: number;
  total: number;
  results: QuestionResult[];
  badge?: { id: string; expiresAt: string } | null;
};

export function FinalQuiz({
  topicId,
  questions,
}: {
  topicId: string;
  questions: PublicQuestion[];
}) {
  const router = useRouter();
  const [responses, setResponses] = useState<Record<string, unknown>>(() => {
    const initial: Record<string, unknown> = {};
    for (const question of questions) {
      if (question.type === "order") {
        initial[question.id] = question.options.map((option) => option.id);
      }
    }
    return initial;
  });
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answered = useMemo(
    () =>
      questions.filter((question) => isAnswered(question, responses[question.id]))
        .length,
    [questions, responses],
  );
  const allAnswered = answered === questions.length;
  const resultById = useMemo(
    () => new Map((result?.results ?? []).map((item) => [item.questionId, item])),
    [result],
  );

  function setResponse(questionId: string, value: unknown) {
    setResponses((current) => ({ ...current, [questionId]: value }));
  }

  async function submit() {
    if (!allAnswered || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/topics/${topicId}/quiz/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responses }),
      });
      const data = (await response.json().catch(() => ({}))) as
        | SubmitResult
        | { error?: string };
      if (!response.ok || !("score" in data)) {
        throw new Error(("error" in data && data.error) || "Could not submit.");
      }
      setResult(data);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    const initial: Record<string, unknown> = {};
    for (const question of questions) {
      if (question.type === "order") {
        initial[question.id] = question.options.map((option) => option.id);
      }
    }
    setResponses(initial);
    setResult(null);
    setError(null);
  }

  return (
    <div>
      {result?.badge && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-accent-line bg-accent-soft p-4">
          <Award className="h-4 w-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink">Badge earned</p>
            <p className="t-small">
              Valid until{" "}
              {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
                new Date(result.badge.expiresAt),
              )}
            </p>
          </div>
          <Link
            href={`/badges/${result.badge.id}`}
            className={button({ variant: "secondary", size: "sm" })}
          >
            View badge
          </Link>
        </div>
      )}

      {result ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
          <div className="flex items-baseline gap-3">
            <span className="t-label">Score</span>
            <span className="text-2xl font-semibold tabular-nums text-ink">
              {result.score}
              <span className="text-base font-normal text-faint">
                {" "}
                / {result.total}
              </span>
            </span>
            <span className="text-[11px] tabular-nums text-faint">
              {Math.round((result.score / result.total) * 100)}%
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Try again
          </Button>
        </div>
      ) : null}

      <div className="space-y-3">
        {questions.map((question, index) => (
          <QuestionCard
            key={question.id}
            question={question}
            index={index}
            response={responses[question.id]}
            onResponse={(value) => setResponse(question.id, value)}
            result={resultById.get(question.id)}
            disabled={!!result}
          />
        ))}
      </div>

      {error && <p className="t-small mt-4 text-danger">{error}</p>}

      {!result && (
        <div className="sticky bottom-0 z-20 mt-6 border-t border-line bg-canvas/90 py-3 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] tabular-nums text-faint">
                {answered}/{questions.length} answered
              </p>
              <Progress
                value={(answered / Math.max(1, questions.length)) * 100}
                className="mt-1.5 w-40"
              />
            </div>
            <Button onClick={submit} disabled={!allAnswered || busy}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Grading
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
