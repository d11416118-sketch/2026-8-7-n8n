import { redirect } from "next/navigation";
import { getDemoSession } from "@/src/lib/demo-auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getDemoSession();
  if (session) redirect(session.role === "seller" ? "/seller" : "/products");
  return <LoginForm />;
}

