import { cookies } from "next/headers";
import { DEMO_SESSION_COOKIE } from "@/src/lib/demo-auth";

export async function POST() {
  (await cookies()).set(DEMO_SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return Response.json({ ok: true });
}

