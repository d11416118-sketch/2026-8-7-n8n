"use client";

import Link from "next/link";
import { FormEvent, useMemo, useRef, useState } from "react";
import { ArrowLeft, LockKeyhole, Minus, PackageOpen, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useCart } from "@/src/components/cart-provider";
import { EmptyState, ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type ApiResult = { ok: boolean; data?: { orderId: string; status: string; message: string; automationStatus: "connected" | "fallback" }; error?: { code: string; message: string } };

export default function CartPage() {
  const { lines, total, update, remove, clear } = useCart();
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [result, setResult] = useState<ApiResult["data"]>();
  const [error, setError] = useState<ApiResult["error"]>();
  const idempotencyKey = useRef(crypto.randomUUID());
  const groups = useMemo(() => Object.entries(lines.reduce<Record<string, typeof lines>>((all, line) => { (all[line.storeId] ||= []).push(line); return all; }, {})), [lines]);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length) return;
    const form = new FormData(event.currentTarget);
    setState("loading"); setError(undefined);
    try {
      const response = await fetch("/api/integrations/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        customer: { name: form.get("name"), email: form.get("email"), phone: form.get("phone"), address: form.get("address") },
        items: lines.map((line) => ({ productId: line.id, storeId: line.storeId, name: line.name, price: line.price, quantity: line.quantity })),
        total, idempotencyKey: idempotencyKey.current,
      }) });
      const data = await response.json() as ApiResult;
      if (!data.ok) throw data.error;
      setResult(data.data); setState("success"); clear();
    } catch (reason) {
      const known = reason as ApiResult["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "訂單未送出，請勿重複提交。" }); setState("error");
    }
  }

  return <div className="content-wrap cart-page">
    <PageHeading eyebrow="CHECKOUT" title="購物車與結帳" description="訂單會先安全寫入 FlowMart，再同步至 WF_01；即使 n8n 暫時離線也不會遺失訂單。" action={<WorkflowTag id="WF_01" label="New Order" />} />
    {state === "success" && result ? <div className="order-success panel"><SuccessState title={result.automationStatus === "connected" ? "訂單已建立並同步 n8n" : "訂單已由站內流程建立"} detail={result.message} /><span>訂單編號</span><strong>{result.orderId}</strong><p>目前狀態：{result.status}。賣家可立即在訂單管理與 Dashboard 查看這筆資料。</p><div><Link className="primary-cta" href="/products">繼續逛逛</Link><Link className="text-cta" href="/support?contact=seller">聯絡賣家</Link></div></div> : !lines.length ? <EmptyState icon={<PackageOpen size={34} />} title="購物車還是空的" detail="先去挑選商品，或讓 AI 依照需求推薦。" /> : <form className="checkout-layout" onSubmit={checkout}>
      <section className="cart-lines">
        {groups.map(([storeId, items]) => <div className="store-group panel" key={storeId}><div className="store-group-head"><div><span>FM</span><div><strong>{storeId === "store_001" ? "好日選物" : "日用研究所"}</strong><small>{storeId}</small></div></div><small>{items.length} 項商品</small></div>{items.map((line) => <article className="cart-line" key={line.id}><div className={`cart-thumb ${line.accent}`}>{line.name.slice(0, 2).toUpperCase()}</div><div className="cart-line-copy"><span>{line.category}</span><h3>{line.name}</h3><small>單價 NT$ {line.price.toLocaleString("zh-TW")}</small></div><div className="quantity-control"><button type="button" onClick={() => update(line.id, line.quantity - 1)} aria-label="減少數量"><Minus size={14} /></button><span>{line.quantity}</span><button type="button" onClick={() => update(line.id, line.quantity + 1)} aria-label="增加數量"><Plus size={14} /></button></div><strong>NT$ {(line.price * line.quantity).toLocaleString("zh-TW")}</strong><button type="button" className="remove-line" onClick={() => remove(line.id)} aria-label={`移除 ${line.name}`}><Trash2 size={16} /></button></article>)}</div>)}
        <Link className="continue-link" href="/products"><ArrowLeft size={16} />繼續購物</Link>
      </section>
      <aside className="checkout-panel panel"><h2>收件與訂單資料</h2><label>收件人<input name="name" defaultValue="王小美" required /></label><div className="two-fields"><label>電子郵件<input name="email" type="email" defaultValue="buyer@example.com" required /></label><label>手機<input name="phone" defaultValue="0912345678" required /></label></div><label>配送地址<input name="address" defaultValue="台北市信義區市府路 1 號" required /></label><div className="price-lines"><span>商品小計<strong>NT$ {total.toLocaleString("zh-TW")}</strong></span><span>運費<strong>免運</strong></span><span className="grand-total">合計<strong>NT$ {total.toLocaleString("zh-TW")}</strong></span></div>{state === "loading" && <LoadingState label="正在建立訂單並同步自動化…" />}{state === "error" && error && <ErrorState message={error.message} code={error.code} />}<button className="submit-flow" disabled={state === "loading"}><LockKeyhole size={17} />確認送出訂單</button><p className="secure-note"><ShieldCheck size={15} />站內訂單具有防重複機制，n8n 離線時也能正常完成。</p></aside>
    </form>}
  </div>;
}
