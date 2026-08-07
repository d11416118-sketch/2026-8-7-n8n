import { z } from "zod";
import { getDemoSession } from "@/src/lib/demo-auth";
import { products as demoProducts } from "@/src/data/demo";
import { createSellerProduct, listCustomProducts, PRODUCT_ACCENTS } from "@/src/lib/products";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(30),
  price: z.number().int().nonnegative().max(10_000_000),
  stock: z.number().int().nonnegative().max(1_000_000),
  accent: z.enum(PRODUCT_ACCENTS),
  eyebrow: z.string().trim().min(1).max(30),
  description: z.string().trim().min(5).max(500),
  features: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
  status: z.enum(["published", "draft"]),
});

function authError(status: 401 | 403, code: string, message: string) {
  return Response.json({ ok: false, error: { code, message } }, { status });
}

export async function GET() {
  const session = await getDemoSession();
  if (!session) return authError(401, "AUTH_REQUIRED", "請先登入 FlowMart。");

  try {
    const customProducts = await listCustomProducts(session);
    const baseProducts = session.role === "buyer"
      ? demoProducts.filter((product) => product.status !== "draft")
      : demoProducts;
    return Response.json({ ok: true, data: [...baseProducts, ...customProducts] });
  } catch {
    return Response.json({ ok: false, error: { code: "PRODUCT_LIST_FAILED", message: "暫時無法讀取商品清單。" } }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await getDemoSession();
  if (!session) return authError(401, "AUTH_REQUIRED", "請先登入 FlowMart。");
  if (session.role !== "seller") return authError(403, "ROLE_FORBIDDEN", "只有賣家可以新增商品。");

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, error: { code: "INVALID_PRODUCT", message: "請確認商品名稱、價格、庫存與商品內容均已正確填寫。" } }, { status: 400 });
  }

  try {
    const product = await createSellerProduct(session, parsed.data);
    return Response.json({ ok: true, data: product }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: { code: "PRODUCT_CREATE_FAILED", message: "商品未能儲存，請稍後重試。" } }, { status: 503 });
  }
}
