import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { CartProvider } from "@/src/components/cart-provider";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  const title = "FlowMart 智營市集";
  const description = "以 n8n 驅動訂單、智慧推薦、RAG 客服與營運 KPI 的中小企業智慧市集。";
  return {
    metadataBase: new URL(origin),
    title: { default: title, template: "%s｜FlowMart" },
    description,
    openGraph: { title, description, type: "website", images: [{ url: `${origin}/og.png`, width: 1732, height: 908, alt: "FlowMart，把每一次成交交給流程好好接住" }] },
    twitter: { card: "summary_large_image", title, description, images: [`${origin}/og.png`] },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body><CartProvider>{children}</CartProvider></body>
    </html>
  );
}
