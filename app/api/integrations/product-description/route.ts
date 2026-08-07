import { z } from "zod";
import { generateProductDescription } from "@/src/lib/n8n/wf02-description";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

const schema = z.object({
  productName: z.string().min(2), category: z.string().min(1), brand: z.string().min(1), model: z.string().min(1), price: z.number().nonnegative(),
  features: z.array(z.string()).min(1), specifications: z.record(z.string(), z.string()), targetCustomer: z.string().optional(), tone: z.string().min(1),
});

export async function POST(request: Request) {
  const unauthorized = await requireApiRole("seller");
  if (unauthorized) return unauthorized;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  return integrationResponse(await generateProductDescription(parsed.data));
}
