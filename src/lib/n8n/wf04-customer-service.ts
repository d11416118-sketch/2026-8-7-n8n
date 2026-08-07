import { callN8n, invalidResponse, payloadRecord, textValue, type N8nCallResult } from "./base";

export type CustomerServiceInput = { sessionId: string; question: string };
export type CustomerServiceView = { sessionId: string; answer: string };

export async function askCustomerService(input: CustomerServiceInput): Promise<N8nCallResult<CustomerServiceView>> {
  const result = await callN8n<unknown>({
    envKey: "N8N_WF04_CUSTOMER_SERVICE_URL",
    body: { question: input.question, sessionId: input.sessionId },
  });
  if (!result.ok) return result;
  const record = payloadRecord(result.data);
  if (!record) return invalidResponse(result, "RAG 客服未回傳可辨識的結果。");
  const answer = textValue(record, "answer");
  if (!answer) return invalidResponse(result, "RAG 客服回傳內容缺少 answer。");
  return {
    ok: true,
    status: result.status,
    requestId: result.requestId,
    data: {
      sessionId: textValue(record, "sessionId") || input.sessionId,
      answer,
    },
  };
}
