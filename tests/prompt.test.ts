import { describe, expect, it } from "vitest";
import { LIMITS } from "@/ai/limits";
import { buildLessonPrompt, LESSON_VERSION } from "@/ai/prompts/lesson";
import type { AnalyzeResult } from "@/ai/schemas";

const analysis: AnalyzeResult = {
  summary:
    "A short course about how events let services work independently without blocking the caller.",
  audience: "Developers who know request-response services.",
  objectives: [
    "Explain what an event records",
    "Choose a delivery mechanism",
    "Describe eventual consistency",
  ],
  concepts: [
    {
      id: "events",
      title: "Events",
      description: "A record of something that already happened.",
      icon: "zap",
    },
  ],
  notable_people: [
    {
      name: "Martin Fowler",
      contribution: "Popularised event-driven integration patterns.",
    },
  ],
  suggested_lesson_count: 5,
};

/**
 * The prompt and the validator used to disagree about the same numbers, which
 * turned the quality gate into a repair loop. This test keeps them joined.
 */
describe("lesson prompt", () => {
  const prompt = buildLessonPrompt({
    prompt: "Event-driven architecture",
    mode: "normal",
    analysis,
    unit: {
      title: "Events",
      summary: "What an event records.",
      objectives: ["Explain what an event records"],
    },
    unitIndex: 0,
    unitCount: 1,
    outline: [],
    lessonIndex: 0,
    lessonCount: 4,
    title: "What an event records",
    objectives: ["Explain what an event records"],
    hasSequence: false,
  });
  const text = prompt.system.map((block) => block.text).join("\n");

  it("states every word and character cap the linter enforces", () => {
    expect(text).toContain(
      `${LIMITS.bodyWords.min}-${LIMITS.bodyWords.max} words`,
    );
    expect(text).toContain(
      `${LIMITS.lessonWords.min}-${LIMITS.lessonWords.max} words`,
    );
    expect(text).toContain(`under ${LIMITS.sectionBody.maxChars} characters`);
    expect(text).toContain(`under ${LIMITS.promise.maxChars} characters`);
    expect(text).toContain(`under ${LIMITS.assignment.maxChars} characters`);
    expect(text).toContain(`under ${LIMITS.explanation.maxChars} characters`);
    expect(text).toContain(`under ${LIMITS.questionStem.maxChars} characters`);
    expect(text).toContain(`under ${LIMITS.option.maxChars}`);
  });

  it("is versioned so llm_calls can separate prompt generations", () => {
    expect(LESSON_VERSION).toMatch(/^lesson\.v\d+$/);
  });
});
