import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type DemoRole = "buyer" | "seller";

export type DemoSession = {
  role: DemoRole;
  account: string;
  displayName: string;
};

export const DEMO_SESSION_COOKIE = "flowmart_demo_session";

const DEMO_ACCOUNTS: Record<DemoRole, { account: string; password: string; displayName: string }> = {
  buyer: { account: "buyer_001", password: "demo1234", displayName: "示範買家" },
  seller: { account: "seller_001", password: "demo1234", displayName: "好日選物" },
};

const SESSION_VALUES: Record<DemoRole, string> = {
  buyer: "buyer:buyer_001",
  seller: "seller:seller_001",
};

export function authenticateDemoAccount(role: DemoRole, account: string, password: string): DemoSession | null {
  const expected = DEMO_ACCOUNTS[role];
  if (account.trim() !== expected.account || password !== expected.password) return null;
  return { role, account: expected.account, displayName: expected.displayName };
}

export function demoSessionCookieValue(role: DemoRole) {
  return SESSION_VALUES[role];
}

export async function getDemoSession(): Promise<DemoSession | null> {
  const value = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  const role = value === SESSION_VALUES.buyer ? "buyer" : value === SESSION_VALUES.seller ? "seller" : null;
  if (!role) return null;
  const account = DEMO_ACCOUNTS[role];
  return { role, account: account.account, displayName: account.displayName };
}

export async function requireDemoRole(role: DemoRole, returnTo: string): Promise<DemoSession> {
  const session = await getDemoSession();
  if (!session) redirect(`/login?return_to=${encodeURIComponent(returnTo)}`);
  if (session.role !== role) redirect(session.role === "seller" ? "/seller" : "/products");
  return session;
}

export async function requireApiRole(role: DemoRole): Promise<Response | null> {
  const session = await getDemoSession();
  if (!session) {
    return Response.json({ ok: false, error: { code: "AUTH_REQUIRED", message: "請先登入 FlowMart。", retryable: false } }, { status: 401 });
  }
  if (session.role !== role) {
    return Response.json({ ok: false, error: { code: "ROLE_FORBIDDEN", message: "此帳號角色無法使用這項功能。", retryable: false } }, { status: 403 });
  }
  return null;
}

