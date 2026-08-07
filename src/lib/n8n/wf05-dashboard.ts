import { callN8n, numberValue, payloadRecord, type N8nCallResult } from "./base";

export type DashboardView = {
  date?: string; todayOrders: number; todayRevenue: number; pendingPaymentOrders: number;
  awaitingShipmentOrders: number; shippedOrders: number; completedOrders: number;
  lowStockCount: number; lowStockProducts: unknown[];
};

export async function getDashboard(): Promise<N8nCallResult<DashboardView>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF05_DASHBOARD_URL", method: "GET" });
  if (!result.ok) return result;
  const record = payloadRecord(result.data) ?? {};
  const kpi = payloadRecord(record.kpi) ?? record;
  return { ok: true, status: result.status, requestId: result.requestId, data: {
    date: typeof record.date === "string" ? record.date : undefined,
    todayOrders: numberValue(kpi, "today_orders", "todayOrders"),
    todayRevenue: numberValue(kpi, "today_revenue", "todayRevenue"),
    pendingPaymentOrders: numberValue(kpi, "pending_payment_orders", "pendingPaymentOrders"),
    awaitingShipmentOrders: numberValue(kpi, "awaiting_shipment_orders", "awaitingShipmentOrders"),
    shippedOrders: numberValue(kpi, "shipped_orders", "shippedOrders"),
    completedOrders: numberValue(kpi, "completed_orders", "completedOrders"),
    lowStockCount: numberValue(kpi, "low_stock_count", "lowStockCount"),
    lowStockProducts: Array.isArray(record.low_stock_products) ? record.low_stock_products : Array.isArray(record.lowStockProducts) ? record.lowStockProducts : [],
  } };
}
