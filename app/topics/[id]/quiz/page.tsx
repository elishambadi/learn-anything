import { notFound } from "next/navigation";
import { getFinalQuizQuestions, getFinalQuizSummary, getTopic } from "@/db/queries";
import { toPublicQuestion } from "@/quiz/serialize";
import { EmptyState } from "@/ui/components/empty-state";
import { PageHeader } from "@/ui/components/page-header";
import { FinalQuiz } from "@/ui/final-quiz";
import { ThemeToggle } from "@/ui/theme-toggle";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function QuizPage({ params }: Params) {
  const { id } = await params;
  const topic = getTopic(id);
  if (!topic) notFound();

  const items = getFinalQuizQuestions(id);
  const questions = items.map((item) => toPublicQuestion(item.question));
  const summary = getFinalQuizSummary(id);

  return (
    <main className="container-page py-10 sm:py-14">
      <PageHeader
        back={{ href: `/topics/${topic.id}`, label: topic.prompt }}
        title="Final quiz"
        meta={
          <span className="flex items-center gap-2">
            <span className="tabular-nums">{questions.length} questions</span>
            {summary &&
              summary.attempts > 0 &&
              summary.bestScore !== null &&
              summary.bestTotal !== null && (
                <>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">
                    best {summary.bestScore}/{summary.bestTotal}
                  </span>
                </>
              )}
          </span>
        }
        actions={<ThemeToggle />}
      />

      <div className="mt-8">
        {questions.length === 0 ? (
          <EmptyState title="No quiz for this course" />
        ) : (
          <FinalQuiz topicId={topic.id} questions={questions} />
        )}
      </div>
    </main>
  );
}
