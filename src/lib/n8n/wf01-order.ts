import { callN8n, payloadRecord, type N8nCallResult } from "./base";

export type OrderInput = {
  customer: { name: string; email: string; phone: string; address: string };
  items: Array<{ productId: string; storeId: string; name: string; price: number; quantity: number }>;
  total: number;
  idempotencyKey: string;
};

export type OrderView = { orderId: string; status: string; message: string };

function numericWorkflowProductId(value: string) {
  const digits = value.match(/\d+/g)?.join("");
  const parsed = Number(digits);
  if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;

  let hash = 0;
  for (const character of value) hash = (hash * 31 + character.charCodeAt(0)) % 2_000_000_000;
  return Math.max(1, hash);
}

export async function submitOrder(input: OrderInput): Promise<N8nCallResult<OrderView>> {
  const result = await callN8n<unknown>({
    envKey: "N8N_WF01_ORDER_URL",
    body: {
      customer_name: input.customer.name,
      customer_email: input.customer.email,
      customer_phone: input.customer.phone,
      shipping_address: input.customer.address,
      items: input.items.map((item) => ({
        product_id: numericWorkflowProductId(item.productId),
        source_product_id: item.productId,
        store_id: item.storeId,
        product_name: item.name,
        price: item.price,
        quantity: item.quantity,
      })),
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
      orderId: String(record.order_id ?? record.orderId ?? record.workflow_log_id ?? record.id ?? "n8n-accepted"),
      status: String(record.status ?? record.order_status ?? "created"),
      message: String(record.message ?? "訂單已同步到 n8n 工作流。"),
    },
  };
}
