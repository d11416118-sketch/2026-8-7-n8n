import { getDashboard } from "@/src/lib/n8n/wf05-dashboard";
import { integrationResponse } from "@/src/lib/route-utils";

export async function GET() {
  return integrationResponse(await getDashboard());
}
