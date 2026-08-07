import { z } from "zod";
import { getRecommendations } from "@/src/lib/n8n/wf03-recommendation";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

const schema = z.object({
  query: z.string().min(3), category: z.string().optional(), budgetMin: z.number().nonnegative(), budgetMax: z.number().positive(),
  preferences: z.array(z.string()), limit: z.number().int().min(1).max(10),
});

export async function POST(request: Request) {
  const unauthorized = await requireApiRole("buyer");
  if (unauthorized) return unauthorized;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  return integrationResponse(await getRecommendations(parsed.data));
}
