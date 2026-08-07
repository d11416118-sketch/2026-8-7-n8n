"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Box, CheckCircle2, CircleDollarSign, Clock3, PackageCheck, RefreshCw, ShoppingBag } from "lucide-react";
import { ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type Dashboard = { date?: string; todayOrders: number; todayRevenue: number; pendingPaymentOrders: number; awaitingShipmentOrders: number; shippedOrders: number; completedOrders: number; lowStockCount: number; lowStockProducts: unknown[] };
type ApiResult = { ok: boolean; data?: Dashboard; error?: { code: string; message: string } };

export default function SellerDashboard() {
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [data, setData] = useState<Dashboard>();
  const [error, setError] = useState<ApiResult["error"]>();
  const load = useCallback(async () => {
    setState("loading"); setError(undefined);
    try {
      const response = await fetch("/api/integrations/dashboard", { cache: "no-store" });
      const result = await response.json() as ApiResult;
      if (!result.ok || !result.data) throw result.error;
      setData(result.data); setState("success");
    } catch (reason) {
      const known = reason as ApiResult["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "無法取得 Dashboard 資料。" }); setState("error");
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const metrics = [
    { label: "今日訂單", value: data?.todayOrders, icon: ShoppingBag, tone: "mint", note: "由 WF_05 即時計算" },
    { label: "今日營業額", value: data ? `NT$ ${data.todayRevenue.toLocaleString("zh-TW")}` : undefined, icon: CircleDollarSign, tone: "violet", note: "不含前端估算" },
    { label: "待出貨", value: data?.awaitingShipmentOrders, icon: Box, tone: "orange", note: "需要優先處理" },
    { label: "低庫存品項", value: data?.lowStockCount, icon: AlertTriangle, tone: "coral", note: "依工作流門檻" },
  ];

  return <div className="seller-content dashboard-page">
    <PageHeading eyebrow="SELLER OVERVIEW" title="早安，好日選物" description="這裡只呈現 WF_05 回傳的營運指標；重新整理即可驗證新訂單是否進入流程。" action={<div className="heading-actions"><WorkflowTag id="WF_05" label="Dashboard KPI" /><button className="refresh-button" onClick={load} disabled={state === "loading"}><RefreshCw className={state === "loading" ? "spin" : ""} size={16} />更新</button></div>} />
    {state === "loading" && <LoadingState label="WF_05 正在彙整今日營運資料…" />}
    {state === "error" && error && <ErrorState message={error.message} code={error.code} onRetry={load} />}
    <div className={`metrics-grid ${state !== "success" ? "muted-data" : ""}`}>{metrics.map(({ label, value, icon: Icon, tone, note }) => <article className="metric-card panel" key={label}><div className={`metric-icon ${tone}`}><Icon size={20} /></div><span>{label}</span><strong>{state === "success" ? value ?? 0 : "—"}</strong><small>{note}</small></article>)}</div>
    <div className="dashboard-grid">
      <section className="panel revenue-panel"><div className="panel-title"><div><span className="section-kicker">ORDER FLOW</span><h2>今日訂單進度</h2></div><span>{data?.date || "今日"}</span></div><div className="flow-stats">{[
        { label: "待付款", value: data?.pendingPaymentOrders ?? 0, icon: Clock3 },
        { label: "待出貨", value: data?.awaitingShipmentOrders ?? 0, icon: Box },
        { label: "已出貨", value: data?.shippedOrders ?? 0, icon: PackageCheck },
        { label: "已完成", value: data?.completedOrders ?? 0, icon: CheckCircle2 },
      ].map(({ label, value, icon: Icon }, index) => <div key={label}><span><Icon size={16} />{label}</span><strong>{state === "success" ? value : "—"}</strong><div className="stat-bar"><i style={{ width: state === "success" ? `${Math.min(100, 20 + value * 12)}%` : "0%" }} /></div>{index < 3 && <b>→</b>}</div>)}</div><div className="chart-area"><div className="chart-label"><span>工作流處理趨勢</span><small>08:00 — 18:00</small></div><div className="bar-chart">{[28, 42, 35, 64, 54, 78, 61, 88, 70, 92, 76].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></div></section>
      <aside className="panel roi-card"><span className="estimate-label">估算值</span><div className="roi-head"><span><ArrowUpRight size={18} /></span><div><small>本月客服節省時間</small><strong>32.5 小時</strong></div></div><p>依 AI 已解決案件 × 平均人工處理時間推估，非 WF_05 原始欄位。</p><div className="roi-lines"><span>AI 自助解決率 <strong>72%</strong></span><span>平均首響 <strong>8 秒</strong></span><span>較上月 <strong className="positive"><ArrowDownRight size={13} /> -18% 工時</strong></span></div></aside>
    </div>
    <section className="panel low-stock-panel"><div className="panel-title"><div><span className="section-kicker">INVENTORY SIGNAL</span><h2>低庫存提醒</h2></div><span>{state === "success" ? `${data?.lowStockCount || 0} 個品項` : "等待 WF_05"}</span></div>{state === "success" && data?.lowStockProducts.length === 0 ? <p className="inline-empty">目前工作流沒有回傳低庫存商品。</p> : <div className="stock-placeholder"><span>商品資料會直接顯示 WF_05 的 <code>low_stock_products</code></span></div>}</section>
  </div>;
}
