"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, CircleCheck, Clock3, PackageCheck, RefreshCw, Search, Truck, X } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type OrderStatus = "paid" | "awaiting_shipment" | "shipped" | "completed" | "cancelled";
type OrderItem = { productId: string; name: string; price: number; quantity: number };
type Order = { id: string; customerName: string; customerEmail: string; customerPhone: string; deliveryAddress: string; total: number; items: OrderItem[]; status: OrderStatus; automationStatus: "connected" | "fallback"; automationReference?: string; createdAt: string };
type ApiResult<T> = { ok: boolean; data?: T; error?: { code: string; message: string } };

const statusMeta: Record<OrderStatus, { label: string; icon: typeof Clock3 }> = {
  paid: { label: "已付款", icon: PackageCheck },
  awaiting_shipment: { label: "待出貨", icon: Clock3 },
  shipped: { label: "已出貨", icon: Truck },
  completed: { label: "已完成", icon: CircleCheck },
  cancelled: { label: "已取消", icon: X },
};

function timeLabel(value: string) {
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [query, setQuery] = useState("");
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState<ApiResult<never>["error"]>();
  const [updateState, setUpdateState] = useState<"idle" | "loading" | "error">("idle");

  const load = useCallback(async () => {
    setState("loading");
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      const result = await response.json() as ApiResult<Order[]>;
      if (!result.ok) throw result.error;
      setOrders(result.data || []);
      setState("success");
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setError({ code: known?.code || "ORDER_LIST_FAILED", message: known?.message || "訂單暫時無法讀取。" });
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const visible = useMemo(() => orders.filter((order) => {
    const matchesStatus = filter === "all" || order.status === filter;
    const keyword = query.trim().toLowerCase();
    return matchesStatus && (!keyword || `${order.id} ${order.customerName} ${order.customerEmail}`.toLowerCase().includes(keyword));
  }), [orders, filter, query]);
  const selected = orders.find((order) => order.id === selectedId);

  async function updateStatus(status: OrderStatus) {
    if (!selected) return;
    setUpdateState("loading");
    try {
      const response = await fetch("/api/orders", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: selected.id, status }) });
      const result = await response.json() as ApiResult<Order>;
      if (!result.ok || !result.data) throw result.error;
      setOrders((current) => current.map((order) => order.id === result.data!.id ? result.data! : order));
      setUpdateState("idle");
    } catch {
      setUpdateState("error");
    }
  }

  const filters: Array<{ value: "all" | OrderStatus; label: string }> = [
    { value: "all", label: "全部" },
    { value: "paid", label: "已付款" },
    { value: "awaiting_shipment", label: "待出貨" },
    { value: "shipped", label: "已出貨" },
    { value: "completed", label: "已完成" },
  ];

  return <div className="seller-content orders-page">
    <PageHeading eyebrow="ORDER OPERATIONS" title="訂單管理" description="買家送出後立即寫入 FlowMart；WF_01 可連線時同步通知，離線時仍由站內流程完成訂單。" action={<div className="heading-actions"><WorkflowTag id="WF_01" label="New Order" /><button className="refresh-button" onClick={load}><RefreshCw size={16} />更新</button></div>} />
    {state === "loading" && <LoadingState label="正在讀取訂單…" />}
    {state === "error" && error && <ErrorState message={error.message} code={error.code} onRetry={load} />}
    {state === "success" && !orders.length && <EmptyState icon={<Truck size={30} />} title="尚無訂單" detail="買家從購物車送出第一筆訂單後，會立即顯示在這裡。" />}
    {state === "success" && orders.length > 0 && <section className="panel order-table-panel">
      <div className="order-tools"><div className="filter-tabs">{filters.map((item) => <button className={filter === item.value ? "active" : ""} onClick={() => setFilter(item.value)} key={item.value}>{item.label}</button>)}</div><label className="mini-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋訂單或顧客" /></label></div>
      <div className="order-table"><div className="order-row order-head"><span>訂單</span><span>顧客</span><span>金額</span><span>狀態</span><span>時間</span><span /></div>{visible.map((order) => { const meta = statusMeta[order.status]; const Icon = meta.icon; return <button className="order-row" key={order.id} onClick={() => setSelectedId(order.id)}><div><span className="order-box"><Truck size={18} /></span><div><strong>{order.id}</strong><small>{order.items.reduce((sum, item) => sum + item.quantity, 0)} 件商品 · {order.automationStatus === "connected" ? "n8n 已同步" : "站內備援"}</small></div></div><span>{order.customerName}</span><strong>NT$ {order.total.toLocaleString("zh-TW")}</strong><span className={`order-status status-${meta.label}`}><Icon size={14} />{meta.label}</span><span>{timeLabel(order.createdAt)}</span><ChevronRight size={17} /></button>; })}</div>
      <div className="table-foot"><span>真實訂單資料</span><span>共 {visible.length} 筆</span></div>
    </section>}
    {selected && <div className="modal-backdrop"><aside className="order-drawer" aria-modal="true" role="dialog"><button className="drawer-close" onClick={() => setSelectedId(undefined)} aria-label="關閉訂單明細"><X /></button><span className="section-kicker">ORDER DETAIL</span><h2>{selected.id}</h2><div className="order-detail-status"><Truck size={22} /><div><strong>{statusMeta[selected.status].label}</strong><span>{selected.automationStatus === "connected" ? "已同步 WF_01" : "由站內備援流程建立"}</span></div></div><dl><div><dt>顧客</dt><dd>{selected.customerName}</dd></div><div><dt>聯絡方式</dt><dd>{selected.customerPhone}</dd></div><div><dt>配送地址</dt><dd>{selected.deliveryAddress}</dd></div><div><dt>下單時間</dt><dd>{timeLabel(selected.createdAt)}</dd></div><div><dt>商品數量</dt><dd>{selected.items.reduce((sum, item) => sum + item.quantity, 0)} 件</dd></div><div><dt>訂單金額</dt><dd>NT$ {selected.total.toLocaleString("zh-TW")}</dd></div></dl><div className="order-items-detail">{selected.items.map((item) => <span key={item.productId}>{item.name} × {item.quantity}<strong>NT$ {(item.price * item.quantity).toLocaleString("zh-TW")}</strong></span>)}</div>{updateState === "error" && <ErrorState message="訂單狀態更新失敗。" code="ORDER_UPDATE_FAILED" />}<div className="order-status-actions"><button onClick={() => updateStatus("awaiting_shipment")} disabled={updateState === "loading"}>待出貨</button><button onClick={() => updateStatus("shipped")} disabled={updateState === "loading"}><Truck size={14} />標記已出貨</button><button className="primary-small" onClick={() => updateStatus("completed")} disabled={updateState === "loading"}><CheckCircle2 size={14} />完成訂單</button></div></aside></div>}
  </div>;
}
