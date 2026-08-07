import { getDashboard } from "@/src/lib/n8n/wf05-dashboard";
import { integrationResponse } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

export async function GET() {
  const unauthorized = await requireApiRole("seller");
  if (unauthorized) return unauthorized;
  return integrationResponse(await getDashboard());
}
