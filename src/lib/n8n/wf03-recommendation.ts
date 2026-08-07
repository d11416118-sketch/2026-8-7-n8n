import { asRecord, callN8n, invalidResponse, numberValue, payloadRecord, textValue, type N8nCallResult } from "./base";

export type RecommendationInput = { query: string; category?: string; budgetMin: number; budgetMax: number; preferences: string[]; limit: number };
export type RecommendationView = { productId: string; name: string; price: number; stock?: number; imageUrl?: string; reason: string; score?: number };

export async function getRecommendations(input: RecommendationInput): Promise<N8nCallResult<RecommendationView[]>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF03_RECOMMENDATION_URL", body: {
    store_id: process.env.DEMO_STORE_ID || "store_001",
    customer_id: process.env.DEMO_BUYER_ID || "buyer_001",
    query: input.query, category: input.category, budget_min: input.budgetMin, budget_max: input.budgetMax,
    preferences: input.preferences, limit: input.limit,
  } });
  if (!result.ok) return result;
  const payload = payloadRecord(result.data);
  const possible = Array.isArray(result.data) ? result.data : payload?.recommendations ?? payload?.products ?? payload?.results ?? payload?.items;
  if (!Array.isArray(possible)) return invalidResponse(result, "WF_03 未回傳可辨識的推薦商品陣列。");
  const items = possible.map(asRecord).filter((item): item is Record<string, unknown> => Boolean(item)).map((item, index) => ({
    productId: textValue(item, "product_id", "productId", "id") || `result_${index + 1}`,
    name: textValue(item, "name", "product_name", "title") || "未命名商品",
    price: numberValue(item, "price", "sale_price", "unit_price"),
    stock: item.stock === undefined && item.inventory === undefined ? undefined : numberValue(item, "stock", "inventory"),
    imageUrl: textValue(item, "image_url", "imageUrl", "image") || undefined,
    reason: textValue(item, "reason", "recommendation_reason", "explanation") || "符合你的需求條件",
    score: item.score === undefined ? undefined : numberValue(item, "score", "similarity"),
  }));
  return { ok: true, status: result.status, requestId: result.requestId, data: items };
}
