/**
 * Seed a ready-made deep course so the read/grade UI can be exercised without
 * spending model tokens. Run with: pnpm tsx scripts/seed-demo.ts
 *
 * It writes to its own database (data/demo.db by default) so fixture rows never
 * pollute the usage numbers in data/learn.db. Point DATABASE_URL somewhere else
 * only if that path clearly names a demo database.
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { storeQuestions } from "@/quiz/shuffle";
import { lessonSchema } from "@/ai/schemas";
import { sectionsToMarkdown } from "@/quiz/markdown";

const target = process.env.DATABASE_URL ?? "./data/demo.db";
if (!/demo/i.test(target)) {
  console.error(
    `Refusing to seed demo fixtures into "${target}". Demo data belongs in a demo database: unset DATABASE_URL or use one with "demo" in the name.`,
  );
  process.exit(1);
}
process.env.DATABASE_URL = target;

const { db } = await import("@/db/client");
const { lessons, questions, subtopics, topics } = await import("@/db/schema");

const fixture = lessonSchema.parse(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "tests/fixtures/lesson-valid.json"),
      "utf8",
    ),
  ),
);

const courseConcepts = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "tests/fixtures/course-concepts.json"),
    "utf8",
  ),
) as Array<{ id: string; title: string; description: string; icon: string }>;

const focusConcepts = courseConcepts.filter((concept) =>
  fixture.focus_concept_ids.includes(concept.id),
);

const topicId = randomUUID();
const analysis = {
  summary:
    "Event-driven architecture replaces direct calls with events that independent consumers can handle later. The course separates the event model from the practical choices for delivering events.",
  audience:
    "Developers who have built a request-response service and want to understand background work.",
  objectives: [
    "Explain how events decouple a publisher from its consumers",
    "Compare synchronous and event-driven registration flows",
    "Choose between a task, a stateful process, and pub/sub",
  ],
  concepts: courseConcepts,
  notable_people: [
    {
      name: "Martin Fowler",
      contribution:
        "Popularised event-driven integration and described the patterns teams reuse.",
    },
    {
      name: "Gregor Hohpe",
      contribution:
        "Co-authored Enterprise Integration Patterns, the shared vocabulary for messaging systems.",
    },
    {
      name: "Jay Kreps",
      contribution:
        "Built Kafka and argued for the log as the backbone of event-driven systems.",
    },
  ],
  suggested_lesson_count: 4,
};

/**
 * The demo mirrors the shape a real deep course must produce: three ordered
 * subtopics with four lessons each. Seeding two units of one lesson — as an
 * earlier version did — hid deep-mode bugs and made the demo look like evidence
 * that Deep mode under-delivers.
 */
const unitSpecs = [
  {
    title: "Events and independent consumers",
    summary:
      "How an event lets a publisher hand work to consumers without waiting for them.",
    objectives: [
      "Explain what an event records",
      "Describe how consumers subscribe independently",
    ],
    lessonTitles: [
      "Why direct calls couple services",
      "What an event actually records",
      "How a consumer subscribes",
      "When an event is the wrong tool",
    ],
  },
  {
    title: "Choosing a delivery mechanism",
    summary: "When to use a task, a stateful process, or a pub/sub topic.",
    objectives: [
      "Compare background tasks with pub/sub",
      "Explain eventual consistency and idempotency",
    ],
    lessonTitles: [
      "Background tasks versus pub/sub",
      "Making handlers idempotent",
      "Living with eventual consistency",
      "Retries, dead letters, and duplicates",
    ],
  },
  {
    title: "Running events in production",
    summary: "The operational shape of an event system once it is live.",
    objectives: [
      "Describe how a broker stores and redelivers events",
      "Explain what to monitor in an event pipeline",
    ],
    lessonTitles: [
      "What the broker guarantees",
      "Ordering without a global queue",
      "Monitoring an event pipeline",
      "Scaling consumers safely",
    ],
  },
];

db.transaction((tx) => {
  tx.insert(topics)
    .values({
      id: topicId,
      prompt: "Event-Driven Architecture (demo)",
      mode: "deep",
      status: "ready",
      analysisJson: JSON.stringify(analysis),
    })
    .run();

  unitSpecs.forEach((unit, unitIndex) => {
    const subtopicId = randomUUID();
    tx.insert(subtopics)
      .values({
        id: subtopicId,
        topicId,
        position: unitIndex,
        title: unit.title,
        summary: unit.summary,
        objectivesJson: JSON.stringify(unit.objectives),
        status: "ready",
      })
      .run();

    unit.lessonTitles.forEach((title, lessonIndex) => {
      const lessonId = randomUUID();
      tx.insert(lessons)
        .values({
          id: lessonId,
          topicId,
          subtopicId,
          position: lessonIndex,
          title,
          objectivesJson: JSON.stringify(unit.objectives),
          hasSequence: true,
          summary: fixture.promise,
          heroQuery: fixture.hero_image_query,
          coreConceptsJson: JSON.stringify(focusConcepts),
          assignment: fixture.assignment,
          sectionsJson: JSON.stringify(fixture.sections),
          contentMd: sectionsToMarkdown(fixture.sections),
          status: "ready",
          model: "demo-fixture",
          inputTokens: 1200,
          outputTokens: 900,
        })
        .run();

      for (const question of storeQuestions(fixture.questions)) {
        tx.insert(questions)
          .values({ ...question, lessonId })
          .run();
      }
    });
  });
});

console.log(topicId);
