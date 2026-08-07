import { asRecord, callN8n, invalidResponse, payloadRecord, textValue, type N8nCallResult } from "./base";

export type ProductDescriptionInput = {
  productName: string; category: string; brand: string; model: string; price: number;
  features: string[]; specifications: Record<string, string>; targetCustomer?: string; tone: string;
};
export type ProductDescriptionView = { title: string; shortDescription: string; description: string; features: string[]; seoKeywords: string[]; targetCustomer?: string };

function stringList(value: unknown) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") return value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
  return [];
}

export async function generateProductDescription(input: ProductDescriptionInput): Promise<N8nCallResult<ProductDescriptionView>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF02_DESCRIPTION_URL", body: {
    product_name: input.productName, category: input.category, brand: input.brand, model: input.model,
    price: input.price, features: input.features, specifications: input.specifications,
    target_customer: input.targetCustomer, tone: input.tone,
  } });
  if (!result.ok) return result;
  const record = payloadRecord(result.data);
  if (!record) return invalidResponse(result, "WF_02 未回傳可辨識的商品文案物件。");
  const nested = asRecord(record.description_result) ?? asRecord(record.content) ?? record;
  const title = textValue(nested, "title", "product_title", "name");
  const description = textValue(nested, "description", "long_description", "content");
  if (!title && !description) return invalidResponse(result, "WF_02 回傳缺少 title 或 description。");
  return { ok: true, status: result.status, requestId: result.requestId, data: {
    title: title || input.productName,
    shortDescription: textValue(nested, "short_description", "shortDescription", "summary"),
    description,
    features: stringList(nested.features ?? nested.key_features),
    seoKeywords: stringList(nested.seo_keywords ?? nested.seoKeywords ?? nested.keywords),
    targetCustomer: textValue(nested, "target_customer", "targetCustomer") || input.targetCustomer,
  } };
}
