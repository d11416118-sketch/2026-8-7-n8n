import { asRecord, callN8n, invalidResponse, payloadRecord, textValue, type N8nCallResult } from "./base";

export type CustomerServiceInput = { sessionId: string; customerName: string; message: string; topK: number };
export type CustomerServiceView = { sessionId: string; answer: string; ragStatus: string; needsHuman: boolean; humanStatus?: string; sources: Array<{ title?: string; source?: string; preview?: string; page?: number | null }> };

export async function askCustomerService(input: CustomerServiceInput): Promise<N8nCallResult<CustomerServiceView>> {
  const result = await callN8n<unknown>({ envKey: "N8N_WF04_CUSTOMER_SERVICE_URL", body: {
    store_id: process.env.DEMO_STORE_ID || "store_001", session_id: input.sessionId,
    customer_name: input.customerName, message: input.message, top_k: input.topK,
  } });
  if (!result.ok) return result;
  const record = payloadRecord(result.data);
  if (!record) return invalidResponse(result, "WF_04 未回傳可辨識的客服結果。");
  const answer = textValue(record, "answer", "message", "response", "seller_message");
  const rawSources = Array.isArray(record.sources) ? record.sources : Array.isArray(record.references) ? record.references : [];
  return { ok: true, status: result.status, requestId: result.requestId, data: {
    sessionId: textValue(record, "session_id", "sessionId") || input.sessionId,
    answer,
    ragStatus: textValue(record, "rag_status", "ragStatus", "status") || (answer ? "answered" : "no_source"),
    needsHuman: Boolean(record.needs_human ?? record.needsHuman ?? !answer),
    humanStatus: textValue(record, "human_status", "humanStatus") || undefined,
    sources: rawSources.map(asRecord).filter((source): source is Record<string, unknown> => Boolean(source)).map((source) => ({
      title: textValue(source, "title", "name") || undefined,
      source: textValue(source, "source", "url", "file") || undefined,
      preview: textValue(source, "preview", "text", "content") || undefined,
      page: source.page === null || source.page === undefined ? null : Number(source.page),
    })),
  } };
}
