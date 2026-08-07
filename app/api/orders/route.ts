import { z } from "zod";
import { getDemoSession } from "@/src/lib/demo-auth";
import { listOrders, ORDER_STATUSES, updateOrderStatus } from "@/src/lib/orders";

const updateSchema = z.object({
  orderId: z.string().min(4).max(80),
  status: z.enum(ORDER_STATUSES),
});

export async function GET() {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  try {
    return Response.json({ ok: true, data: await listOrders(session) });
  } catch {
    return Response.json({ ok: false, error: { code: "ORDER_LIST_FAILED", message: "暫時無法讀取訂單。" } }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  if (session.role !== "seller") return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "只有賣家可以更新訂單。" } }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: { code: "INVALID_ORDER_STATUS", message: "訂單狀態不正確。" } }, { status: 400 });
  const updated = await updateOrderStatus(parsed.data.orderId, parsed.data.status);
  if (!updated) return Response.json({ ok: false, error: { code: "ORDER_NOT_FOUND", message: "找不到這筆訂單。" } }, { status: 404 });
  return Response.json({ ok: true, data: updated });
}
