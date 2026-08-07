"use client";

import { ArrowUpRight, Check, Plus } from "lucide-react";
import type { Product } from "@/src/data/demo";
import { useCart } from "./cart-provider";
import { useState } from "react";

export function ProductCard({ product, onOpen }: { product: Product; onOpen?: (product: Product) => void }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  function addItem() {
    add(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article className="product-card">
      <button className={`product-visual ${product.accent}`} onClick={() => onOpen?.(product)} aria-label={`查看 ${product.name} 詳情`}>
        <span className="product-eyebrow">{product.eyebrow}</span>
        <span className="product-orbit orbit-one" /><span className="product-orbit orbit-two" />
        <span className="product-monogram">{product.name.slice(0, 2).toUpperCase()}</span>
        <ArrowUpRight className="visual-arrow" size={20} />
      </button>
      <div className="product-copy">
        <div className="product-meta"><span>{product.category}</span><span>庫存 {product.stock}</span></div>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-footer"><strong>NT$ {product.price.toLocaleString("zh-TW")}</strong><button className={added ? "added" : ""} onClick={addItem}>{added ? <Check size={17} /> : <Plus size={17} />}{added ? "已加入" : "加入"}</button></div>
      </div>
    </article>
  );
}
