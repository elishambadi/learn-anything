import { createHash } from "node:crypto";

/** Passing score for a course badge. */
export const BADGE_PASS_RATIO = 0.8;
export const BADGE_VALIDITY_DAYS = 365;
const DAY_MS = 86_400_000;

export const OPEN_BADGES_CONTEXT = "https://w3id.org/openbadges/v2";

export function shouldAward(score: number, total: number): boolean {
  return total > 0 && score / total >= BADGE_PASS_RATIO;
}

export function expiresFrom(issuedAt: Date): Date {
  return new Date(issuedAt.getTime() + BADGE_VALIDITY_DAYS * DAY_MS);
}

export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export type Recipient = {
  type: "email" | "url";
  hashed: boolean;
  identity: string;
  salt: string | null;
};

/**
 * Open Badges 2.0 recipients: an email is personal data and must be hashed
 * with a per-assertion salt; the local profile URL is not personal data, so it
 * is used verbatim when no email is set.
 */
export function makeRecipient(
  profile: { email: string | null; profileUrl: string },
  salt: string,
): Recipient {
  const email = profile.email?.trim().toLowerCase();
  if (email) {
    return {
      type: "email",
      hashed: true,
      identity: `sha256$${createHash("sha256").update(`${email}${salt}`).digest("hex")}`,
      salt,
    };
  }
  return {
    type: "url",
    hashed: false,
    identity: profile.profileUrl,
    salt: null,
  };
}

export function criteriaFor(courseName: string): string {
  return `Score ${Math.round(BADGE_PASS_RATIO * 100)}% or higher on the final quiz for "${courseName}".`;
}

export function issuerJson(baseUrl: string) {
  return {
    "@context": OPEN_BADGES_CONTEXT,
    id: `${baseUrl}/api/badges/issuer`,
    type: "Issuer",
    name: "Learn Anything",
    url: baseUrl,
    email: "badges@learn-anything.local",
  };
}

export function badgeClassJson(input: {
  baseUrl: string;
  topicId: string;
  name: string;
  description: string;
  criteria: string;
}) {
  return {
    "@context": OPEN_BADGES_CONTEXT,
    id: `${input.baseUrl}/api/badges/classes/${input.topicId}`,
    type: "BadgeClass",
    name: input.name,
    description: input.description,
    image: `${input.baseUrl}/api/badges/classes/${input.topicId}/image`,
    criteria: { narrative: input.criteria },
    issuer: `${input.baseUrl}/api/badges/issuer`,
    tags: ["course", "quiz"],
  };
}

export type AssertionSource = {
  id: string;
  topicId: string;
  name: string;
  criteria: string;
  recipientType: "email" | "url";
  recipientIdentity: string;
  recipientSalt: string | null;
  recipientHashed: boolean;
  issuedAt: Date;
  expiresAt: Date;
};

export function assertionJson(baseUrl: string, award: AssertionSource) {
  return {
    "@context": OPEN_BADGES_CONTEXT,
    id: `${baseUrl}/api/badges/assertions/${award.id}`,
    type: "Assertion",
    recipient: {
      type: award.recipientType,
      hashed: award.recipientHashed,
      identity: award.recipientIdentity,
      ...(award.recipientSalt ? { salt: award.recipientSalt } : {}),
    },
    badge: `${baseUrl}/api/badges/classes/${award.topicId}`,
    verification: { type: "hosted" },
    issuedOn: award.issuedAt.toISOString(),
    expires: award.expiresAt.toISOString(),
    evidence: `${baseUrl}/topics/${award.topicId}/quiz`,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(text: string, width: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,;:]$/, "")}…`;
  return kept;
}

/**
 * A flat 400x400 SVG badge. Open Badges 2.0 accepts SVG images, so there is no
 * need for a raster pipeline or PNG metadata baking.
 */
export function badgeSvg(input: {
  name: string;
  issuedOn?: Date;
  expiresOn?: Date;
}): string {
  const lines = wrap(input.name, 22, 3);
  const title = lines
    .map(
      (line, index) =>
        `<text x="200" y="${204 + index * 25}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="600" fill="#f1f2f4">${escapeXml(line)}</text>`,
    )
    .join("");

  const date =
    input.issuedOn && input.expiresOn
      ? `<text x="200" y="344" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#6a6f79">${escapeXml(
          `${input.issuedOn.toISOString().slice(0, 10)} — ${input.expiresOn.toISOString().slice(0, 10)}`,
        )}</text>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400" role="img" aria-label="${escapeXml(input.name)}">
  <rect width="400" height="400" rx="24" fill="#0b0c0f"/>
  <rect x="10" y="10" width="380" height="380" rx="18" fill="none" stroke="#2a2d33" stroke-width="1"/>
  <circle cx="200" cy="96" r="26" fill="none" stroke="#8b5cf6" stroke-width="2"/>
  <path d="M190 96l8 8 15-16" fill="none" stroke="#8b5cf6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="200" y="162" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="2.5" fill="#8b5cf6">LEARN ANYTHING</text>
  ${title}
  <text x="200" y="316" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" letter-spacing="1.5" fill="#8b8f99">COURSE BADGE</text>
  ${date}
</svg>`;
}
