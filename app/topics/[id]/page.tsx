import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
} from "lucide-react";
import {
  getAttemptSummaryByLesson,
  getFinalQuizQuestions,
  getOrderedLessons,
  getSubtopics,
  getTopic,
} from "@/db/queries";
import { parseAnalysis, topicProgress } from "@/api/topic-view";
import { getActiveAwardForTopic } from "@/badges/award";
import type { LessonRow } from "@/db/schema";
import { Badge } from "@/ui/components/badge";
import { button } from "@/ui/components/button";
import { Card } from "@/ui/components/card";
import { PageHeader } from "@/ui/components/page-header";
import { StatusBadge } from "@/ui/components/status-badge";
import { ProgressPanel } from "@/ui/progress-panel";
import { DeleteButton, RetryButton } from "@/ui/topic-actions";
import { ConceptGrid } from "@/ui/concept-grid";
import { ThemeToggle } from "@/ui/theme-toggle";
import { cn } from "@/ui/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function LessonRowItem({
  lesson,
  label,
  completed,
  score,
}: {
  lesson: LessonRow;
  label: string;
  completed: boolean;
  score: { best: number; total: number } | null;
}) {
  const ready = lesson.status === "ready";

  const content = (
    <div className="flex items-center gap-3 px-4 py-3">
      {completed ? (
        <CircleCheck className="h-4 w-4 shrink-0 text-ok" />
      ) : lesson.status === "failed" ? (
        <AlertTriangle className="h-4 w-4 shrink-0 text-danger" />
      ) : (
        <Circle
          className={cn(
            "h-4 w-4 shrink-0",
            ready ? "text-line-strong" : "text-line",
          )}
        />
      )}
      <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-faint">
        {label}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          ready ? "text-ink" : "text-faint",
        )}
      >
        {lesson.title}
      </span>
      {lesson.status === "failed" && (
        <span className="t-label text-danger">failed</span>
      )}
      {lesson.status === "generating" && (
        <span className="t-label text-accent">writing</span>
      )}
      {ready && score && (
        <span className="text-[11px] tabular-nums text-faint">
          {score.best}/{score.total}
        </span>
      )}
    </div>
  );

  if (!ready) return content;
  return (
    <Link
      href={`/topics/${lesson.topicId}/lessons/${lesson.id}`}
      className="focus-ring block transition-colors hover:bg-raised"
    >
      {content}
    </Link>
  );
}

export default async function TopicPage({ params }: Params) {
  const { id } = await params;
  const topic = getTopic(id);
  if (!topic) notFound();

  const subtopics = getSubtopics(id);
  const lessons = getOrderedLessons(id);
  const attemptSummary = getAttemptSummaryByLesson(id);
  const progress = topicProgress(topic);
  const analysis = parseAnalysis(topic);
  const quizQuestions = getFinalQuizQuestions(id);
  const award = getActiveAwardForTopic(id);
  const active = topic.status === "queued" || topic.status === "generating";
  const needsRetry = topic.status === "partial" || topic.status === "failed";

  const isDone = (lesson: LessonRow) =>
    Boolean(lesson.completedAt) ||
    (attemptSummary.get(lesson.id)?.attempts ?? 0) > 0;
  const done = lessons.filter(isDone).length;
  const nextLesson = lessons.find((lesson) => !isDone(lesson)) ?? lessons[0];

  const groups =
    subtopics.length > 0
      ? subtopics.map((subtopic, index) => ({
          id: subtopic.id,
          title: subtopic.title,
          summary: subtopic.summary,
          index,
          lessons: lessons.filter((lesson) => lesson.subtopicId === subtopic.id),
        }))
      : [{ id: null, title: null, summary: null, index: 0, lessons }];

  return (
    <main className="container-page py-10 sm:py-14">
      <PageHeader
        back={{ href: "/", label: "Courses" }}
        title={topic.prompt}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={topic.mode === "deep" ? "accent" : "neutral"}>
              {topic.mode === "deep" ? "Deep" : "Normal"}
            </Badge>
            <StatusBadge status={topic.status} />
            <span aria-hidden>·</span>
            <span className="tabular-nums">
              {done}/{lessons.length} done
            </span>
          </span>
        }
        actions={
          <>
            <ThemeToggle />
            <DeleteButton topicId={topic.id} />
          </>
        }
      />

      {active && (
        <div className="mt-6">
          <ProgressPanel topicId={topic.id} initial={progress} />
        </div>
      )}

      {needsRetry && (
        <Card className="mt-6 flex flex-col gap-3 border-warn/25 bg-warn-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">
                {topic.status === "partial"
                  ? "Some lessons failed"
                  : "Generation stopped"}
              </p>
              {topic.error && (
                <p className="t-small mt-1 line-clamp-2 text-warn">
                  {topic.error}
                </p>
              )}
            </div>
          </div>
          <RetryButton topicId={topic.id} />
        </Card>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {nextLesson && (
          <Link
            href={`/topics/${topic.id}/lessons/${nextLesson.id}`}
            className={button({ size: "lg" })}
          >
            {done === 0 ? "Start" : done >= lessons.length ? "Review" : "Continue"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        {topic.status === "ready" && quizQuestions.length > 0 && (
          <Link
            href={`/topics/${topic.id}/quiz`}
            className={button({ variant: "secondary", size: "lg" })}
          >
            Final quiz
            <span className="text-faint">{quizQuestions.length}</span>
          </Link>
        )}
        {award && (
          <Link
            href={`/badges/${award.id}`}
            className={button({ variant: "ghost", size: "lg" })}
          >
            <Award className="h-4 w-4 text-ok" />
            Badge
          </Link>
        )}
      </div>

      {analysis && (analysis.summary || analysis.objectives.length > 0) && (
        <details className="group mt-8 rounded-xl border border-line bg-surface">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-medium text-ink">
              <BookOpen className="h-4 w-4 text-faint" />
              About this course
            </span>
            <ChevronDown className="h-4 w-4 text-faint transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line px-4 py-4">
            {analysis.summary && (
              <p className="t-small max-w-prose">{analysis.summary}</p>
            )}
            {analysis.audience && (
              <p className="t-small mt-3 text-faint">For {analysis.audience}</p>
            )}
            {analysis.objectives.length > 0 && (
              <ul className="mt-4 space-y-2">
                {analysis.objectives.map((objective) => (
                  <li
                    key={objective}
                    className="flex gap-2.5 text-[13px] leading-relaxed text-muted"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="min-w-0">{objective}</span>
                  </li>
                ))}
              </ul>
            )}
            {analysis.notable_people.length > 0 && (
              <div className="mt-5">
                <p className="t-label mb-1.5">People</p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.notable_people.map((person) => (
                    <Badge key={person.name} tone="neutral" title={person.contribution}>
                      {person.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {analysis.concepts.length > 0 && (
              <div className="mt-5">
                <ConceptGrid
                  concepts={analysis.concepts}
                  title="Concepts"
                  compact
                />
              </div>
            )}
          </div>
        </details>
      )}

      <section className="mt-10">
        <h2 className="t-heading mb-3">
          {subtopics.length > 0 ? "Curriculum" : "Lessons"}
        </h2>

        {lessons.length === 0 && !active ? (
          <Card className="px-6 py-8 text-center">
            <p className="t-small">No lessons yet.</p>
          </Card>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <div key={group.id ?? "course"}>
                {group.title && (
                  <div className="mb-2 flex items-start gap-3 px-1">
                    <span className="mt-0.5 font-mono text-[11px] text-faint">
                      {String(group.index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-medium text-ink">
                        {group.title}
                      </h3>
                      {group.summary && (
                        <p className="t-small mt-0.5">{group.summary}</p>
                      )}
                    </div>
                  </div>
                )}
                <Card className="divide-y divide-line overflow-hidden">
                  {group.lessons.map((lesson) => {
                    const summary = attemptSummary.get(lesson.id);
                    return (
                      <LessonRowItem
                        key={lesson.id}
                        lesson={lesson}
                        label={
                          subtopics.length > 0
                            ? `${group.index + 1}.${lesson.position + 1}`
                            : `${lesson.position + 1}`
                        }
                        completed={isDone(lesson)}
                        score={
                          summary && summary.attempts > 0
                            ? { best: summary.bestScore, total: summary.total }
                            : null
                        }
                      />
                    );
                  })}
                </Card>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
