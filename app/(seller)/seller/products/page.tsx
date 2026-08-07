"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Bot, Check, FileText, PackagePlus, Search, Sparkles, UploadCloud, X } from "lucide-react";
import { products as demoProducts, type Product } from "@/src/data/demo";
import { ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type Description = { title: string; shortDescription: string; description: string; features: string[]; seoKeywords: string[]; source: "n8n" | "local" };
type ApiResult<T> = { ok: boolean; data?: T; error?: { code: string; message: string } };

export default function SellerProductsPage() {
  const [catalog, setCatalog] = useState<Product[]>(demoProducts);
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createState, setCreateState] = useState<"idle" | "loading" | "error">("idle");
  const [createError, setCreateError] = useState<ApiResult<never>["error"]>();
  const [createNotice, setCreateNotice] = useState("");
  const [descriptionState, setDescriptionState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [description, setDescription] = useState<Description>();
  const [error, setError] = useState<ApiResult<never>["error"]>();
  const [uploadState, setUploadState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState<ApiResult<never>["error"]>();

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: ApiResult<Product[]>) => { if (result.ok && result.data) setCatalog(result.data); })
      .catch(() => { /* Keep the bundled catalog available. */ });
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setCreateOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [createOpen]);

  const filteredCatalog = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return catalog;
    return catalog.filter((product) => `${product.name} ${product.category} ${product.id}`.toLowerCase().includes(keyword));
  }, [catalog, query]);

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setCreateState("loading");
    setCreateError(undefined);
    setCreateNotice("");

    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          name: form.get("name"),
          category: form.get("category"),
          price: Number(form.get("price")),
          stock: Number(form.get("stock")),
          accent: form.get("accent"),
          eyebrow: form.get("eyebrow"),
          description: form.get("description"),
          features: String(form.get("features")).split(/[,，]/).map((item) => item.trim()).filter(Boolean),
          status: form.get("status"),
        }),
      });
      const result = await response.json() as ApiResult<Product>;
      if (!response.ok || !result.ok || !result.data) throw result.error;
      setCatalog((current) => [...current, result.data!]);
      setCreateNotice(`${result.data.name} 已新增至商品清單。`);
      formElement.reset();
      setCreateState("idle");
      setCreateOpen(false);
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setCreateError({ code: known?.code || "PRODUCT_CREATE_FAILED", message: known?.message || "商品未能新增，請稍後重試。" });
      setCreateState("error");
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDescriptionState("loading");
    setError(undefined);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/integrations/product-description", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          productName: form.get("productName"), category: form.get("category"), brand: form.get("brand"), model: form.get("model"), price: Number(form.get("price")),
          features: String(form.get("features")).split(/[,，]/).map((item) => item.trim()).filter(Boolean), specifications: { memory: "8GB", weight: "460g" }, targetCustomer: form.get("targetCustomer"), tone: form.get("tone"),
        }),
      });
      const result = await response.json() as ApiResult<Description>;
      if (!result.ok || !result.data) throw result.error;
      setDescription(result.data);
      setDescriptionState("success");
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "無法生成商品文案。" });
      setDescriptionState("error");
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadState("loading");
    setUploadError(undefined);
    try {
      const response = await fetch("/api/integrations/knowledge-upload", { method: "POST", body: new FormData(event.currentTarget) });
      const result = await response.json() as ApiResult<unknown>;
      if (!result.ok) throw result.error;
      setUploadState("success");
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setUploadError({ code: known?.code || "UPLOAD_FAILED", message: known?.message || "文件未成功送到 RAG_01。" });
      setUploadState("error");
    }
  }

  return (
    <div className="seller-content seller-products-page">
      <PageHeading
        eyebrow="CATALOG & KNOWLEDGE"
        title="商品與知識庫"
        description="管理商品、建立新品，並把 AI 文案與 PDF / TXT 知識文件交給各自的 n8n 工作流。"
        action={<button className="primary-small" onClick={() => { setCreateOpen(true); setCreateError(undefined); }}><PackagePlus size={16} />新增商品</button>}
      />
      {createNotice && <div className="product-created-notice" role="status"><Check size={17} />{createNotice}</div>}

      <div className="seller-product-grid">
        <section className="panel product-table-panel">
          <div className="panel-title">
            <div><span className="section-kicker">CATALOG</span><h2>商品清單</h2></div>
            <label className="mini-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋商品" /></label>
          </div>
          <div className="product-table">
            <div className="table-row table-head"><span>商品</span><span>售價</span><span>庫存</span><span>狀態</span></div>
            {filteredCatalog.map((product) => {
              const needsRestock = product.stock < 2;
              const status = needsRestock ? "要進貨" : product.status === "draft" ? "草稿" : "上架中";
              return (
                <div className="table-row" key={product.id}>
                  <div><span className={`table-thumb ${product.accent}`}>{product.name.slice(0, 2)}</span><div><strong>{product.name}</strong><small>{product.id} · {product.category}</small></div></div>
                  <span>NT$ {product.price.toLocaleString("zh-TW")}</span>
                  <span className={needsRestock ? "stock-low" : ""}>{product.stock}</span>
                  <span className={needsRestock ? "restock-alert" : product.status === "draft" ? "draft-status" : ""}><i className="status-dot" />{status}</span>
                </div>
              );
            })}
            {!filteredCatalog.length && <p className="inline-empty">找不到符合的商品。</p>}
          </div>
          <small className="demo-label">新增商品會安全儲存；選擇「立即上架」後也會顯示在買家商城。</small>
        </section>

        <section className="panel knowledge-upload">
          <div className="panel-title"><div><span className="section-kicker">RAG_01</span><h2>上傳知識文件</h2></div><WorkflowTag id="RAG" label="Qdrant" /></div>
          <p>PDF / TXT 會透過 n8n 切片、嵌入並寫入賣家 Collection。</p>
          <form onSubmit={upload}>
            <label className="drop-zone"><UploadCloud size={28} /><strong>選擇 PDF 或 TXT</strong><span>建議上傳保固、配送或商品手冊</span><input name="file" type="file" accept=".pdf,.txt" required /></label>
            <div className="two-fields"><label>知識範圍<select name="scope" defaultValue="store"><option value="store">此賣家</option><option value="platform">平台共用</option></select></label><label>文件類型<select name="document_type" defaultValue="warranty"><option value="warranty">保固說明</option><option value="shipping">配送規則</option><option value="manual">商品手冊</option></select></label></div>
            {uploadState === "loading" && <LoadingState label="RAG_01 正在處理文件…" />}
            {uploadState === "success" && <SuccessState title="文件已送入知識準備流程" detail="請到 n8n execution 確認 Qdrant 寫入結果。" />}
            {uploadState === "error" && uploadError && <ErrorState message={uploadError.message} code={uploadError.code} />}
            <button className="secondary-submit" disabled={uploadState === "loading"}><UploadCloud size={16} />送到 n8n</button>
          </form>
        </section>
      </div>

      <section className="description-workbench panel">
        <div className="workbench-head"><div><span className="ai-icon"><Bot size={20} /></span><div><span className="section-kicker">WF_02 · GEMINI + FALLBACK</span><h2>AI 商品文案工作台</h2><p>優先呼叫 n8n Gemini；流程未啟用或連線失敗時，自動由站內文案引擎完成。</p></div></div><WorkflowTag id="WF_02" label="Product Description" /></div>
        <div className="workbench-grid">
          <form className="description-form" onSubmit={generate}>
            <div className="two-fields"><label>商品名稱<input name="productName" defaultValue="StudyPad Air 11" required /></label><label>分類<input name="category" defaultValue="平板" required /></label></div>
            <div className="three-fields"><label>品牌<input name="brand" defaultValue="Flow Select" required /></label><label>型號<input name="model" defaultValue="SP-A11" required /></label><label>售價<input name="price" type="number" defaultValue="8990" required /></label></div>
            <label>主要特色<input name="features" defaultValue="輕量、長效續航、8GB 記憶體" required /></label>
            <div className="two-fields"><label>目標客群<input name="targetCustomer" defaultValue="學生與行動工作者" /></label><label>文案語氣<select name="tone" defaultValue="專業、清楚、簡潔"><option>專業、清楚、簡潔</option><option>活潑、有親和力</option><option>精緻、有質感</option></select></label></div>
            <button className="submit-flow" disabled={descriptionState === "loading"}><Sparkles size={17} />呼叫 WF_02 生成文案</button>
          </form>
          <div className="description-preview" aria-live="polite">
            {descriptionState === "idle" && <div className="preview-idle"><FileText size={30} /><strong>文案預覽區</strong><span>等待 n8n 回傳 title、description、features 與 SEO keywords</span></div>}
            {descriptionState === "loading" && <LoadingState label="WF_02 正在生成結構化文案…" />}
            {descriptionState === "error" && error && <ErrorState message={error.message} code={error.code} />}
            {descriptionState === "success" && description && <div className="generated-copy"><span className="generated-badge"><Check size={14} />{description.source === "n8n" ? "來自 WF_02 Gemini" : "站內備援文案"}</span><h3>{description.title}</h3><strong>{description.shortDescription}</strong><p>{description.description}</p><ul>{description.features.map((feature) => <li key={feature}>{feature}</li>)}</ul><div>{description.seoKeywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}</div><button type="button" onClick={() => setCreateOpen(true)}>套用至商品草稿</button></div>}
          </div>
        </div>
      </section>

      {createOpen && (
        <div className="modal-backdrop">
          <aside className="product-create-modal" role="dialog" aria-modal="true" aria-labelledby="create-product-title">
            <button className="drawer-close" type="button" onClick={() => setCreateOpen(false)} aria-label="關閉新增商品"><X size={20} /></button>
            <span className="section-kicker">NEW PRODUCT</span>
            <h2 id="create-product-title">新增商品</h2>
            <p>填寫商品資訊並選擇立即上架或先存成草稿。</p>
            <form className="product-create-form" onSubmit={createProduct}>
              <div className="two-fields"><label>商品名稱<input name="name" minLength={2} maxLength={80} defaultValue={description?.title || ""} placeholder="例如：TravelMouse Air" required /></label><label>商品分類<input name="category" maxLength={30} placeholder="例如：配件" required /></label></div>
              <div className="two-fields"><label>售價（NT$）<input name="price" type="number" min="0" max="10000000" step="1" placeholder="1290" required /></label><label>初始庫存<input name="stock" type="number" min="0" max="1000000" step="1" placeholder="20" required /></label></div>
              <div className="two-fields"><label>商品標籤<input name="eyebrow" maxLength={30} defaultValue={description ? "AI 文案草稿" : ""} placeholder="例如：輕裝推薦" required /></label><label>卡片色彩<select name="accent" defaultValue="mint"><option value="mint">薄荷綠</option><option value="sun">暖陽黃</option><option value="lilac">淡紫</option><option value="sky">天空藍</option><option value="coral">珊瑚紅</option><option value="ink">灰墨</option></select></label></div>
              <label>商品簡介<textarea name="description" minLength={5} maxLength={500} rows={3} defaultValue={description?.description || ""} placeholder="用一到兩句話說明商品用途與特色。" required /></label>
              <label>主要特色<input name="features" defaultValue={description?.features.join("、") || ""} placeholder="例如：輕量、藍牙連線、長效續航" required /><small>請用逗號分隔，至少填寫一項。</small></label>
              <label>商品狀態<select name="status" defaultValue={description ? "draft" : "published"}><option value="published">立即上架</option><option value="draft">先存草稿</option></select></label>
              {createState === "error" && createError && <ErrorState message={createError.message} code={createError.code} />}
              <div className="product-create-actions"><button type="button" onClick={() => setCreateOpen(false)}>取消</button><button className="submit-flow" disabled={createState === "loading"}>{createState === "loading" ? "儲存中…" : "建立商品"}<PackagePlus size={16} /></button></div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
