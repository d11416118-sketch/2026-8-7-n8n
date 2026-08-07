import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { users, userSessions } from "@/db/schema";

export type DemoRole = "buyer" | "seller";

export type DemoSession = {
  role: DemoRole;
  account: string;
  displayName: string;
};

export const DEMO_SESSION_COOKIE = "flowmart_demo_session";
export const DEMO_SESSION_MAX_AGE = 60 * 60 * 8;

type AuthenticatedAccount = DemoSession & { userId: number | null };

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

const REGISTERED_SESSION_PREFIX = "registered:";
const PASSWORD_ITERATIONS = 120_000;

function bytesToBase64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}

function base64ToBytes(value: string) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function hashPassword(password: string, salt: Uint8Array) {
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const hash = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBuffer, iterations: PASSWORD_ITERATIONS },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(hash));
}

async function passwordMatches(password: string, salt: string, expectedHash: string) {
  const actualHash = await hashPassword(password, base64ToBytes(salt));
  if (actualHash.length !== expectedHash.length) return false;
  let difference = 0;
  for (let index = 0; index < actualHash.length; index += 1) {
    difference |= actualHash.charCodeAt(index) ^ expectedHash.charCodeAt(index);
  }
  return difference === 0;
}

function normalizeAccount(account: string) {
  return account.trim().toLowerCase();
}

export class AccountAlreadyExistsError extends Error {}

export async function registerAccount(input: {
  role: DemoRole;
  account: string;
  displayName: string;
  password: string;
}): Promise<AuthenticatedAccount> {
  const account = normalizeAccount(input.account);
  if (Object.values(DEMO_ACCOUNTS).some((demo) => demo.account === account)) {
    throw new AccountAlreadyExistsError("這個帳號已有人使用，請換一個帳號。");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(input.password, salt);

  try {
    const [user] = await getDb().insert(users).values({
      role: input.role,
      account,
      displayName: input.displayName.trim(),
      passwordHash,
      passwordSalt: bytesToBase64(salt),
    }).returning({ id: users.id });

    return {
      userId: user.id,
      role: input.role,
      account,
      displayName: input.displayName.trim(),
    };
  } catch (error) {
    const message = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : "";
    if (message.includes("UNIQUE constraint failed") || message.includes("idx_users_account")) {
      throw new AccountAlreadyExistsError("這個帳號已有人使用，請換一個帳號。");
    }
    throw error;
  }
}

export async function authenticateAccount(role: DemoRole, account: string, password: string): Promise<AuthenticatedAccount | null> {
  const demoSession = authenticateDemoAccount(role, account, password);
  if (demoSession) return { ...demoSession, userId: null };

  const normalizedAccount = normalizeAccount(account);
  const [user] = await getDb().select().from(users).where(and(
    eq(users.role, role),
    eq(users.account, normalizedAccount),
  )).limit(1);

  if (!user || !await passwordMatches(password, user.passwordSalt, user.passwordHash)) return null;
  return { userId: user.id, role: user.role, account: user.account, displayName: user.displayName };
}

export async function createSessionCookieValue(account: AuthenticatedAccount) {
  if (account.userId === null) return demoSessionCookieValue(account.role);

  const token = crypto.randomUUID();
  await getDb().insert(userSessions).values({
    token,
    userId: account.userId,
    expiresAt: Date.now() + DEMO_SESSION_MAX_AGE * 1000,
  });
  return `${REGISTERED_SESSION_PREFIX}${token}`;
}

export async function getDemoSession(): Promise<DemoSession | null> {
  const value = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  const role = value === SESSION_VALUES.buyer ? "buyer" : value === SESSION_VALUES.seller ? "seller" : null;
  if (role) {
    const account = DEMO_ACCOUNTS[role];
    return { role, account: account.account, displayName: account.displayName };
  }

  if (!value?.startsWith(REGISTERED_SESSION_PREFIX)) return null;
  const token = value.slice(REGISTERED_SESSION_PREFIX.length);
  const [session] = await getDb().select({
    role: users.role,
    account: users.account,
    displayName: users.displayName,
  }).from(userSessions).innerJoin(users, eq(userSessions.userId, users.id)).where(and(
    eq(userSessions.token, token),
    gt(userSessions.expiresAt, Date.now()),
  )).limit(1);

  return session ?? null;
}

export async function revokeSessionCookieValue(value: string | undefined) {
  if (!value?.startsWith(REGISTERED_SESSION_PREFIX)) return;
  const token = value.slice(REGISTERED_SESSION_PREFIX.length);
  await getDb().delete(userSessions).where(eq(userSessions.token, token));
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
