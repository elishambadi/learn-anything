/**
 * Models occasionally JSON-encode a nested field as a string — usually
 * `sections` or a `visual` — while filling the rest of the object correctly.
 * Zod then rejects the whole lesson, and repairs tend to repeat the same
 * mistake, so a structurally fine lesson dies on a formatting quirk.
 *
 * These traps only look at fields whose contract is an array or an object, so
 * a `code` visual that legitimately contains `{` is never touched.
 */
const LOOKS_LIKE_JSON = /^\s*[[{]/;

function parseIfJsonString(value: unknown): unknown {
  if (typeof value !== "string" || !LOOKS_LIKE_JSON.test(value)) return value;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null ? parsed : value;
  } catch {
    return value;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function normalizeLessonDraft(raw: unknown): unknown {
  const draft = asRecord(raw);
  if (!draft) return raw;

  const normalized: Record<string, unknown> = { ...draft };
  for (const key of ["sections", "questions", "focus_concept_ids"]) {
    normalized[key] = parseIfJsonString(normalized[key]);
  }

  if (
    Array.isArray(normalized.focus_concept_ids) &&
    normalized.focus_concept_ids.length > 3
  ) {
    normalized.focus_concept_ids = normalized.focus_concept_ids.slice(0, 3);
  }

  if (Array.isArray(normalized.sections)) {
    normalized.sections = normalized.sections.map((section) => {
      const record = asRecord(section);
      if (!record) return section;
      return { ...record, visual: parseIfJsonString(record.visual) };
    });
  }

  if (Array.isArray(normalized.questions)) {
    normalized.questions = normalized.questions.map((question) => {
      const record = asRecord(question);
      if (!record) return question;
      return {
        ...record,
        options: parseIfJsonString(record.options),
        items: parseIfJsonString(record.items),
        correct_indices: parseIfJsonString(record.correct_indices),
      };
    });
  }

  return normalized;
}
