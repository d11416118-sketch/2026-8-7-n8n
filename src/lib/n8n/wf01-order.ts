import { callN8n, payloadRecord, type N8nCallResult } from "./base";

export type OrderInput = {
  customer: { name: string; email: string; phone: string; address: string };
  items: Array<{ productId: string; storeId: string; name: string; price: number; quantity: number }>;
  total: number;
  idempotencyKey: string;
};

export type OrderView = { orderId: string; status: string; message: string };

export async function submitOrder(input: OrderInput): Promise<N8nCallResult<OrderView>> {
  const buyerId = process.env.DEMO_BUYER_ID || "buyer_001";
  const groups = Object.values(input.items.reduce<Record<string, typeof input.items>>((all, item) => {
    (all[item.storeId] ||= []).push(item);
    return all;
  }, {})).map((items) => ({
    store_id: items[0].storeId,
    items: items.map((item) => ({ product_id: item.productId, product_name: item.name, price: item.price, quantity: item.quantity })),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  }));

  const result = await callN8n<unknown>({
    envKey: "N8N_WF01_ORDER_URL",
    body: {
      customer_id: buyerId,
      buyer_id: buyerId,
      customer: input.customer,
      items: input.items.map((item) => ({ product_id: item.productId, store_id: item.storeId, product_name: item.name, price: item.price, quantity: item.quantity })),
      checkout_groups: groups,
      total_amount: input.total,
      idempotency_key: input.idempotencyKey,
    },
  });
  if (!result.ok) return result;
  const record = payloadRecord(result.data) ?? {};
  return {
    ok: true,
    status: result.status,
    requestId: result.requestId,
    data: {
      orderId: String(record.order_id ?? record.orderId ?? record.id ?? "已由 n8n 建立"),
      status: String(record.status ?? record.order_status ?? "created"),
      message: String(record.message ?? "訂單已由 n8n 工作流受理。"),
    },
  };
}
