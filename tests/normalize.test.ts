import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema } from "@/ai/schemas";
import { normalizeLessonDraft } from "@/ai/normalize";

const fixture = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "tests/fixtures/lesson-valid.json"), "utf8"),
) as Record<string, unknown>;

/**
 * Recorded from a real deep-mode run: Haiku JSON-encoded `sections` as a
 * string, the schema rejected the lesson, and two repairs repeated the same
 * mistake, so a perfectly good lesson was lost. The normalizer recovers it.
 */
describe("normalizeLessonDraft", () => {
  it("recovers sections emitted as a JSON string", () => {
    const draft = { ...fixture, sections: JSON.stringify(fixture.sections) };

    expect(() => lessonSchema.parse(draft)).toThrow();
    expect(lessonSchema.parse(normalizeLessonDraft(draft))).toBeTruthy();
  });

  it("recovers a visual emitted as a JSON string", () => {
    const sections = (fixture.sections as Array<Record<string, unknown>>).map(
      (section, index) =>
        index === 0
          ? { ...section, visual: JSON.stringify(section.visual) }
          : section,
    );
    const draft = { ...fixture, sections };

    expect(() => lessonSchema.parse(draft)).toThrow();
    expect(lessonSchema.parse(normalizeLessonDraft(draft))).toBeTruthy();
  });

  it("leaves ordinary strings that merely start with a brace alone", () => {
    const sections = (fixture.sections as Array<Record<string, unknown>>).map(
      (section, index) =>
        index === 0
          ? {
              ...section,
              visual: {
                kind: "code",
                language: "json",
                code: '{"event": "user_registered"}',
              },
            }
          : section,
    );
    const draft = { ...fixture, sections };
    const normalized = normalizeLessonDraft(draft) as {
      sections: Array<{ visual: { code?: string } }>;
    };
    const code = normalized.sections
      .map((section) => section.visual.code)
      .find((value) => value != null);
    expect(code).toBe('{"event": "user_registered"}');
  });

  it("truncates extra focus concepts instead of failing the lesson", () => {
    const draft = {
      ...fixture,
      focus_concept_ids: ["a", "b", "c", "d", "e"],
    };
    expect(() => lessonSchema.parse(draft)).toThrow();
    const normalized = lessonSchema.parse(normalizeLessonDraft(draft));
    expect(normalized.focus_concept_ids).toHaveLength(3);
  });

  it("passes non-objects through untouched", () => {
    expect(normalizeLessonDraft(null)).toBeNull();
    expect(normalizeLessonDraft("nope")).toBe("nope");
  });
});
