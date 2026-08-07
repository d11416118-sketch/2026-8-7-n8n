import { cookies } from "next/headers";
import { z } from "zod";
import {
  AccountAlreadyExistsError,
  createSessionCookieValue,
  DEMO_SESSION_COOKIE,
  DEMO_SESSION_MAX_AGE,
  registerAccount,
} from "@/src/lib/demo-auth";

const schema = z.object({
  role: z.enum(["buyer", "seller"]),
  displayName: z.string().trim().min(2).max(40),
  account: z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_]+$/),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, message: "請填妥資料；帳號限 3–32 個英文字母、數字或底線，密碼至少 8 碼。" }, { status: 400 });
  }

  try {
    const session = await registerAccount(parsed.data);
    (await cookies()).set(DEMO_SESSION_COOKIE, await createSessionCookieValue(session), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DEMO_SESSION_MAX_AGE,
    });

    return Response.json({ ok: true, redirectTo: session.role === "seller" ? "/seller" : "/products" }, { status: 201 });
  } catch (error) {
    if (error instanceof AccountAlreadyExistsError) {
      return Response.json({ ok: false, message: error.message }, { status: 409 });
    }
    return Response.json({ ok: false, message: "註冊服務暫時無法使用，請稍後重試。" }, { status: 503 });
  }
}
