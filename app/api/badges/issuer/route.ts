import { NextResponse } from "next/server";
import { baseUrlFromRequest } from "@/api/base-url";
import { issuerJson } from "@/badges/openbadges";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return NextResponse.json(issuerJson(baseUrlFromRequest(request)));
}
