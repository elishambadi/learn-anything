import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BADGE_VALIDITY_DAYS,
  assertionJson,
  badgeClassJson,
  badgeSvg,
  criteriaFor,
  expiresFrom,
  isExpired,
  issuerJson,
  makeRecipient,
  shouldAward,
} from "@/badges/openbadges";

const DAY_MS = 86_400_000;

describe("open badges", () => {
  it("awards only at 80% or higher", () => {
    expect(shouldAward(79, 100)).toBe(false);
    expect(shouldAward(80, 100)).toBe(true);
    expect(shouldAward(0, 0)).toBe(false);
    expect(shouldAward(8, 10)).toBe(true);
  });

  it("expires exactly one year after issue", () => {
    const issued = new Date("2026-01-01T00:00:00.000Z");
    expect(expiresFrom(issued).getTime()).toBe(
      issued.getTime() + BADGE_VALIDITY_DAYS * DAY_MS,
    );
    const expiry = expiresFrom(issued);
    expect(isExpired(expiry, new Date("2026-06-01"))).toBe(false);
    expect(isExpired(expiry, new Date("2027-01-02"))).toBe(true);
  });

  it("hashes an email recipient with a per-assertion salt", () => {
    const recipient = makeRecipient(
      { email: "Learner@Example.com ", profileUrl: "http://localhost/profile" },
      "abc123",
    );
    expect(recipient.type).toBe("email");
    expect(recipient.hashed).toBe(true);
    expect(recipient.identity.startsWith("sha256$")).toBe(true);
    expect(recipient.identity).not.toContain("learner@example.com");
    expect(recipient.salt).toBe("abc123");

    const same = makeRecipient(
      { email: "learner@example.com", profileUrl: "http://localhost/profile" },
      "abc123",
    );
    expect(same.identity).toBe(recipient.identity);
  });

  it("uses the profile URL when no email is set", () => {
    const recipient = makeRecipient(
      { email: null, profileUrl: "http://localhost:3000/profile" },
      "abc123",
    );
    expect(recipient).toEqual({
      type: "url",
      hashed: false,
      identity: "http://localhost:3000/profile",
      salt: null,
    });
  });

  it("builds dereferenceable OB 2.0 documents", () => {
    const base = "https://learn.example";
    const issuer = issuerJson(base);
    expect(issuer).toMatchObject({
      "@context": "https://w3id.org/openbadges/v2",
      type: "Issuer",
      id: `${base}/api/badges/issuer`,
      url: base,
    });

    const badge = badgeClassJson({
      baseUrl: base,
      topicId: "topic-1",
      name: "How vaccines work",
      description: "A course.",
      criteria: criteriaFor("How vaccines work"),
    });
    expect(badge.type).toBe("BadgeClass");
    expect(badge.id).toBe(`${base}/api/badges/classes/topic-1`);
    expect(badge.image).toBe(`${base}/api/badges/classes/topic-1/image`);
    expect(badge.issuer).toBe(`${base}/api/badges/issuer`);
    expect(badge.criteria.narrative).toContain("80%");

    const issuedAt = new Date("2026-01-01T00:00:00.000Z");
    const expiresAt = expiresFrom(issuedAt);
    const assertion = assertionJson(base, {
      id: "award-1",
      topicId: "topic-1",
      name: "How vaccines work",
      criteria: criteriaFor("How vaccines work"),
      recipientType: "email",
      recipientIdentity: "sha256$deadbeef",
      recipientSalt: "salt",
      recipientHashed: true,
      issuedAt,
      expiresAt,
    });

    expect(assertion).toMatchObject({
      "@context": "https://w3id.org/openbadges/v2",
      type: "Assertion",
      id: `${base}/api/badges/assertions/award-1`,
      badge: `${base}/api/badges/classes/topic-1`,
      verification: { type: "hosted" },
      issuedOn: "2026-01-01T00:00:00.000Z",
      expires: expiresAt.toISOString(),
      evidence: `${base}/topics/topic-1/quiz`,
      recipient: {
        type: "email",
        hashed: true,
        identity: "sha256$deadbeef",
        salt: "salt",
      },
    });
  });

  it("renders an SVG image and escapes the course name", () => {
    const svg = badgeSvg({ name: "R&D <basics>" });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("R&amp;D");
    expect(svg).not.toContain("<basics>");
  });
});

describe("badge awards", () => {
  const dbFile = path.join(process.cwd(), "data/test-badges.db");

  beforeAll(() => {
    for (const suffix of ["", "-wal", "-shm"]) {
      fs.rmSync(`${dbFile}${suffix}`, { force: true });
    }
    process.env.DATABASE_URL = dbFile;
  });

  afterAll(async () => {
    const { resetDbForTests } = await import("@/db/client");
    resetDbForTests();
    for (const suffix of ["", "-wal", "-shm"]) {
      fs.rmSync(`${dbFile}${suffix}`, { force: true });
    }
  });

  it("issues once per course, then again only after expiry", async () => {
    const { db } = await import("@/db/client");
    const { topics, quizAttempts, badgeAwards } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const { awardBadge } = await import("@/badges/award");

    const topicId = randomUUID();
    db.insert(topics)
      .values({
        id: topicId,
        prompt: "How vaccines work",
        mode: "normal",
        status: "ready",
        analysisJson: JSON.stringify({
          summary: "A short course about vaccines and immunity.",
          audience: "Curious adults",
          objectives: ["Explain immunity", "Compare vaccine types"],
          concepts: [],
          suggested_lesson_count: 5,
        }),
      })
      .run();

    const attemptId = randomUUID();
    db.insert(quizAttempts)
      .values({ id: attemptId, topicId, score: 9, total: 10 })
      .run();

    const first = awardBadge({
      topicId,
      attemptId,
      score: 9,
      total: 10,
      baseUrl: "http://localhost:3000",
    });
    expect(first).not.toBeNull();
    expect(first!.expiresAt.getTime()).toBe(
      first!.issuedAt.getTime() + BADGE_VALIDITY_DAYS * DAY_MS,
    );

    const again = awardBadge({
      topicId,
      attemptId,
      score: 10,
      total: 10,
      baseUrl: "http://localhost:3000",
    });
    expect(again!.id).toBe(first!.id);

    const failed = awardBadge({
      topicId,
      attemptId,
      score: 4,
      total: 10,
      baseUrl: "http://localhost:3000",
    });
    expect(failed!.id).toBe(first!.id);

    db.update(badgeAwards)
      .set({ expiresAt: new Date(Date.now() - DAY_MS) })
      .where(eq(badgeAwards.id, first!.id))
      .run();

    const renewed = awardBadge({
      topicId,
      attemptId,
      score: 10,
      total: 10,
      baseUrl: "http://localhost:3000",
    });
    expect(renewed!.id).not.toBe(first!.id);
    expect(renewed!.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});
