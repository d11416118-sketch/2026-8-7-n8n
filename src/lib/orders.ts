import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, sellerProducts } from "@/db/schema";
import type { DemoSession } from "@/src/lib/demo-auth";
import { submitOrder, type OrderInput } from "@/src/lib/n8n/wf01-order";

export const ORDER_STATUSES = ["paid", "awaiting_shipment", "shipped", "completed", "cancelled"] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

export type StoredOrderItem = OrderInput["items"][number];
export type OrderRecord = {
  id: string;
  buyerAccount: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  total: number;
  items: StoredOrderItem[];
  status: OrderStatus;
  automationStatus: "connected" | "fallback";
  automationReference?: string;
  createdAt: string;
};

function parseItems(value: string): StoredOrderItem[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toOrder(row: typeof orders.$inferSelect): OrderRecord {
  return {
    id: row.id,
    buyerAccount: row.buyerAccount,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    deliveryAddress: row.deliveryAddress,
    total: row.total,
    items: parseItems(row.items),
    status: row.status,
    automationStatus: row.automationStatus,
    automationReference: row.automationReference ?? undefined,
    createdAt: row.createdAt,
  };
}

function newOrderId() {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date()).replace("-", "");
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
  return `FM-${date}-${suffix}`;
}

export async function placeOrder(session: DemoSession, input: OrderInput) {
  const [existing] = await getDb().select().from(orders).where(eq(orders.idempotencyKey, input.idempotencyKey)).limit(1);
  if (existing) {
    return { order: toOrder(existing), message: "這筆訂單已建立，不會重複送出。" };
  }

  const id = newOrderId();
  const [created] = await getDb().insert(orders).values({
    id,
    buyerAccount: session.account,
    customerName: input.customer.name.trim(),
    customerEmail: input.customer.email.trim(),
    customerPhone: input.customer.phone.trim(),
    deliveryAddress: input.customer.address.trim(),
    total: Math.round(input.total),
    items: JSON.stringify(input.items),
    idempotencyKey: input.idempotencyKey,
    status: "awaiting_shipment",
    automationStatus: "fallback",
  }).returning();

  for (const item of input.items) {
    await getDb().update(sellerProducts).set({
      stock: sql<number>`max(${sellerProducts.stock} - ${item.quantity}, 0)`,
    }).where(eq(sellerProducts.id, item.productId));
  }

  const automated = await submitOrder(input);
  if (!automated.ok) {
    return {
      order: toOrder(created),
      message: "訂單已由 FlowMart 安全建立；n8n 暫時無法連線，已改用站內流程完成。",
    };
  }

  const [synced] = await getDb().update(orders).set({
    automationStatus: "connected",
    automationReference: automated.data.orderId,
  }).where(eq(orders.id, id)).returning();

  return {
    order: toOrder(synced ?? created),
    message: automated.data.message || "訂單已建立並同步至 n8n。",
  };
}

export async function listOrders(session: DemoSession) {
  const query = getDb().select().from(orders);
  const rows = session.role === "seller"
    ? await query.orderBy(desc(orders.createdAt))
    : await query.where(eq(orders.buyerAccount, session.account)).orderBy(desc(orders.createdAt));
  return rows.map(toOrder);
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const [updated] = await getDb().update(orders).set({ status }).where(eq(orders.id, id)).returning();
  return updated ? toOrder(updated) : null;
}
