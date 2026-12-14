import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import {
  getAttemptSummaryByLesson,
  getFinalQuizQuestions,
  getLesson,
  getNextLesson,
  getOrderedLessons,
  getQuestions,
  getSubtopics,
  getTopic,
} from "@/db/queries";
import { toPublicLesson } from "@/quiz/serialize";
import { parseAnalysis } from "@/api/topic-view";
import { recordEvent } from "@/db/events";
import { button } from "@/ui/components/button";
import { EmptyState } from "@/ui/components/empty-state";
import { LessonExperience } from "@/ui/lesson-experience";
import { ThemeToggle } from "@/ui/theme-toggle";
import { LessonNav, type NavLesson, type NavUnit } from "@/ui/lesson-nav";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; lessonId: string }> };

function CourseHeader({
  topicId,
  topicPrompt,
  position,
  total,
}: {
  topicId: string;
  topicPrompt: string;
  position: number | null;
  total: number | null;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="container-wide flex items-center gap-3 py-3">
        <Link
          href={`/topics/${topicId}`}
          className="focus-ring group flex min-w-0 items-center gap-2 text-[13px] text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">{topicPrompt}</span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          {position !== null && total !== null && (
            <span className="text-[11px] tabular-nums text-faint">
              {position}/{total}
            </span>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export default async function LessonPage({ params }: Params) {
  const { id, lessonId } = await params;
  const topic = getTopic(id);
  if (!topic) notFound();
  const lesson = getLesson(lessonId);
  if (!lesson || lesson.topicId !== topic.id) notFound();

  recordEvent("lesson.opened", { topicId: topic.id, lessonId: lesson.id });

  const ordered = getOrderedLessons(topic.id);
  const index = ordered.findIndex((candidate) => candidate.id === lesson.id);

  if (!lesson.contentMd) {
    return (
      <>
        <CourseHeader
          topicId={topic.id}
          topicPrompt={topic.prompt}
          position={index + 1}
          total={ordered.length}
        />
        <main className="container-page py-16">
          <EmptyState
            icon={BookOpen}
            title="Lesson not ready"
            description={`Status: ${lesson.status}.`}
            action={
              <Link href={`/topics/${topic.id}`} className={button({ variant: "secondary" })}>
                Course overview
              </Link>
            }
          />
        </main>
      </>
    );
  }

  const questionRows = getQuestions(lesson.id);
  const payload = toPublicLesson(
    lesson,
    questionRows,
    parseAnalysis(topic)?.concepts ?? [],
  );
  const subtopics = getSubtopics(topic.id);
  const attemptSummary = getAttemptSummaryByLesson(topic.id);
  const next = getNextLesson(topic.id, lesson.id);

  const navLesson = (candidate: (typeof ordered)[number], label: string): NavLesson => {
    const attempt = attemptSummary.get(candidate.id);
    return {
      id: candidate.id,
      title: candidate.title,
      label,
      status: candidate.status,
      completed: Boolean(candidate.completedAt) || (attempt?.attempts ?? 0) > 0,
      attempts: attempt?.attempts ?? 0,
      bestScore: attempt?.bestScore ?? null,
      total: attempt?.total ?? null,
    };
  };

  const quizQuestions = getFinalQuizQuestions(topic.id);
  const completed = (candidate: (typeof ordered)[number]) => {
    const attempt = attemptSummary.get(candidate.id);
    return Boolean(candidate.completedAt) || (attempt?.attempts ?? 0) > 0;
  };

  const units: NavUnit[] =
    subtopics.length > 0
      ? subtopics.map((subtopic, unitIndex) => ({
          id: subtopic.id,
          title: subtopic.title,
          lessons: ordered
            .filter((candidate) => candidate.subtopicId === subtopic.id)
            .map((candidate) =>
              navLesson(candidate, `${unitIndex + 1}.${candidate.position + 1}`),
            ),
        }))
      : [
          {
            id: null,
            title: null,
            lessons: ordered.map((candidate) =>
              navLesson(candidate, `${candidate.position + 1}`),
            ),
          },
        ];

  const done = ordered.filter(completed).length;
  const nextReady = next && (next.status === "ready" || next.contentMd);

  return (
    <>
      <CourseHeader
        topicId={topic.id}
        topicPrompt={topic.prompt}
        position={index + 1}
        total={ordered.length}
      />

      <main className="container-wide py-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-20">
              <LessonNav
                topicId={topic.id}
                units={units}
                currentLessonId={lesson.id}
                done={done}
                total={ordered.length}
              />
            </div>
          </aside>

          <div className="mx-auto w-full min-w-0 max-w-[40rem]">
            <details className="mb-6 rounded-lg border border-line bg-surface px-3 py-2.5 lg:hidden">
              <summary className="cursor-pointer text-[13px] text-muted">
                Lessons {done}/{ordered.length}
              </summary>
              <div className="mt-3 border-t border-line pt-3">
                <LessonNav
                  topicId={topic.id}
                  units={units}
                  currentLessonId={lesson.id}
                  done={done}
                  total={ordered.length}
                />
              </div>
            </details>

            <LessonExperience
              lesson={payload}
              completed={completed(lesson)}
            />

            <nav className="mt-12 flex items-center justify-between border-t border-line pt-5">
              <Link
                href={`/topics/${topic.id}`}
                className="focus-ring inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" />
                Course
              </Link>
              {nextReady ? (
                <Link
                  href={`/topics/${topic.id}/lessons/${next.id}`}
                  className={button({ size: "md" })}
                >
                  Next lesson
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : next ? (
                <span className="t-small text-faint">Next lesson is still writing.</span>
              ) : quizQuestions.length > 0 ? (
                <Link href={`/topics/${topic.id}/quiz`} className={button({ size: "md" })}>
                  Final quiz
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="t-small text-faint">Course complete</span>
              )}
            </nav>
          </div>
        </div>
      </main>
    </>
  );
}
