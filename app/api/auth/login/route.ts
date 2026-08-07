import { cookies } from "next/headers";
import { z } from "zod";
import { authenticateAccount, createSessionCookieValue, DEMO_SESSION_COOKIE, DEMO_SESSION_MAX_AGE } from "@/src/lib/demo-auth";

const schema = z.object({
  role: z.enum(["buyer", "seller"]),
  account: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, message: "請填寫帳號、密碼並選擇登入角色。" }, { status: 400 });
  }

  try {
    const session = await authenticateAccount(parsed.data.role, parsed.data.account, parsed.data.password);
    if (!session) {
      return Response.json({ ok: false, message: "帳號、密碼或角色不正確。" }, { status: 401 });
    }

    (await cookies()).set(DEMO_SESSION_COOKIE, await createSessionCookieValue(session), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DEMO_SESSION_MAX_AGE,
    });

    return Response.json({ ok: true, redirectTo: session.role === "seller" ? "/seller" : "/products" });
  } catch {
    return Response.json({ ok: false, message: "會員服務暫時無法使用，請稍後重試。" }, { status: 503 });
  }
}
