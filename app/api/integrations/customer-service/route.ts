import { z } from "zod";
import { askCustomerService } from "@/src/lib/n8n/wf04-customer-service";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

const schema = z.object({ sessionId: z.string().min(4), customerName: z.string().min(1), message: z.string().min(2), topK: z.number().int().min(1).max(10) });

export async function POST(request: Request) {
  const unauthorized = await requireApiRole("buyer");
  if (unauthorized) return unauthorized;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  return integrationResponse(await askCustomerService(parsed.data));
}
