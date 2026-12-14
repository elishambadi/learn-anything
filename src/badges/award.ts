import { randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db/client";
import {
  badgeAwards,
  profiles,
  topics,
  type BadgeAwardRow,
  type ProfileRow,
} from "@/db/schema";
import { analyzeSchema } from "@/ai/schemas";
import {
  criteriaFor,
  expiresFrom,
  makeRecipient,
  shouldAward,
} from "@/badges/openbadges";

const PROFILE_ID = "local";

export function getProfile(): ProfileRow {
  const existing = db
    .select()
    .from(profiles)
    .where(eq(profiles.id, PROFILE_ID))
    .get();
  if (existing) return existing;

  const now = new Date();
  db.insert(profiles)
    .values({
      id: PROFILE_ID,
      displayName: "Learner",
      email: null,
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return db
    .select()
    .from(profiles)
    .where(eq(profiles.id, PROFILE_ID))
    .get()!;
}

export function updateProfile(input: {
  displayName: string;
  email: string | null;
}): ProfileRow {
  getProfile();
  db.update(profiles)
    .set({
      displayName: input.displayName.trim(),
      email: input.email?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, PROFILE_ID))
    .run();
  return getProfile();
}

export function getAward(id: string): BadgeAwardRow | undefined {
  return db.select().from(badgeAwards).where(eq(badgeAwards.id, id)).get();
}

export function listAwards(): BadgeAwardRow[] {
  return db
    .select()
    .from(badgeAwards)
    .orderBy(desc(badgeAwards.issuedAt))
    .all();
}

export function getActiveAwardForTopic(
  topicId: string,
  now: Date = new Date(),
): BadgeAwardRow | undefined {
  return db
    .select()
    .from(badgeAwards)
    .where(
      and(eq(badgeAwards.topicId, topicId), gt(badgeAwards.expiresAt, now)),
    )
    .orderBy(desc(badgeAwards.issuedAt))
    .get();
}

export function badgeDescriptionForTopic(
  topicId: string,
  name: string,
): string {
  const topic = db
    .select()
    .from(topics)
    .where(eq(topics.id, topicId))
    .get();
  if (!topic?.analysisJson) return `A completed course on ${name}.`;
  try {
    const parsed = analyzeSchema.safeParse(JSON.parse(topic.analysisJson));
    if (!parsed.success) return `A completed course on ${name}.`;
    const summary = parsed.data.summary.trim();
    return summary.length > 220 ? `${summary.slice(0, 217)}…` : summary;
  } catch {
    return `A completed course on ${name}.`;
  }
}

/**
 * Issue a badge for a passing attempt. One active award per course: a later
 * attempt returns the existing badge, and only an expired badge can be
 * replaced.
 */
export function awardBadge(input: {
  topicId: string;
  attemptId: string;
  score: number;
  total: number;
  baseUrl: string;
  now?: Date;
}): BadgeAwardRow | null {
  const now = input.now ?? new Date();
  // An existing badge survives a later failed attempt.
  const active = getActiveAwardForTopic(input.topicId, now);
  if (active) return active;

  if (!shouldAward(input.score, input.total)) return null;

  const topic = db
    .select()
    .from(topics)
    .where(eq(topics.id, input.topicId))
    .get();
  if (!topic) return null;

  const profile = getProfile();
  const salt = randomBytes(16).toString("hex");
  const recipient = makeRecipient(
    { email: profile.email, profileUrl: `${input.baseUrl}/profile` },
    salt,
  );

  const id = randomUUID();
  const issuedAt = now;
  const expiresAt = expiresFrom(now);

  db.insert(badgeAwards)
    .values({
      id,
      topicId: input.topicId,
      attemptId: input.attemptId,
      name: topic.prompt,
      description: badgeDescriptionForTopic(input.topicId, topic.prompt),
      criteria: criteriaFor(topic.prompt),
      score: input.score,
      total: input.total,
      recipientType: recipient.type,
      recipientIdentity: recipient.identity,
      recipientSalt: recipient.salt,
      recipientHashed: recipient.hashed,
      issuedAt,
      expiresAt,
    })
    .run();

  return getAward(id) ?? null;
}
