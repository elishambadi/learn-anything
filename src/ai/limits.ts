/**
 * One source of truth for every numeric limit the lesson contract enforces.
 *
 * The prompt, the Zod schema, and the lint gate all read from here. When these
 * drifted apart, the model was prompted with one set of numbers and rejected by
 * another, which is what turned a quality gate into a repair loop.
 */
export const LIMITS = {
  objective: { minChars: 8, maxChars: 220 },
  explanation: { minChars: 10, maxChars: 400, maxSentences: 2 },
  questionStem: { minChars: 10, maxChars: 220 },
  option: { minChars: 1, maxChars: 240 },
  promise: { minChars: 30, maxChars: 180, minWords: 12, maxWords: 25 },
  assignment: { minChars: 20, maxChars: 240, minWords: 8, maxWords: 50 },
  heroImageQuery: { minChars: 2, maxChars: 60 },
  sectionBody: { minChars: 60, maxChars: 900 },
  heading: { minChars: 3, maxChars: 60, minWords: 2, maxWords: 6 },
  bodyWords: { min: 140, max: 240 },
  lessonWords: { min: 260, max: 380 },
  tableCellWords: { max: 8 },
  visualCardWords: { max: 45 },
  sections: { min: 2, max: 3 },
  questions: { min: 4, max: 6 },
} as const;

/** The word budget paragraph shared by the prompt and its self-check. */
export function wordBudgetLine(): string {
  return `- The whole visible lesson, including promise, headings, section bodies, visual text, assignment, and concepts, is ${LIMITS.lessonWords.min}-${LIMITS.lessonWords.max} words.
- Body prose (all section bodies together) is ${LIMITS.bodyWords.min}-${LIMITS.bodyWords.max} words. If you are over, cut explanation, not the idea.
- Each section body is under ${LIMITS.sectionBody.maxChars} characters.`;
}
