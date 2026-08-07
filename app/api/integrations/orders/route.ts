import { z } from "zod";
import { submitOrder } from "@/src/lib/n8n/wf01-order";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

const schema = z.object({
  customer: z.object({ name: z.string().min(1), email: z.email(), phone: z.string().min(6), address: z.string().min(5) }),
  items: z.array(z.object({ productId: z.string(), storeId: z.string(), name: z.string(), price: z.number().nonnegative(), quantity: z.number().int().positive() })).min(1),
  total: z.number().nonnegative(),
  idempotencyKey: z.string().min(8),
});

export async function POST(request: Request) {
  const unauthorized = await requireApiRole("buyer");
  if (unauthorized) return unauthorized;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  return integrationResponse(await submitOrder(parsed.data));
}
