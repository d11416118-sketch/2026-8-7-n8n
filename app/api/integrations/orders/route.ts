import { z } from "zod";
import { validationError } from "@/src/lib/route-utils";
import { getDemoSession } from "@/src/lib/demo-auth";
import { placeOrder } from "@/src/lib/orders";

const schema = z.object({
  customer: z.object({ name: z.string().min(1), email: z.email(), phone: z.string().min(6), address: z.string().min(5) }),
  items: z.array(z.object({ productId: z.string(), storeId: z.string(), name: z.string(), price: z.number().nonnegative(), quantity: z.number().int().positive() })).min(1),
  total: z.number().nonnegative(),
  idempotencyKey: z.string().min(8),
});

export async function POST(request: Request) {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  if (session.role !== "buyer") return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "只有買家可以送出訂單。" } }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  try {
    const result = await placeOrder(session, parsed.data);
    return Response.json({
      ok: true,
      data: {
        orderId: result.order.id,
        status: result.order.status,
        message: result.message,
        automationStatus: result.order.automationStatus,
      },
    }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: { code: "ORDER_CREATE_FAILED", message: "訂單暫時無法建立，請稍後重試。" } }, { status: 503 });
  }
}
