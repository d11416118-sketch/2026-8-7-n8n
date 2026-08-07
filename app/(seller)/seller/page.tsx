"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Box, CheckCircle2, CircleDollarSign, Clock3, PackageCheck, RefreshCw, ShoppingBag } from "lucide-react";
import { ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type Dashboard = { date?: string; todayOrders: number; todayRevenue: number; pendingPaymentOrders: number; awaitingShipmentOrders: number; shippedOrders: number; completedOrders: number; lowStockCount: number; lowStockProducts: Array<{ id: string; name: string; stock: number }>; aiResolvedCount: number; aiResolutionRate: number; savedHours: number; automationRoi: number; automationStatus: "connected" | "fallback" };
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
    { label: "今日訂單", value: data?.todayOrders, icon: ShoppingBag, tone: "mint", note: "由真實訂單資料計算" },
    { label: "今日營業額", value: data ? `NT$ ${data.todayRevenue.toLocaleString("zh-TW")}` : undefined, icon: CircleDollarSign, tone: "violet", note: "排除取消訂單" },
    { label: "低庫存品項", value: data?.lowStockCount, icon: AlertTriangle, tone: "orange", note: "庫存低於 2 即提醒" },
    { label: "自動化 ROI", value: data ? `${data.automationRoi}%` : undefined, icon: ArrowUpRight, tone: "coral", note: "依 AI 客服節省成本估算" },
  ];

  return <div className="seller-content dashboard-page">
    <PageHeading eyebrow="SELLER OVERVIEW" title="早安，好日選物" description="今日訂單、營業額、低庫存與 ROI 由站內真實資料計算，並同步偵測 WF_05 狀態。" action={<div className="heading-actions"><WorkflowTag id="WF_05" label={data?.automationStatus === "connected" ? "n8n 已連線" : "站內備援"} /><button className="refresh-button" onClick={load} disabled={state === "loading"}><RefreshCw className={state === "loading" ? "spin" : ""} size={16} />更新</button></div>} />
    {state === "loading" && <LoadingState label="正在彙整今日營運資料…" />}
    {state === "error" && error && <ErrorState message={error.message} code={error.code} onRetry={load} />}
    <div className={`metrics-grid ${state !== "success" ? "muted-data" : ""}`}>{metrics.map(({ label, value, icon: Icon, tone, note }) => <article className="metric-card panel" key={label}><div className={`metric-icon ${tone}`}><Icon size={20} /></div><span>{label}</span><strong>{state === "success" ? value ?? 0 : "—"}</strong><small>{note}</small></article>)}</div>
    <div className="dashboard-grid">
      <section className="panel revenue-panel"><div className="panel-title"><div><span className="section-kicker">ORDER FLOW</span><h2>今日訂單進度</h2></div><span>{data?.date || "今日"}</span></div><div className="flow-stats">{[
        { label: "待付款", value: data?.pendingPaymentOrders ?? 0, icon: Clock3 },
        { label: "待出貨", value: data?.awaitingShipmentOrders ?? 0, icon: Box },
        { label: "已出貨", value: data?.shippedOrders ?? 0, icon: PackageCheck },
        { label: "已完成", value: data?.completedOrders ?? 0, icon: CheckCircle2 },
      ].map(({ label, value, icon: Icon }, index) => <div key={label}><span><Icon size={16} />{label}</span><strong>{state === "success" ? value : "—"}</strong><div className="stat-bar"><i style={{ width: state === "success" ? `${Math.min(100, 20 + value * 12)}%` : "0%" }} /></div>{index < 3 && <b>→</b>}</div>)}</div><div className="chart-area"><div className="chart-label"><span>工作流處理趨勢</span><small>08:00 — 18:00</small></div><div className="bar-chart">{[28, 42, 35, 64, 54, 78, 61, 88, 70, 92, 76].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></div></section>
      <aside className="panel roi-card"><span className="estimate-label">即時估算</span><div className="roi-head"><span><ArrowUpRight size={18} /></span><div><small>AI 客服節省時間</small><strong>{data?.savedHours ?? 0} 小時</strong></div></div><p>以每筆成功 RAG 回答節省 8 分鐘人工處理、每案 NT$50 人力與 NT$3 自動化成本估算。</p><div className="roi-lines"><span>AI 自助解決率 <strong>{data?.aiResolutionRate ?? 0}%</strong></span><span>AI 已回答 <strong>{data?.aiResolvedCount ?? 0} 件</strong></span><span>自動化 ROI <strong className="positive"><ArrowDownRight size={13} /> {data?.automationRoi ?? 0}%</strong></span></div></aside>
    </div>
    <section className="panel low-stock-panel"><div className="panel-title"><div><span className="section-kicker">INVENTORY SIGNAL</span><h2>低庫存提醒</h2></div><span>{state === "success" ? `${data?.lowStockCount || 0} 個品項` : "讀取中"}</span></div>{state === "success" && data?.lowStockProducts.length === 0 ? <p className="inline-empty">目前沒有庫存低於 2 的商品。</p> : <div className="low-stock-list">{data?.lowStockProducts.map((product) => <div key={product.id}><span><AlertTriangle size={15} /><strong>{product.name}</strong><small>{product.id}</small></span><b>剩 {product.stock} 件 · 要進貨</b></div>)}</div>}</section>
  </div>;
}
