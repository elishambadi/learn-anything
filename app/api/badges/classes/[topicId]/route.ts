import { NextResponse } from "next/server";
import { baseUrlFromRequest } from "@/api/base-url";
import { jsonError } from "@/api/http";
import { badgeClassJson, criteriaFor } from "@/badges/openbadges";
import { badgeDescriptionForTopic } from "@/badges/award";
import { getTopic } from "@/db/queries";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ topicId: string }> };

export async function GET(request: Request, context: Context) {
  const { topicId } = await context.params;
  const topic = getTopic(topicId);
  if (!topic) return jsonError("Course not found.", 404);

  return NextResponse.json(
    badgeClassJson({
      baseUrl: baseUrlFromRequest(request),
      topicId: topic.id,
      name: topic.prompt,
      description: badgeDescriptionForTopic(topicId, topic.prompt),
      criteria: criteriaFor(topic.prompt),
    }),
  );
}
