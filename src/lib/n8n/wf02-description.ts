import { asRecord, callN8n, payloadRecord, textValue, type N8nCallResult } from "./base";

export type ProductDescriptionInput = {
  productName: string; category: string; brand: string; model: string; price: number;
  features: string[]; specifications: Record<string, string>; targetCustomer?: string; tone: string;
};
export type ProductDescriptionView = { title: string; shortDescription: string; description: string; features: string[]; seoKeywords: string[]; targetCustomer?: string; source: "n8n" | "local" };

function stringList(value: unknown) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") return value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
  return [];
}

function localDescription(input: ProductDescriptionInput): ProductDescriptionView {
  const featureText = input.features.slice(0, 3).join("、");
  const identity = [input.brand, input.model].filter(Boolean).join(" ");
  return {
    title: `${input.productName}｜${input.features[0] || input.category}`.slice(0, 30),
    shortDescription: `為${input.targetCustomer || "日常使用者"}整理的${input.category}，重點特色包含${featureText}。`.slice(0, 60),
    description: `${identity || input.productName} 以${featureText}為核心，適合${input.targetCustomer || "一般消費者"}。售價 NT$ ${input.price.toLocaleString("zh-TW")}，文案僅依賣家提供的商品資料產生，不添加未提供的功能或承諾。`.slice(0, 180),
    features: input.features.slice(0, 5),
    seoKeywords: [...new Set([input.productName, input.category, input.brand, input.model, ...input.features])].filter(Boolean).slice(0, 6),
    targetCustomer: input.targetCustomer,
    source: "local",
  };
}

export async function generateProductDescription(input: ProductDescriptionInput): Promise<N8nCallResult<ProductDescriptionView>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF02_DESCRIPTION_URL", body: {
    product_name: input.productName, category: input.category, brand: input.brand, model: input.model,
    price: input.price, features: input.features, specifications: input.specifications,
    target_customer: input.targetCustomer, tone: input.tone,
  } });
  if (!result.ok) return { ok: true, status: 200, requestId: result.requestId, data: localDescription(input) };
  const record = payloadRecord(result.data);
  if (!record) return { ok: true, status: 200, requestId: result.requestId, data: localDescription(input) };
  const nested = asRecord(record.generated_content) ?? asRecord(record.description_result) ?? asRecord(record.content) ?? record;
  const title = textValue(nested, "title", "product_title", "name");
  const description = textValue(nested, "description", "long_description", "content");
  if (!title && !description) return { ok: true, status: 200, requestId: result.requestId, data: localDescription(input) };
  return { ok: true, status: result.status, requestId: result.requestId, data: {
    title: title || input.productName,
    shortDescription: textValue(nested, "short_description", "shortDescription", "summary"),
    description,
    features: stringList(nested.features ?? nested.key_features),
    seoKeywords: stringList(nested.seo_keywords ?? nested.seoKeywords ?? nested.keywords),
    targetCustomer: textValue(nested, "target_customer", "targetCustomer") || input.targetCustomer,
    source: "n8n",
  } };
}
