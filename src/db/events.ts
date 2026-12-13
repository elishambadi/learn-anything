import { randomUUID } from "node:crypto";
import { db } from "./client";
import { events, type EventRow } from "./schema";

export type EventName = EventRow["name"];

/**
 * Product events, written from route handlers and the lesson page.
 *
 * Analytics must never take the page down with it, so failures are logged and
 * ignored. `scripts/stats.ts` reads these to answer the only question that
 * matters: is anyone actually learning?
 */
export function recordEvent(
  name: EventName,
  refs: { topicId?: string | null; lessonId?: string | null } = {},
): void {
  try {
    db.insert(events)
      .values({
        id: randomUUID(),
        name,
        topicId: refs.topicId ?? null,
        lessonId: refs.lessonId ?? null,
      })
      .run();
  } catch (error) {
    console.warn(`Failed to record "${name}" event`, error);
  }
}
