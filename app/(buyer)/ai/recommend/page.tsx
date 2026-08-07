"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Boxes, Sparkles, WandSparkles } from "lucide-react";
import { ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type Recommendation = { productId: string; name: string; price: number; stock?: number; reason: string; score?: number };
type ApiResult = { ok: boolean; data?: Recommendation[]; error?: { code: string; message: string } };

export default function RecommendPage() {
  const [query, setQuery] = useState("想找一萬元內，適合學生做筆記的輕量平板");
  const [budget, setBudget] = useState(10000);
  const [preferences, setPreferences] = useState(["輕量", "續航"]);
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [items, setItems] = useState<Recommendation[]>([]);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  function togglePreference(value: string) {
    setPreferences((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault(); setState("loading"); setError(null);
    try {
      const response = await fetch("/api/integrations/recommendations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, category: "平板", budgetMin: 0, budgetMax: budget, preferences, limit: 3 }) });
      const result = await response.json() as ApiResult;
      if (!result.ok) throw result.error;
      setItems(result.data || []); setState("success");
    } catch (reason) {
      const known = reason as { code?: string; message?: string };
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "目前無法取得推薦結果。" }); setState("error");
    }
  }

  return <div className="content-wrap recommend-page">
    <PageHeading eyebrow="AI SHOPPING CONCIERGE" title="說出需求，讓流程幫你找" description="你的條件會送到 n8n WF_03，由 Gemini 搭配真實商品資料產生推薦。" action={<WorkflowTag id="WF_03" label="AI 商品推薦" />} />
    <div className="recommend-layout">
      <form className="recommend-form panel" onSubmit={submit}>
        <div className="form-step"><span>01</span><div><label htmlFor="need">你正在找什麼？</label><textarea id="need" value={query} onChange={(event) => setQuery(event.target.value)} rows={5} required /></div></div>
        <div className="form-step"><span>02</span><div><label htmlFor="budget">預算上限</label><div className="budget-display"><strong>NT$ {budget.toLocaleString("zh-TW")}</strong><small>0 — 30,000</small></div><input id="budget" type="range" min="1000" max="30000" step="500" value={budget} onChange={(event) => setBudget(Number(event.target.value))} /></div></div>
        <div className="form-step"><span>03</span><div><div className="field-label">偏好條件</div><div className="preference-grid">{["輕量", "續航", "效能", "攜帶方便", "高 CP 值", "保固完整"].map((item) => <button type="button" onClick={() => togglePreference(item)} className={preferences.includes(item) ? "active" : ""} key={item}>{item}</button>)}</div></div></div>
        <button className="submit-flow" disabled={state === "loading"}><WandSparkles size={19} />啟動智慧推薦<ArrowRight size={18} /></button>
      </form>
      <section className="recommend-results" aria-live="polite">
        {state === "idle" && <div className="recommend-idle"><div className="ai-orb"><Sparkles /></div><span>READY WHEN YOU ARE</span><h2>推薦結果會出現在這裡</h2><p>送出後，前端會等待 WF_03 的真實回傳，不以展示資料假裝成功。</p><div className="signal-row"><span>條件解析</span><i /><span>n8n</span><i /><span>商品排序</span></div></div>}
        {state === "loading" && <LoadingState label="WF_03 正在理解你的需求…" />}
        {state === "error" && error && <ErrorState message={error.message} code={error.code} onRetry={() => submit()} />}
        {state === "success" && items.length === 0 && <div className="empty-state"><Boxes size={28} /><h3>目前沒有推薦結果</h3><p>工作流已成功回應，但沒有符合這組條件的商品。</p></div>}
        {state === "success" && items.map((item, index) => <article className="ai-result-card" key={`${item.productId}-${index}`}><div className="result-rank">0{index + 1}</div><div className={`mini-product-visual ${["mint", "lilac", "sky"][index % 3]}`}><span>{item.name.slice(0, 2).toUpperCase()}</span></div><div className="result-copy"><span className="ai-picked"><Sparkles size={13} /> AI 推薦理由</span><h3>{item.name}</h3><p>{item.reason}</p><div><strong>NT$ {item.price.toLocaleString("zh-TW")}</strong><small>{item.stock === undefined ? "庫存由工作流決定" : `庫存 ${item.stock}`}</small></div></div></article>)}
      </section>
    </div>
  </div>;
}
