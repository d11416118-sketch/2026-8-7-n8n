import type { N8nCallResult } from "./n8n/base";

export function integrationResponse<T>(result: N8nCallResult<T>) {
  return Response.json(result, { status: result.ok ? 200 : result.status || 500 });
}

export function validationError(issues: unknown) {
  return Response.json({ ok: false, status: 400, error: { code: "INVALID_REQUEST", message: "輸入資料不完整或格式不正確。", retryable: false, raw: issues }, requestId: crypto.randomUUID() }, { status: 400 });
}
