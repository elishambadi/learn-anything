"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Progress } from "@/ui/components/progress";
import { cn } from "@/ui/utils";

type ProgressPayload = {
  id: string;
  status: "queued" | "generating" | "ready" | "partial" | "failed";
  stage: "queued" | "analyze" | "decompose" | "outline" | "lessons" | "done";
  error: string | null;
  lessons: { done: number; failed: number; total: number };
  units: Array<{
    id: string | null;
    title: string;
    status: string;
    done: number;
    total: number;
  }>;
  lessonStates: Array<{
    id: string;
    title: string;
    status: "pending" | "generating" | "ready" | "failed";
    subtopicId: string | null;
  }>;
};

const STAGE: Record<ProgressPayload["stage"], string> = {
  queued: "Queued",
  analyze: "Reading the topic",
  decompose: "Planning sections",
  outline: "Outlining lessons",
  lessons: "Writing lessons",
  done: "Done",
};

export function ProgressPanel({
  topicId,
  initial,
}: {
  topicId: string;
  initial: ProgressPayload;
}) {
  const [progress, setProgress] = useState(initial);
  const router = useRouter();
  const terminal =
    progress.status === "ready" ||
    progress.status === "partial" ||
    progress.status === "failed";

  useEffect(() => {
    if (terminal) return;
    let stopped = false;

    async function poll() {
      try {
        const response = await fetch(`/api/topics/${topicId}/progress`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as ProgressPayload;
        if (stopped) return;
        setProgress(data);
        if (
          data.status === "ready" ||
          data.status === "partial" ||
          data.status === "failed"
        ) {
          router.refresh();
        }
      } catch {
        // Transient polling failure; the next tick retries.
      }
    }

    const timer = setInterval(poll, 2000);
    void poll();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [topicId, terminal, router]);

  const percent =
    progress.lessons.total > 0
      ? (progress.lessons.done / progress.lessons.total) * 100
      : 0;

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-ink">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          {STAGE[progress.stage]}
        </div>
        <span className="text-[11px] tabular-nums text-faint">
          {progress.lessons.total > 0
            ? `${progress.lessons.done}/${progress.lessons.total}`
            : "preparing"}
        </span>
      </div>

      <Progress
        value={percent}
        indeterminate={progress.lessons.total === 0}
        className="mt-3"
      />

      {progress.lessonStates.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {progress.lessonStates.map((lesson) => (
            <span
              key={lesson.id}
              title={`${lesson.title} · ${lesson.status}`}
              className={cn(
                "h-1.5 w-5 rounded-full",
                lesson.status === "ready"
                  ? "bg-ok"
                  : lesson.status === "failed"
                    ? "bg-danger"
                    : lesson.status === "generating"
                      ? "animate-pulse bg-accent"
                      : "bg-line",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
