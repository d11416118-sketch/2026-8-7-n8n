import { z } from "zod";
import { askCustomerService } from "@/src/lib/n8n/wf04-customer-service";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { getDemoSession } from "@/src/lib/demo-auth";
import { recordAiSupport } from "@/src/lib/support";

const schema = z.object({
  question: z.string().trim().min(2).max(1000),
  sessionId: z.string().trim().min(4).max(100),
});

export async function POST(request: Request) {
  const session = await getDemoSession();
  if (!session) return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。" } }, { status: 401 });
  if (session.role !== "buyer") return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "只有買家可以使用智慧客服。" } }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error.flatten());
  const result = await askCustomerService(parsed.data);
  try {
    await recordAiSupport({
      buyerAccount: session.account,
      sessionId: parsed.data.sessionId,
      question: parsed.data.question,
      answer: result.ok ? result.data.answer : result.error.message,
      status: result.ok ? "success" : "error",
    });
  } catch {
    // Logging must never prevent the customer from receiving the RAG answer.
  }
  return integrationResponse(result);
}
