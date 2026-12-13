/**
 * One-page answer to "how is this product doing?".
 *
 * Reads the same database the app writes (data/learn.db by default) and prints
 * the funnel, quality, and spend numbers. Demo fixtures live in their own
 * database, so they cannot flatter these figures.
 *
 *   pnpm stats
 */
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { estimateCostUsd } from "@/ai/client";

type Row = Record<string, number | string | null>;

function all(query: ReturnType<typeof sql>): Row[] {
  return db.all(query) as Row[];
}

function one(query: ReturnType<typeof sql>): Row {
  return all(query)[0] ?? {};
}

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value ?? 0);
}

function usd(value: number): string {
  return value < 0.01 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`;
}

function percent(part: number, total: number): string {
  if (total === 0) return "–";
  return `${Math.round((part / total) * 100)}%`;
}

const courses = one(sql`
  select
    count(*) as total,
    sum(status = 'ready') as ready,
    sum(status = 'partial') as partial,
    sum(status = 'failed') as failed,
    sum(mode = 'deep') as deep
  from topics
`);

const lessonTotals = one(sql`
  select
    count(*) as total,
    sum(status = 'ready') as ready,
    sum(status = 'failed') as failed
  from lessons
`);

const spend = one(sql`
  select
    sum(input_tokens) as input,
    sum(output_tokens) as output,
    sum(cache_read_tokens) as cache_read
  from llm_calls
`);

const totalSpend = estimateCostUsd({
  inputTokens: num(spend.input),
  outputTokens: num(spend.output),
  cacheReadTokens: num(spend.cache_read),
});
const courseCount = num(courses.total);

const funnel = one(sql`
  select
    (select count(distinct topic_id) from events where name = 'lesson.opened') as opened,
    (select count(distinct topic_id) from lessons where completed_at is not null) as finished_lesson,
    (select count(distinct topic_id) from quiz_attempts) as quizzed,
    (select count(distinct topic_id) from quiz_attempts where total > 0 and cast(score as real) / total >= 0.8) as passed
`);

const quiz = one(sql`
  select
    count(*) as attempts,
    avg(case when total > 0 then cast(score as real) / total end) as avg_ratio,
    max(submitted_at) as last_at
  from quiz_attempts
`);

const lessonQuiz = one(sql`
  select
    count(*) as attempts,
    avg(case when total > 0 then cast(score as real) / total end) as avg_ratio,
    max(submitted_at) as last_at
  from attempts
`);

const generation = one(sql`
  select
    sum(purpose = 'lesson' or purpose = 'lesson.repair') as lesson_calls,
    sum(purpose like 'lesson%' and ok = 0) as lesson_failures,
    sum(purpose like '%.repair') as repairs,
    max(created_at) as last_at
  from llm_calls
`);

const lastActivity = Math.max(
  num(generation.last_at),
  num(quiz.last_at),
  num(one(sql`select max(created_at) as at from events`).at),
);

const byVersion = all(sql`
  select
    prompt_version as version,
    sum(purpose not like '%.repair') as calls,
    sum(purpose not like '%.repair' and ok = 0) as failed,
    sum(purpose like '%.repair') as repairs
  from llm_calls
  where purpose like 'lesson%'
  group by prompt_version
  order by prompt_version
`);

const perCourse = all(sql`
  select
    t.prompt,
    t.mode,
    t.status,
    (select count(*) from lessons l where l.topic_id = t.id) as lessons,
    (select count(*) from lessons l where l.topic_id = t.id and l.status = 'ready') as ready,
    (select count(*) from quiz_attempts q where q.topic_id = t.id) as quizzes,
    coalesce((select sum(input_tokens) from llm_calls c where c.topic_id = t.id), 0) as input,
    coalesce((select sum(output_tokens) from llm_calls c where c.topic_id = t.id), 0) as output,
    coalesce((select sum(cache_read_tokens) from llm_calls c where c.topic_id = t.id), 0) as cache_read,
    t.created_at as created_at
  from topics t
  order by t.created_at desc
`);

const lines: string[] = [];
lines.push("Learn Anything — usage");
lines.push("");
lines.push(
  `Courses        ${courseCount} total · ${num(courses.ready)} ready · ${num(courses.partial)} partial · ${num(courses.failed)} failed · ${num(courses.deep)} deep`,
);
lines.push(
  `Lessons        ${num(lessonTotals.ready)} ready · ${num(lessonTotals.failed)} failed of ${num(lessonTotals.total)}`,
);
lines.push(
  `Spend          ${usd(totalSpend)} total · ${courseCount > 0 ? usd(totalSpend / courseCount) : "–"} per course`,
);
lines.push("");
lines.push("Learning funnel (courses)");
lines.push(`  created               ${courseCount}`);
lines.push(`  opened a lesson       ${num(funnel.opened)}`);
lines.push(`  finished a lesson     ${num(funnel.finished_lesson)}`);
lines.push(`  took the final quiz   ${num(funnel.quizzed)}`);
lines.push(`  passed (>= 80%)       ${num(funnel.passed)}`);
lines.push("");
lines.push(
  `Lesson quizzes ${num(lessonQuiz.attempts)} attempts · average ${lessonQuiz.avg_ratio == null ? "–" : percent(num(lessonQuiz.avg_ratio), 1)}`,
);
lines.push(
  `Final quiz     ${num(quiz.attempts)} attempts · average ${quiz.avg_ratio == null ? "–" : percent(num(quiz.avg_ratio), 1)}`,
);
lines.push(
  `Generation     ${num(generation.lesson_calls)} lesson calls · ${num(generation.lesson_failures)} failed (${percent(num(generation.lesson_failures), num(generation.lesson_calls))}) · ${(num(generation.repairs) / Math.max(1, num(lessonTotals.ready))).toFixed(2)} repairs per ready lesson`,
);
lines.push(
  `Last activity  ${lastActivity ? new Date(lastActivity).toLocaleString() : "none"}`,
);
lines.push("");
lines.push("Lesson prompt versions");
for (const row of byVersion) {
  const calls = num(row.calls);
  const failed = num(row.failed);
  lines.push(
    `  ${String(row.version).padEnd(12)} ${String(calls).padStart(4)} first calls · ${String(failed).padStart(3)} failed (${percent(failed, calls)}) · ${String(num(row.repairs)).padStart(3)} repairs`,
  );
}
lines.push("");
lines.push(
  "Course                                              mode    status   lessons  quizzes  spend",
);
for (const row of perCourse) {
  const cost = estimateCostUsd({
    inputTokens: num(row.input),
    outputTokens: num(row.output),
    cacheReadTokens: num(row.cache_read),
  });
  const prompt = String(row.prompt ?? "").slice(0, 48).padEnd(48);
  const mode = String(row.mode).padEnd(6);
  const status = String(row.status).padEnd(7);
  const lessons = `${num(row.ready)}/${num(row.lessons)}`.padEnd(7);
  const quizzes = String(num(row.quizzes)).padEnd(8);
  lines.push(`${prompt}  ${mode}  ${status}  ${lessons}  ${quizzes}  ${usd(cost)}`);
}

console.log(lines.join("\n"));
