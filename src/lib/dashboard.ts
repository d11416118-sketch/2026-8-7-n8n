import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { aiSupportLogs, orders, sellerProducts } from "@/db/schema";
import { products as demoProducts } from "@/src/data/demo";
import { getDashboard as getN8nDashboard } from "@/src/lib/n8n/wf05-dashboard";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Taipei",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function taipeiDate(value: string) {
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

export async function buildDashboard() {
  const [orderRows, customProducts, aiLogs, n8n] = await Promise.all([
    getDb().select().from(orders).orderBy(desc(orders.createdAt)),
    getDb().select().from(sellerProducts),
    getDb().select().from(aiSupportLogs),
    getN8nDashboard(),
  ]);

  const date = dateFormatter.format(new Date());
  const today = orderRows.filter((order) => taipeiDate(order.createdAt) === date);
  const activeToday = today.filter((order) => order.status !== "cancelled");
  const successfulAi = aiLogs.filter((log) => log.status === "success").length;
  const estimatedValue = successfulAi * 50;
  const estimatedCost = aiLogs.length * 3;
  const automationRoi = estimatedCost > 0 ? Math.max(0, Math.round(((estimatedValue - estimatedCost) / estimatedCost) * 100)) : 0;
  const lowStockProducts = [
    ...demoProducts.filter((product) => product.storeId === "store_001").map((product) => ({ id: product.id, name: product.name, stock: product.stock })),
    ...customProducts.map((product) => ({ id: product.id, name: product.name, stock: product.stock })),
  ].filter((product) => product.stock < 2);

  return {
    date,
    todayOrders: activeToday.length,
    todayRevenue: activeToday.reduce((sum, order) => sum + order.total, 0),
    pendingPaymentOrders: today.filter((order) => order.status === "paid").length,
    awaitingShipmentOrders: today.filter((order) => order.status === "awaiting_shipment").length,
    shippedOrders: today.filter((order) => order.status === "shipped").length,
    completedOrders: today.filter((order) => order.status === "completed").length,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    aiResolvedCount: successfulAi,
    aiResolutionRate: aiLogs.length ? Math.round((successfulAi / aiLogs.length) * 100) : 0,
    savedHours: Number((successfulAi * 8 / 60).toFixed(1)),
    automationRoi,
    automationStatus: n8n.ok ? "connected" as const : "fallback" as const,
  };
}
