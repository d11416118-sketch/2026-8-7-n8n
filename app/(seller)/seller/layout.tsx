import { SellerShell } from "@/src/components/app-shell";
import { requireDemoRole } from "@/src/lib/demo-auth";

export const dynamic = "force-dynamic";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireDemoRole("seller", "/seller");
  return <SellerShell accountName={session.displayName}>{children}</SellerShell>;
}
