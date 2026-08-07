import { z } from "zod";
import { sendSellerReply } from "@/src/lib/n8n/extensions";
import { integrationResponse, validationError } from "@/src/lib/route-utils";

const schema = z.object({ ticketId: z.string().min(3), message: z.string().min(2) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  return integrationResponse(await sendSellerReply({ ...parsed.data, sellerId: "seller_001" }));
}
