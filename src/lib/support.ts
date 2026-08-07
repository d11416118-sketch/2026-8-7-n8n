import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { aiSupportLogs, supportMessages, supportThreads } from "@/db/schema";
import type { DemoSession } from "@/src/lib/demo-auth";

export type SupportMessageView = {
  id: string;
  senderRole: "buyer" | "seller";
  senderAccount: string;
  body: string;
  createdAt: string;
};

export type SupportThreadView = {
  id: string;
  buyerAccount: string;
  buyerName: string;
  storeId: string;
  subject: string;
  productId?: string;
  productName?: string;
  status: "open" | "closed";
  lastMessageAt: string;
  messages: SupportMessageView[];
};

function messageView(row: typeof supportMessages.$inferSelect): SupportMessageView {
  return {
    id: row.id,
    senderRole: row.senderRole,
    senderAccount: row.senderAccount,
    body: row.body,
    createdAt: row.createdAt,
  };
}

async function threadView(row: typeof supportThreads.$inferSelect): Promise<SupportThreadView> {
  const messages = await getDb().select().from(supportMessages)
    .where(eq(supportMessages.threadId, row.id))
    .orderBy(asc(supportMessages.createdAt));
  return {
    id: row.id,
    buyerAccount: row.buyerAccount,
    buyerName: row.buyerName,
    storeId: row.storeId,
    subject: row.subject,
    productId: row.productId ?? undefined,
    productName: row.productName ?? undefined,
    status: row.status,
    lastMessageAt: row.lastMessageAt,
    messages: messages.map(messageView),
  };
}

export async function listSupportThreads(session: DemoSession) {
  const query = getDb().select().from(supportThreads);
  const rows = session.role === "buyer"
    ? await query.where(eq(supportThreads.buyerAccount, session.account)).orderBy(desc(supportThreads.lastMessageAt))
    : await query.where(eq(supportThreads.storeId, process.env.DEMO_STORE_ID || "store_001")).orderBy(desc(supportThreads.lastMessageAt));
  return Promise.all(rows.map(threadView));
}

export async function createSupportThread(session: DemoSession, input: {
  subject: string;
  message: string;
  storeId?: string;
  productId?: string;
  productName?: string;
}) {
  const id = `ticket_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const now = new Date().toISOString();
  const [thread] = await getDb().insert(supportThreads).values({
    id,
    buyerAccount: session.account,
    buyerName: session.displayName,
    sellerAccount: "seller_001",
    storeId: input.storeId || process.env.DEMO_STORE_ID || "store_001",
    subject: input.subject.trim(),
    productId: input.productId?.trim() || null,
    productName: input.productName?.trim() || null,
    lastMessageAt: now,
  }).returning();
  await getDb().insert(supportMessages).values({
    id: `msg_${crypto.randomUUID().replaceAll("-", "").slice(0, 14)}`,
    threadId: id,
    senderRole: "buyer",
    senderAccount: session.account,
    body: input.message.trim(),
    createdAt: now,
  });
  return threadView(thread);
}

export async function replyToSupportThread(session: DemoSession, threadId: string, body: string) {
  const [thread] = await getDb().select().from(supportThreads).where(eq(supportThreads.id, threadId)).limit(1);
  if (!thread) return null;
  const allowed = session.role === "seller"
    ? thread.storeId === (process.env.DEMO_STORE_ID || "store_001")
    : thread.buyerAccount === session.account;
  if (!allowed) return null;

  const now = new Date().toISOString();
  await getDb().insert(supportMessages).values({
    id: `msg_${crypto.randomUUID().replaceAll("-", "").slice(0, 14)}`,
    threadId,
    senderRole: session.role,
    senderAccount: session.account,
    body: body.trim(),
    createdAt: now,
  });
  const [updated] = await getDb().update(supportThreads).set({ lastMessageAt: now, status: "open" })
    .where(eq(supportThreads.id, threadId)).returning();
  return threadView(updated);
}

export async function recordAiSupport(input: {
  buyerAccount: string;
  sessionId: string;
  question: string;
  answer: string;
  status: "success" | "error";
}) {
  await getDb().insert(aiSupportLogs).values({
    id: `rag_${crypto.randomUUID().replaceAll("-", "").slice(0, 14)}`,
    buyerAccount: input.buyerAccount,
    sessionId: input.sessionId,
    question: input.question,
    answer: input.answer,
    status: input.status,
  });
}

export async function listAiSupportLogs() {
  return getDb().select().from(aiSupportLogs).orderBy(desc(aiSupportLogs.createdAt)).limit(100);
}
