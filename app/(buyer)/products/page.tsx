"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/src/components/product-card";
import { PageHeading } from "@/src/components/ui";
import { products as demoProducts, type Product } from "@/src/data/demo";
import { useCart } from "@/src/components/cart-provider";

export default function ProductsPage() {
  const [catalog, setCatalog] = useState<Product[]>(demoProducts);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const [selected, setSelected] = useState<Product | null>(null);
  const { add } = useCart();
  const categories = ["全部", ...new Set(catalog.map((product) => product.category))];
  const filtered = useMemo(() => catalog.filter((product) => (category === "全部" || product.category === category) && `${product.name}${product.description}`.toLowerCase().includes(query.toLowerCase())), [catalog, query, category]);

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { ok: boolean; data?: Product[] }) => { if (result.ok && result.data) setCatalog(result.data); })
      .catch(() => { /* Keep the bundled catalog available. */ });
  }, []);

  return <div className="content-wrap products-page">
    <PageHeading eyebrow="CURATED FOR YOUR DAY" title="找到剛剛好的日常裝備" description="從學習到通勤，每一件商品都保留清楚的價格、庫存與來源商店。" />
    <div className="catalog-toolbar">
      <label className="search-box"><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋商品或用途…" /><kbd>⌘ K</kbd></label>
      <div className="category-pills" aria-label="商品分類">{categories.map((item) => <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <button className="filter-button"><SlidersHorizontal size={17} />篩選</button>
    </div>
    <div className="catalog-count"><span>{filtered.length} 件選品</span><span>商品瀏覽資料為前端展示；AI 推薦結果只來自 WF_03</span></div>
    {filtered.length ? <div className="product-grid">{filtered.map((product) => <ProductCard key={product.id} product={product} onOpen={setSelected} />)}</div> : <div className="empty-state"><Search size={28} /><h3>沒有符合的商品</h3><p>換個關鍵字或分類試試看。</p></div>}
    {selected && <div className="modal-backdrop"><aside className="product-drawer" aria-modal="true" role="dialog"><button className="drawer-close" onClick={() => setSelected(null)} aria-label="關閉"><X /></button><div className={`drawer-visual ${selected.accent}`}><span>{selected.eyebrow}</span><strong>{selected.name.slice(0, 2).toUpperCase()}</strong></div><span className="section-kicker">{selected.category} · {selected.storeId}</span><h2>{selected.name}</h2><p>{selected.description}</p><ul>{selected.features.map((feature) => <li key={feature}>{feature}</li>)}</ul><div className="drawer-buy"><div><small>售價</small><strong>NT$ {selected.price.toLocaleString("zh-TW")}</strong></div><div className="drawer-actions"><Link href={`/support?contact=seller&productId=${encodeURIComponent(selected.id)}&productName=${encodeURIComponent(selected.name)}&storeId=${encodeURIComponent(selected.storeId)}`}>聯絡賣家</Link><button onClick={() => { add(selected); setSelected(null); }}>加入購物車</button></div></div></aside></div>}
  </div>;
}
