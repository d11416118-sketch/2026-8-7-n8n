"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/src/data/demo";

export type CartLine = Product & { quantity: number };

type CartContextValue = {
  lines: CartLine[];
  count: number;
  total: number;
  add: (product: Product) => void;
  update: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("flowmart-cart");
        if (saved) setLines(JSON.parse(saved));
      } catch {
        window.localStorage.removeItem("flowmart-cart");
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem("flowmart-cart", JSON.stringify(lines));
  }, [lines, ready]);

  const value = useMemo<CartContextValue>(() => ({
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    add: (product) => setLines((current) => {
      const found = current.find((line) => line.id === product.id);
      return found
        ? current.map((line) => line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { ...product, quantity: 1 }];
    }),
    update: (id, quantity) => setLines((current) => current
      .map((line) => line.id === id ? { ...line, quantity } : line)
      .filter((line) => line.quantity > 0)),
    remove: (id) => setLines((current) => current.filter((line) => line.id !== id)),
    clear: () => setLines([]),
  }), [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
