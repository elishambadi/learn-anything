import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/api/http";
import { getProfile, updateProfile } from "@/badges/award";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  email: z
    .union([z.string().trim().email().max(200), z.literal("")])
    .optional(),
});

export async function GET() {
  return NextResponse.json({ profile: getProfile() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Body must be { displayName: string, email?: string }.");
  }

  const profile = updateProfile({
    displayName: parsed.data.displayName,
    email: parsed.data.email ? parsed.data.email : null,
  });
  return NextResponse.json({ profile });
}
