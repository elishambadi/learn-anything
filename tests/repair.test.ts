import { describe, expect, it, vi, beforeEach } from "vitest";
import { z } from "zod";

vi.mock("@/ai/client", () => {
  class StructuredOutputError extends Error {
    readonly raw: string | undefined;
    constructor(message: string, raw?: string) {
      super(message);
      this.name = "StructuredOutputError";
      this.raw = raw;
    }
  }
  return { StructuredOutputError, callStructured: vi.fn() };
});

import { StructuredOutputError, callStructured } from "@/ai/client";
import { callWithRepair, type RepairOptions } from "@/ai/repair";
import { isGroundingLintError } from "@/quiz/lint";

const schema = z.object({ text: z.string() });
const data = { text: "a lesson" };

const GROUNDING = "Q4 (order): item \"First step\" is not stated in the lesson text.";
const SHAPE = "The lesson must have 2-3 sections.";

function options(check: (value: { text: string }) => string[]): RepairOptions<
  typeof schema
> {
  return {
    purpose: "lesson",
    promptVersion: "test",
    schema,
    system: "system",
    user: "user",
    check,
    stopWhen: (errors) => errors.every(isGroundingLintError),
    maxRepairs: 2,
  };
}

function reply() {
  return {
    data,
    raw: JSON.stringify(data),
    model: "test-model",
    usage: {
      inputTokens: 1,
      outputTokens: 1,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    },
  };
}

describe("callWithRepair", () => {
  beforeEach(() => {
    vi.mocked(callStructured).mockReset();
    vi.mocked(callStructured).mockResolvedValue(reply());
  });

  it("pays for exactly one repair when only grounding problems remain", async () => {
    const result = await callWithRepair(options(() => [GROUNDING]));

    expect(callStructured).toHaveBeenCalledTimes(2);
    expect(result.data).toEqual(data);
  });

  it("keeps repairing structural problems, then fails instead of accepting", async () => {
    await expect(callWithRepair(options(() => [SHAPE]))).rejects.toBeInstanceOf(
      StructuredOutputError,
    );

    // First call plus two repairs, then give up: a broken shape is never
    // silently stored as a lesson.
    expect(callStructured).toHaveBeenCalledTimes(3);
  });

  it("stops immediately when the output is clean", async () => {
    const result = await callWithRepair(options(() => []));

    expect(callStructured).toHaveBeenCalledTimes(1);
    expect(result.data).toEqual(data);
  });
});
