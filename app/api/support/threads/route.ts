import { z } from "zod";
import { getDemoSession } from "@/src/lib/demo-auth";
import { createSupportThread, listSupportThreads, replyToSupportThread } from "@/src/lib/support";

const messageSchema = z.object({
  threadId: z.string().trim().min(8).max(80).optional(),
  subject: z.string().trim().min(2).max(100).optional(),
  message: z.string().trim().min(1).max(2000),
  storeId: z.string().trim().max(80).optional(),
  productId: z.string().trim().max(80).optional(),
  productName: z.string().trim().max(120).optional(),
});

export async function GET() {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  try {
    return Response.json({ ok: true, data: await listSupportThreads(session) });
  } catch {
    return Response.json({ ok: false, error: { code: "SUPPORT_LIST_FAILED", message: "暫時無法讀取客服訊息。" } }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: { code: "INVALID_MESSAGE", message: "請輸入要傳送的訊息。" } }, { status: 400 });

  try {
    if (parsed.data.threadId) {
      const thread = await replyToSupportThread(session, parsed.data.threadId, parsed.data.message);
      if (!thread) return Response.json({ ok: false, error: { code: "THREAD_NOT_FOUND", message: "找不到這個客服對話。" } }, { status: 404 });
      return Response.json({ ok: true, data: thread });
    }
    if (session.role !== "buyer") return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "只有買家可以建立新客服對話。" } }, { status: 403 });
    if (!parsed.data.subject) return Response.json({ ok: false, error: { code: "SUBJECT_REQUIRED", message: "請填寫聯絡主旨。" } }, { status: 400 });
    const thread = await createSupportThread(session, {
      subject: parsed.data.subject,
      message: parsed.data.message,
      storeId: parsed.data.storeId,
      productId: parsed.data.productId,
      productName: parsed.data.productName,
    });
    return Response.json({ ok: true, data: thread }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: { code: "SUPPORT_SEND_FAILED", message: "訊息暫時無法送出，請稍後再試。" } }, { status: 503 });
  }
}
