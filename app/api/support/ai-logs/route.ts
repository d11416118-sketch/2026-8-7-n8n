import { getDemoSession } from "@/src/lib/demo-auth";
import { listAiSupportLogs } from "@/src/lib/support";

export async function GET() {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  if (session.role !== "seller") return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "只有賣家可以查看客服紀錄。" } }, { status: 403 });
  try {
    return Response.json({ ok: true, data: await listAiSupportLogs() });
  } catch {
    return Response.json({ ok: false, error: { code: "AI_LOG_LIST_FAILED", message: "暫時無法讀取 AI 客服紀錄。" } }, { status: 503 });
  }
}
