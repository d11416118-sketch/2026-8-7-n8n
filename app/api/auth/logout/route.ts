import { cookies } from "next/headers";
import { DEMO_SESSION_COOKIE, revokeSessionCookieValue } from "@/src/lib/demo-auth";

export async function POST() {
  const cookieStore = await cookies();
  const value = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  try { await revokeSessionCookieValue(value); } catch { /* The cookie is still cleared below. */ }
  cookieStore.set(DEMO_SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return Response.json({ ok: true });
}
