import Link from "next/link";
import { ArrowUpRight, BookOpen, User } from "lucide-react";
import { listTopics } from "@/db/queries";
import { CreateTopicForm } from "@/ui/create-topic-form";
import { ThemeToggle } from "@/ui/theme-toggle";
import { Badge } from "@/ui/components/badge";
import { Card } from "@/ui/components/card";
import { EmptyState } from "@/ui/components/empty-state";
import { Progress } from "@/ui/components/progress";
import { StatusBadge } from "@/ui/components/status-badge";

export const dynamic = "force-dynamic";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export default function HomePage() {
  const topics = listTopics();

  return (
    <main className="container-page py-14 sm:py-20">
      <header className="mb-12 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 text-accent" />
          <h1 className="t-title">Learn Anything</h1>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href="/profile"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <User className="h-4 w-4" />
            Profile
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <CreateTopicForm />

      <section className="mt-16">
        <h2 className="t-heading mb-3">Courses</h2>

        {topics.length === 0 ? (
          <EmptyState
            title="No courses yet"
            description="Name a topic above to start one."
          />
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {topics.map((topic) => {
              const percent =
                topic.lessonCount > 0
                  ? (topic.readyCount / topic.lessonCount) * 100
                  : 0;
              const active =
                topic.status === "generating" || topic.status === "queued";

              return (
                <Link
                  key={topic.id}
                  href={`/topics/${topic.id}`}
                  className="focus-ring group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-raised"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-ink">
                        {topic.prompt}
                      </p>
                      <Badge tone={topic.mode === "deep" ? "accent" : "neutral"}>
                        {topic.mode === "deep" ? "Deep" : "Normal"}
                      </Badge>
                    </div>
                    <div className="t-small mt-1 flex items-center gap-2 text-faint">
                      <StatusBadge status={topic.status} />
                      <span aria-hidden>·</span>
                      <span className="tabular-nums">
                        {topic.readyCount}/{topic.lessonCount} lessons
                      </span>
                      <span aria-hidden>·</span>
                      <span>{formatDate(topic.createdAt)}</span>
                    </div>
                    {active && (
                      <Progress
                        value={percent}
                        indeterminate={topic.lessonCount === 0}
                        className="mt-2.5 max-w-56"
                      />
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-ink" />
                </Link>
              );
            })}
          </Card>
        )}
      </section>
    </main>
  );
}
