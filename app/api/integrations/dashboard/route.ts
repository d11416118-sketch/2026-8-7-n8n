import { requireApiRole } from "@/src/lib/demo-auth";
import { buildDashboard } from "@/src/lib/dashboard";

export async function GET() {
  const unauthorized = await requireApiRole("seller");
  if (unauthorized) return unauthorized;
  try {
    return Response.json({ ok: true, data: await buildDashboard() });
  } catch {
    return Response.json({ ok: false, error: { code: "DASHBOARD_FAILED", message: "暫時無法整理營運資料。" } }, { status: 503 });
  }
}
