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
