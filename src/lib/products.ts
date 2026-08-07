import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sellerProducts } from "@/db/schema";
import type { DemoSession } from "@/src/lib/demo-auth";
import type { Product } from "@/src/data/demo";

export const PRODUCT_ACCENTS = ["mint", "sun", "lilac", "sky", "coral", "ink"] as const;
export type ProductAccent = typeof PRODUCT_ACCENTS[number];

export type NewProductInput = {
  name: string;
  category: string;
  price: number;
  stock: number;
  accent: ProductAccent;
  eyebrow: string;
  description: string;
  features: string[];
  status: "published" | "draft";
};

function toProduct(row: typeof sellerProducts.$inferSelect): Product {
  let features: string[] = [];
  try {
    const parsed = JSON.parse(row.features);
    if (Array.isArray(parsed)) features = parsed.filter((item): item is string => typeof item === "string");
  } catch { /* Invalid legacy feature data is treated as empty. */ }

  return {
    id: row.id,
    storeId: row.storeId,
    name: row.name,
    category: row.category,
    price: row.price,
    stock: row.stock,
    accent: row.accent,
    eyebrow: row.eyebrow,
    description: row.description,
    features,
    status: row.status,
  };
}

export async function listCustomProducts(session: DemoSession) {
  const query = getDb().select().from(sellerProducts);
  const rows = session.role === "seller"
    ? await query.where(eq(sellerProducts.createdBy, session.account)).orderBy(desc(sellerProducts.createdAt))
    : await query.where(eq(sellerProducts.status, "published")).orderBy(desc(sellerProducts.createdAt));
  return rows.map(toProduct);
}

export async function createSellerProduct(session: DemoSession, input: NewProductInput) {
  const id = `prod_${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`;
  const [row] = await getDb().insert(sellerProducts).values({
    id,
    storeId: process.env.DEMO_STORE_ID || "store_001",
    createdBy: session.account,
    name: input.name.trim(),
    category: input.category.trim(),
    price: input.price,
    stock: input.stock,
    accent: input.accent,
    eyebrow: input.eyebrow.trim(),
    description: input.description.trim(),
    features: JSON.stringify(input.features),
    status: input.status,
  }).returning();
  return toProduct(row);
}
