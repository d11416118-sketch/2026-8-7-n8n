import { BuyerShell } from "@/src/components/app-shell";
import { requireDemoRole } from "@/src/lib/demo-auth";

export const dynamic = "force-dynamic";

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireDemoRole("buyer", "/products");
  return <BuyerShell accountName={session.displayName}>{children}</BuyerShell>;
}
