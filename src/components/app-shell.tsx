"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bot, Headphones, LayoutGrid, Package, ShoppingBag, ShoppingCart, Sparkles, Store } from "lucide-react";
import { useCart } from "./cart-provider";

const buyerLinks = [
  { href: "/products", label: "逛商品", icon: LayoutGrid },
  { href: "/ai/recommend", label: "AI 幫我找", icon: Sparkles },
  { href: "/support", label: "智慧客服", icon: Headphones },
];

const sellerLinks = [
  { href: "/seller", label: "營運總覽", icon: BarChart3 },
  { href: "/seller/products", label: "商品與知識庫", icon: Package },
  { href: "/seller/orders", label: "訂單", icon: ShoppingBag },
  { href: "/seller/support", label: "客服案件", icon: Bot },
];

function active(pathname: string, href: string) {
  return href === "/seller" ? pathname === href : pathname.startsWith(href);
}

export function BuyerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { count } = useCart();
  return (
    <div className="site-frame buyer-frame">
      <header className="topbar buyer-topbar">
        <Link className="brand" href="/">
          <span className="brand-mark"><span /></span>
          <span>FlowMart<small>智營市集</small></span>
        </Link>
        <nav className="main-nav" aria-label="買家導覽">
          {buyerLinks.map(({ href, label, icon: Icon }) => (
            <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={17} />{label}</Link>
          ))}
        </nav>
        <div className="top-actions">
          <Link className="mode-switch" href="/seller"><Store size={16} />賣家後台</Link>
          <Link className="cart-button" href="/cart" aria-label={`購物車，共 ${count} 件商品`}><ShoppingCart size={19} /><span>{count}</span></Link>
        </div>
      </header>
      <main>{children}</main>
      <nav className="mobile-nav" aria-label="行動版買家導覽">
        {[...buyerLinks, { href: "/cart", label: "購物車", icon: ShoppingCart }].map(({ href, label, icon: Icon }) => (
          <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={18} /><span>{label}</span></Link>
        ))}
      </nav>
    </div>
  );
}

export function SellerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="site-frame seller-frame">
      <aside className="seller-sidebar">
        <Link className="brand seller-brand" href="/seller">
          <span className="brand-mark"><span /></span>
          <span>FlowMart<small>Seller Studio</small></span>
        </Link>
        <div className="store-chip"><span>FM</span><div><strong>好日選物</strong><small>store_001</small></div></div>
        <nav className="seller-nav" aria-label="賣家導覽">
          {sellerLinks.map(({ href, label, icon: Icon }) => (
            <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={18} />{label}</Link>
          ))}
        </nav>
        <div className="automation-note">
          <span className="pulse-dot" />
          <div><strong>n8n 自動化核心</strong><small>5 條工作流待環境連線</small></div>
        </div>
        <Link className="back-to-store" href="/products">返回買家商城 →</Link>
      </aside>
      <div className="seller-main">
        <header className="seller-mobile-head"><Link className="brand" href="/seller"><span className="brand-mark"><span /></span><span>FlowMart</span></Link><Link href="/products">買家商城</Link></header>
        <main>{children}</main>
      </div>
      <nav className="mobile-nav seller-mobile-nav" aria-label="行動版賣家導覽">
        {sellerLinks.map(({ href, label, icon: Icon }) => (
          <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={18} /><span>{label}</span></Link>
        ))}
      </nav>
    </div>
  );
}
