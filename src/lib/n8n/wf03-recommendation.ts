import { asRecord, callN8n, numberValue, payloadRecord, textValue, type N8nCallResult } from "./base";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sellerProducts } from "@/db/schema";
import { products as demoProducts } from "@/src/data/demo";

export type RecommendationInput = { query: string; category?: string; budgetMin: number; budgetMax: number; preferences: string[]; limit: number };
export type RecommendationView = { productId: string; name: string; price: number; stock?: number; imageUrl?: string; reason: string; score?: number; source?: "n8n" | "local" };

async function localRecommendations(input: RecommendationInput): Promise<RecommendationView[]> {
  const custom = await getDb().select().from(sellerProducts).where(eq(sellerProducts.status, "published"));
  const catalog = [
    ...demoProducts.map((product) => ({ ...product, searchable: `${product.name} ${product.category} ${product.description} ${product.features.join(" ")}` })),
    ...custom.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      stock: product.stock,
      searchable: `${product.name} ${product.category} ${product.description} ${product.features}`,
    })),
  ];
  const queryTerms = `${input.query} ${input.preferences.join(" ")}`.toLowerCase().split(/[\s,，、]+/).filter((term) => term.length > 1);
  const categoryExists = catalog.some((product) => product.category === input.category);
  return catalog
    .filter((product) => product.price >= input.budgetMin && product.price <= input.budgetMax)
    .filter((product) => !categoryExists || !input.category || product.category === input.category)
    .map((product) => {
      const searchable = product.searchable.toLowerCase();
      const matched = queryTerms.filter((term) => searchable.includes(term));
      const budgetFit = 1 - Math.min(1, product.price / Math.max(input.budgetMax, 1));
      const score = Math.round((matched.length * 18 + budgetFit * 35 + (product.stock > 0 ? 20 : 0)) * 10) / 10;
      const highlights = matched.slice(0, 3);
      return {
        productId: product.id,
        name: product.name,
        price: product.price,
        stock: product.stock,
        reason: highlights.length ? `符合你在意的「${highlights.join("、")}」，且價格在預算內。` : `價格在預算內，並依商品資訊與庫存條件排序。`,
        score,
        source: "local" as const,
      };
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.price - b.price)
    .slice(0, input.limit);
}

export async function getRecommendations(input: RecommendationInput): Promise<N8nCallResult<RecommendationView[]>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF03_RECOMMENDATION_URL", body: {
    store_id: process.env.DEMO_STORE_ID || "store_001",
    customer_id: process.env.DEMO_BUYER_ID || "buyer_001",
    query: input.query, category: input.category, budget_min: input.budgetMin, budget_max: input.budgetMax,
    preferences: input.preferences, limit: input.limit,
  } });
  if (!result.ok) return { ok: true, status: 200, requestId: result.requestId, data: await localRecommendations(input) };
  const payload = payloadRecord(result.data);
  const possible = Array.isArray(result.data) ? result.data : payload?.recommendations ?? payload?.products ?? payload?.results ?? payload?.items;
  if (!Array.isArray(possible)) return { ok: true, status: 200, requestId: result.requestId, data: await localRecommendations(input) };
  const items = possible.map(asRecord).filter((item): item is Record<string, unknown> => Boolean(item)).map((item, index) => ({
    productId: textValue(item, "product_id", "productId", "id") || `result_${index + 1}`,
    name: textValue(item, "name", "product_name", "title") || "未命名商品",
    price: numberValue(item, "price", "sale_price", "unit_price"),
    stock: item.stock === undefined && item.inventory === undefined ? undefined : numberValue(item, "stock", "inventory"),
    imageUrl: textValue(item, "image_url", "imageUrl", "image") || undefined,
    reason: textValue(item, "reason", "recommendation_reason", "explanation") || "符合你的需求條件",
    score: item.score === undefined ? undefined : numberValue(item, "score", "similarity"),
    source: "n8n" as const,
  }));
  return { ok: true, status: result.status, requestId: result.requestId, data: items.length ? items : await localRecommendations(input) };
}
