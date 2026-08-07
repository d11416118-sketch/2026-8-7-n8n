import { cookies } from "next/headers";
import { z } from "zod";
import { authenticateDemoAccount, DEMO_SESSION_COOKIE, demoSessionCookieValue } from "@/src/lib/demo-auth";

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

  const session = authenticateDemoAccount(parsed.data.role, parsed.data.account, parsed.data.password);
  if (!session) {
    return Response.json({ ok: false, message: "帳號、密碼或角色不正確。" }, { status: 401 });
  }

  (await cookies()).set(DEMO_SESSION_COOKIE, demoSessionCookieValue(session.role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return Response.json({ ok: true, redirectTo: session.role === "seller" ? "/seller" : "/products" });
}

