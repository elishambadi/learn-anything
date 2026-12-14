import { badgeSvg } from "@/badges/openbadges";
import { getTopic } from "@/db/queries";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ topicId: string }> };

export async function GET(_request: Request, context: Context) {
  const { topicId } = await context.params;
  const topic = getTopic(topicId);
  if (!topic) return new Response("Not found", { status: 404 });

  return new Response(badgeSvg({ name: topic.prompt }), {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
