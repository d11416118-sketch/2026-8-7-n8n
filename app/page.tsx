import { redirect } from "next/navigation";
import { getDemoSession } from "@/src/lib/demo-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getDemoSession();
  redirect(session?.role === "seller" ? "/seller" : session?.role === "buyer" ? "/products" : "/login");
}
