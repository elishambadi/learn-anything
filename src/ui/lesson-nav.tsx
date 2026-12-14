import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/ui/utils";

export type NavLesson = {
  id: string;
  title: string;
  label: string;
  status: string;
  completed: boolean;
  attempts: number;
  bestScore: number | null;
  total: number | null;
};

export type NavUnit = {
  id: string | null;
  title: string | null;
  lessons: NavLesson[];
};

export function LessonNav({
  topicId,
  units,
  currentLessonId,
  done,
  total,
}: {
  topicId: string;
  units: NavUnit[];
  currentLessonId: string;
  done: number;
  total: number;
}) {
  return (
    <nav aria-label="Course lessons">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="t-heading">Lessons</h2>
        <span className="text-[11px] tabular-nums text-faint">
          {done}/{total}
        </span>
      </div>

      <div className="space-y-5">
        {units.map((unit) => (
          <div key={unit.id ?? "course"}>
            {unit.title && (
              <p className="t-label mb-1.5 truncate">{unit.title}</p>
            )}
            <div className="space-y-px">
              {unit.lessons.map((lesson) => {
                const current = lesson.id === currentLessonId;
                return (
                  <Link
                    key={lesson.id}
                    href={`/topics/${topicId}/lessons/${lesson.id}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "focus-ring flex items-start gap-2 rounded-md px-2 py-1.5 text-[13px] leading-snug transition-colors",
                      current
                        ? "bg-accent-soft text-ink"
                        : "text-muted hover:bg-raised hover:text-ink",
                    )}
                  >
                    {lesson.completed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
                    ) : (
                      <Circle
                        className={cn(
                          "mt-0.5 h-3.5 w-3.5 shrink-0",
                          current ? "text-accent" : "text-line-strong",
                        )}
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="mr-1.5 font-mono text-[10px] text-faint">
                        {lesson.label}
                      </span>
                      {lesson.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
