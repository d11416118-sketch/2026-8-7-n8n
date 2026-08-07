"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Headphones, LayoutGrid, MessageSquareText, Package, ShoppingBag, ShoppingCart, Sparkles, UserRound } from "lucide-react";
import { useCart } from "./cart-provider";
import { LogoutButton } from "./logout-button";

const buyerLinks = [
  { href: "/products", label: "逛商品", icon: LayoutGrid },
  { href: "/ai/recommend", label: "AI 幫我找", icon: Sparkles },
  { href: "/cart", label: "購物車", icon: ShoppingCart },
  { href: "/support", label: "智慧客服", icon: Headphones },
];

const sellerLinks = [
  { href: "/seller", label: "營運總覽", icon: BarChart3 },
  { href: "/seller/products", label: "商品與知識庫", icon: Package },
  { href: "/seller/orders", label: "訂單", icon: ShoppingBag },
  { href: "/seller/support", label: "客服紀錄", icon: MessageSquareText },
];

function active(pathname: string, href: string) {
  return href === "/seller" ? pathname === href : pathname.startsWith(href);
}

export function BuyerShell({ children, accountName }: { children: React.ReactNode; accountName: string }) {
  const pathname = usePathname();
  const { count } = useCart();
  return (
    <div className="site-frame buyer-frame">
      <header className="topbar buyer-topbar">
        <Link className="brand" href="/products">
          <span className="brand-mark"><span /></span>
          <span>FlowMart<small>智營市集</small></span>
        </Link>
        <nav className="main-nav" aria-label="買家導覽">
          {buyerLinks.map(({ href, label, icon: Icon }) => (
            <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={17} />{label}</Link>
          ))}
        </nav>
        <div className="top-actions">
          <span className="account-pill"><UserRound size={15} />{accountName}</span>
          <Link className="cart-button" href="/cart" aria-label={`購物車，共 ${count} 件商品`}><ShoppingCart size={19} /><span>{count}</span></Link>
          <LogoutButton compact />
        </div>
      </header>
      <main>{children}</main>
      <nav className="mobile-nav" aria-label="行動版買家導覽">
        {buyerLinks.map(({ href, label, icon: Icon }) => (
          <Link className={active(pathname, href) ? "active" : ""} href={href} key={href}><Icon size={18} /><span>{label}</span></Link>
        ))}
      </nav>
    </div>
  );
}

export function SellerShell({ children, accountName }: { children: React.ReactNode; accountName: string }) {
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
          <div><strong>n8n + 站內備援</strong><small>流程離線時功能仍可使用</small></div>
        </div>
        <div className="seller-account"><span><UserRound size={15} />{accountName}</span><LogoutButton /></div>
      </aside>
      <div className="seller-main">
        <header className="seller-mobile-head"><Link className="brand" href="/seller"><span className="brand-mark"><span /></span><span>FlowMart</span></Link><LogoutButton /></header>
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
