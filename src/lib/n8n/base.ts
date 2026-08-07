export type N8nError = {
  code: string;
  message: string;
  retryable: boolean;
  raw?: unknown;
};

export type N8nCallResult<T> =
  | { ok: true; data: T; status: number; requestId: string }
  | { ok: false; error: N8nError; status: number; requestId: string };

type N8nRequest = {
  envKey: string;
  method?: "GET" | "POST";
  body?: unknown | FormData;
};

function errorResult(requestId: string, status: number, code: string, message: string, retryable: boolean, raw?: unknown): N8nCallResult<never> {
  return { ok: false, status, requestId, error: { code, message, retryable, ...(raw === undefined ? {} : { raw }) } };
}

function statusError(status: number) {
  if (status === 404) return ["WORKFLOW_NOT_ACTIVE_OR_URL_WRONG", "此自動化流程尚未啟用，或 Webhook 網址不正確。", true] as const;
  if (status === 401 || status === 403) return ["N8N_AUTH_FAILED", "n8n 驗證失敗，請檢查 Webhook 認證設定。", false] as const;
  if (status >= 500) return ["WORKFLOW_EXECUTION_FAILED", "n8n 工作流執行失敗，請查看 execution 紀錄。", true] as const;
  return ["WORKFLOW_REQUEST_FAILED", `n8n 回傳 HTTP ${status}。`, status === 408 || status === 429] as const;
}

export async function callN8n<T>({ envKey, method = "POST", body }: N8nRequest): Promise<N8nCallResult<T>> {
  const requestId = crypto.randomUUID();
  const url = process.env[envKey];
  if (!url) return errorResult(requestId, 503, "WORKFLOW_NOT_CONFIGURED", `${envKey} 尚未設定，請填入 n8n production webhook 完整網址。`, false);

  const timeout = Number(process.env.N8N_TIMEOUT_MS || 60000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number.isFinite(timeout) ? timeout : 60000);
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const response = await fetch(url, {
      method,
      signal: controller.signal,
      headers: body !== undefined && !isForm ? { "content-type": "application/json; charset=utf-8", "x-flowmart-request-id": requestId } : { "x-flowmart-request-id": requestId },
      body: method === "GET" || body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      cache: "no-store",
    });
    const rawText = await response.text();
    let data: unknown = null;
    if (rawText) {
      try { data = JSON.parse(rawText); }
      catch { return errorResult(requestId, response.status, "INVALID_WORKFLOW_RESPONSE", "n8n 回傳的內容不是有效 JSON。", true, rawText.slice(0, 500)); }
    }

    if (!response.ok) {
      const [code, message, retryable] = statusError(response.status);
      const serverMessage = asRecord(data)?.message ?? asRecord(data)?.error;
      return errorResult(requestId, response.status, code, typeof serverMessage === "string" ? serverMessage : message, retryable, data);
    }

    const record = asRecord(data);
    if (record?.success === false) {
      const error = asRecord(record.error);
      return errorResult(
        requestId,
        response.status,
        String(record.error_code ?? error?.code ?? "WORKFLOW_REPORTED_FAILURE"),
        String(record.message ?? error?.message ?? "n8n 工作流回報失敗。"),
        Boolean(record.retryable ?? error?.retryable ?? false),
        data,
      );
    }
    return { ok: true, data: data as T, status: response.status, requestId };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return errorResult(requestId, 504, "N8N_TIMEOUT", "流程處理時間較長，請稍後重試。", true);
    return errorResult(requestId, 502, "N8N_NETWORK_ERROR", "無法連線到 n8n，請確認主機與網路狀態。", true, error instanceof Error ? error.message : error);
  } finally {
    clearTimeout(timer);
  }
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function payloadRecord(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) return asRecord(value[0]);
  const root = asRecord(value);
  if (!root) return null;
  return asRecord(root.data) ?? asRecord(root.result) ?? asRecord(root.output) ?? root;
}

export function invalidResponse<T>(source: N8nCallResult<unknown>, message: string): N8nCallResult<T> {
  if (!source.ok) return source;
  return { ok: false, status: 502, requestId: source.requestId, error: { code: "INVALID_WORKFLOW_RESPONSE", message, retryable: true, raw: source.data } };
}

export function textValue(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) if (typeof record[key] === "string") return record[key] as string;
  return "";
}

export function numberValue(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = Number(record[key]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}
