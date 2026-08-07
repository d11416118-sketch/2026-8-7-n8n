"use client";

import { FormEvent, useState } from "react";
import { Bot, Check, FileText, PackagePlus, Search, Sparkles, UploadCloud } from "lucide-react";
import { products } from "@/src/data/demo";
import { ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type Description = { title: string; shortDescription: string; description: string; features: string[]; seoKeywords: string[] };
type ApiResult<T> = { ok: boolean; data?: T; error?: { code: string; message: string } };

export default function SellerProductsPage() {
  const [descriptionState, setDescriptionState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [description, setDescription] = useState<Description>();
  const [error, setError] = useState<ApiResult<never>["error"]>();
  const [uploadState, setUploadState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState<ApiResult<never>["error"]>();

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setDescriptionState("loading"); setError(undefined);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/integrations/product-description", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        productName: form.get("productName"), category: form.get("category"), brand: form.get("brand"), model: form.get("model"), price: Number(form.get("price")),
        features: String(form.get("features")).split(/[,，]/).map((item) => item.trim()).filter(Boolean), specifications: { memory: "8GB", weight: "460g" }, targetCustomer: form.get("targetCustomer"), tone: form.get("tone"),
      }) });
      const result = await response.json() as ApiResult<Description>;
      if (!result.ok || !result.data) throw result.error;
      setDescription(result.data); setDescriptionState("success");
    } catch (reason) { const known = reason as ApiResult<never>["error"]; setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "無法生成商品文案。" }); setDescriptionState("error"); }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setUploadState("loading"); setUploadError(undefined);
    try {
      const response = await fetch("/api/integrations/knowledge-upload", { method: "POST", body: new FormData(event.currentTarget) });
      const result = await response.json() as ApiResult<unknown>;
      if (!result.ok) throw result.error;
      setUploadState("success");
    } catch (reason) { const known = reason as ApiResult<never>["error"]; setUploadError({ code: known?.code || "UPLOAD_FAILED", message: known?.message || "文件未成功送到 RAG_01。" }); setUploadState("error"); }
  }

  return <div className="seller-content seller-products-page">
    <PageHeading eyebrow="CATALOG & KNOWLEDGE" title="商品與知識庫" description="管理展示商品，並把 AI 文案與 PDF / TXT 知識文件交給各自的 n8n 工作流。" action={<button className="primary-small"><PackagePlus size={16} />新增商品</button>} />
    <div className="seller-product-grid">
      <section className="panel product-table-panel"><div className="panel-title"><div><span className="section-kicker">CATALOG</span><h2>商品清單</h2></div><label className="mini-search"><Search size={15} /><input placeholder="搜尋商品" /></label></div><div className="product-table"><div className="table-row table-head"><span>商品</span><span>售價</span><span>庫存</span><span>狀態</span></div>{products.map((product) => { const needsRestock = product.stock < 2; return <div className="table-row" key={product.id}><div><span className={`table-thumb ${product.accent}`}>{product.name.slice(0, 2)}</span><div><strong>{product.name}</strong><small>{product.id} · {product.category}</small></div></div><span>NT$ {product.price.toLocaleString("zh-TW")}</span><span className={needsRestock ? "stock-low" : ""}>{product.stock}</span><span className={needsRestock ? "restock-alert" : ""}><i className="status-dot" />{needsRestock ? "要進貨" : "上架中"}</span></div>; })}</div><small className="demo-label">此清單為前端展示資料；正式商品讀取可接既有資料庫。</small></section>
      <section className="panel knowledge-upload"><div className="panel-title"><div><span className="section-kicker">RAG_01</span><h2>上傳知識文件</h2></div><WorkflowTag id="RAG" label="Qdrant" /></div><p>PDF / TXT 會透過 n8n 切片、嵌入並寫入賣家 Collection。</p><form onSubmit={upload}><label className="drop-zone"><UploadCloud size={28} /><strong>選擇 PDF 或 TXT</strong><span>建議上傳保固、配送或商品手冊</span><input name="file" type="file" accept=".pdf,.txt" required /></label><div className="two-fields"><label>知識範圍<select name="scope" defaultValue="store"><option value="store">此賣家</option><option value="platform">平台共用</option></select></label><label>文件類型<select name="document_type" defaultValue="warranty"><option value="warranty">保固說明</option><option value="shipping">配送規則</option><option value="manual">商品手冊</option></select></label></div>{uploadState === "loading" && <LoadingState label="RAG_01 正在處理文件…" />}{uploadState === "success" && <SuccessState title="文件已送入知識準備流程" detail="請到 n8n execution 確認 Qdrant 寫入結果。" />}{uploadState === "error" && uploadError && <ErrorState message={uploadError.message} code={uploadError.code} />}<button className="secondary-submit" disabled={uploadState === "loading"}><UploadCloud size={16} />送到 n8n</button></form></section>
    </div>
    <section className="description-workbench panel"><div className="workbench-head"><div><span className="ai-icon"><Bot size={20} /></span><div><span className="section-kicker">WF_02 · GEMINI</span><h2>AI 商品文案工作台</h2><p>輸入商品事實，先產生預覽；確認後才套用，不由前端自行撰寫。</p></div></div><WorkflowTag id="WF_02" label="Product Description" /></div><div className="workbench-grid"><form className="description-form" onSubmit={generate}><div className="two-fields"><label>商品名稱<input name="productName" defaultValue="StudyPad Air 11" required /></label><label>分類<input name="category" defaultValue="平板" required /></label></div><div className="three-fields"><label>品牌<input name="brand" defaultValue="Flow Select" required /></label><label>型號<input name="model" defaultValue="SP-A11" required /></label><label>售價<input name="price" type="number" defaultValue="8990" required /></label></div><label>主要特色<input name="features" defaultValue="輕量、長效續航、8GB 記憶體" required /></label><div className="two-fields"><label>目標客群<input name="targetCustomer" defaultValue="學生與行動工作者" /></label><label>文案語氣<select name="tone" defaultValue="專業、清楚、簡潔"><option>專業、清楚、簡潔</option><option>活潑、有親和力</option><option>精緻、有質感</option></select></label></div><button className="submit-flow" disabled={descriptionState === "loading"}><Sparkles size={17} />呼叫 WF_02 生成文案</button></form><div className="description-preview" aria-live="polite">{descriptionState === "idle" && <div className="preview-idle"><FileText size={30} /><strong>文案預覽區</strong><span>等待 n8n 回傳 title、description、features 與 SEO keywords</span></div>}{descriptionState === "loading" && <LoadingState label="WF_02 正在生成結構化文案…" />}{descriptionState === "error" && error && <ErrorState message={error.message} code={error.code} />}{descriptionState === "success" && description && <div className="generated-copy"><span className="generated-badge"><Check size={14} />來自 WF_02</span><h3>{description.title}</h3><strong>{description.shortDescription}</strong><p>{description.description}</p><ul>{description.features.map((feature) => <li key={feature}>{feature}</li>)}</ul><div>{description.seoKeywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}</div><button type="button">套用至商品草稿</button></div>}</div></div></section>
  </div>;
}
