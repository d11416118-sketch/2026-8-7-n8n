import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  role: text("role", { enum: ["buyer", "seller"] }).notNull(),
  account: text("account").notNull(),
  displayName: text("display_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("idx_users_account").on(table.account),
]);

export const userSessions = sqliteTable("user_sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const sellerProducts = sqliteTable("seller_products", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull(),
  createdBy: text("created_by").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  stock: integer("stock").notNull(),
  accent: text("accent", { enum: ["mint", "sun", "lilac", "sky", "coral", "ink"] }).notNull(),
  eyebrow: text("eyebrow").notNull(),
  description: text("description").notNull(),
  features: text("features").notNull(),
  status: text("status", { enum: ["published", "draft"] }).notNull().default("published"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_seller_products_created_by").on(table.createdBy),
  index("idx_seller_products_status").on(table.status),
]);

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  buyerAccount: text("buyer_account").notNull(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  total: integer("total").notNull(),
  items: text("items").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  status: text("status", { enum: ["paid", "awaiting_shipment", "shipped", "completed", "cancelled"] }).notNull().default("awaiting_shipment"),
  automationStatus: text("automation_status", { enum: ["connected", "fallback"] }).notNull().default("fallback"),
  automationReference: text("automation_reference"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("idx_orders_idempotency_key").on(table.idempotencyKey),
  index("idx_orders_buyer_account").on(table.buyerAccount),
  index("idx_orders_status_created_at").on(table.status, table.createdAt),
]);

export const supportThreads = sqliteTable("support_threads", {
  id: text("id").primaryKey(),
  buyerAccount: text("buyer_account").notNull(),
  buyerName: text("buyer_name").notNull(),
  sellerAccount: text("seller_account").notNull(),
  storeId: text("store_id").notNull(),
  subject: text("subject").notNull(),
  productId: text("product_id"),
  productName: text("product_name"),
  status: text("status", { enum: ["open", "closed"] }).notNull().default("open"),
  lastMessageAt: text("last_message_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_support_threads_buyer").on(table.buyerAccount, table.lastMessageAt),
  index("idx_support_threads_seller_status").on(table.sellerAccount, table.status, table.lastMessageAt),
]);

export const supportMessages = sqliteTable("support_messages", {
  id: text("id").primaryKey(),
  threadId: text("thread_id").notNull().references(() => supportThreads.id, { onDelete: "cascade" }),
  senderRole: text("sender_role", { enum: ["buyer", "seller"] }).notNull(),
  senderAccount: text("sender_account").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_support_messages_thread_created_at").on(table.threadId, table.createdAt),
]);

export const aiSupportLogs = sqliteTable("ai_support_logs", {
  id: text("id").primaryKey(),
  buyerAccount: text("buyer_account").notNull(),
  sessionId: text("session_id").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  status: text("status", { enum: ["success", "error"] }).notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_ai_support_logs_created_at").on(table.createdAt),
  index("idx_ai_support_logs_session").on(table.sessionId, table.createdAt),
]);
