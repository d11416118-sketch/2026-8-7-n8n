"use client";

import { useState } from "react";
import { ChevronRight, CircleCheck, Clock3, PackageCheck, Search, Truck, X } from "lucide-react";
import { PageHeading, WorkflowTag } from "@/src/components/ui";
import { demoOrders } from "@/src/data/demo";

const statusIcon = { "待出貨": Clock3, "已付款": PackageCheck, "已完成": CircleCheck } as const;

export default function SellerOrdersPage() {
  const [selected, setSelected] = useState<(typeof demoOrders)[number] | null>(null);
  const [filter, setFilter] = useState("全部");
  const visible = filter === "全部" ? demoOrders : demoOrders.filter((order) => order.status === filter);
  return <div className="seller-content orders-page">
    <PageHeading eyebrow="ORDER OPERATIONS" title="訂單管理" description="正式資料應由既有資料庫讀取；新訂單建立仍由 WF_01 負責，不在這個頁面重做。" action={<WorkflowTag id="WF_01" label="訂單來源" />} />
    <section className="panel order-table-panel">
      <div className="order-tools"><div className="filter-tabs">{["全部", "已付款", "待出貨", "已完成"].map((item) => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div><label className="mini-search"><Search size={16} /><input placeholder="搜尋訂單或顧客" /></label></div>
      <div className="order-table"><div className="order-row order-head"><span>訂單</span><span>顧客</span><span>金額</span><span>狀態</span><span>時間</span><span /></div>{visible.map((order) => { const Icon = statusIcon[order.status as keyof typeof statusIcon]; return <button className="order-row" key={order.id} onClick={() => setSelected(order)}><div><span className="order-box"><Truck size={18} /></span><div><strong>{order.id}</strong><small>{order.items} 件商品</small></div></div><span>{order.customer}</span><strong>NT$ {order.total.toLocaleString("zh-TW")}</strong><span className={`order-status status-${order.status}`}><Icon size={14} />{order.status}</span><span>{order.time}</span><ChevronRight size={17} /></button>; })}</div>
      <div className="table-foot"><span>展示資料 · 正式版接既有訂單表</span><span>共 {visible.length} 筆</span></div>
    </section>
    {selected && <div className="modal-backdrop"><aside className="order-drawer" aria-modal="true" role="dialog"><button className="drawer-close" onClick={() => setSelected(null)} aria-label="關閉訂單明細"><X /></button><span className="section-kicker">ORDER DETAIL</span><h2>{selected.id}</h2><div className="order-detail-status"><Truck size={22} /><div><strong>{selected.status}</strong><span>由資料庫狀態呈現</span></div></div><dl><div><dt>顧客</dt><dd>{selected.customer}</dd></div><div><dt>下單時間</dt><dd>{selected.time}</dd></div><div><dt>商品數量</dt><dd>{selected.items} 件</dd></div><div><dt>訂單金額</dt><dd>NT$ {selected.total.toLocaleString("zh-TW")}</dd></div></dl><div className="order-flow-note"><strong>n8n 邊界</strong><p>建立訂單、寫入明細與後續資料處理由 WF_01 execution 負責。</p></div><button className="primary-small">更新展示狀態</button></aside></div>}
  </div>;
}
