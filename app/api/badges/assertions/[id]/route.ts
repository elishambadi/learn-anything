import { NextResponse } from "next/server";
import { baseUrlFromRequest } from "@/api/base-url";
import { jsonError } from "@/api/http";
import { assertionJson } from "@/badges/openbadges";
import { getAward } from "@/badges/award";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  const award = getAward(id);
  if (!award) return jsonError("Assertion not found.", 404);

  return NextResponse.json(assertionJson(baseUrlFromRequest(request), award));
}
