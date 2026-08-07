# Codex 主提示詞 - 比賽現場從零生成前端（n8n 配合版）

你正在參加 n8n Taiwan Open Hackathon。請在目前資料夾建立 **FlowMart 智營市集** 的比賽前端。這是一個現場重新製作的專案，不是假設可以直接沿用舊專案程式碼。

## 最重要的限制

1. n8n 是作品核心，前端只是 UI、資料展示與 server-side adapter。
2. 隊友會在現場復刻五條已經練熟的 n8n 工作流：
   - WF_01_NewOrder
   - WF_02_AI_ProductDescription
   - WF_03_AI_ProductRecommendation
   - WF_04_AI_CustomerService_RAG
   - WF_05_Dashboard_KPI
3. 不要要求修改、重構、改名或統一以上五條工作流。
4. 前端必須配合目前工作流的 webhook、欄位與回傳；差異由 Next.js server adapter 處理。
5. 不要把訂單自動化、Gemini 推薦／文案、RAG、人工判定或 KPI 計算重新實作在前端。
6. 普通商品瀏覽、畫面資料讀取與 Demo 身分可以使用簡單 server API／既有資料庫；但五個核心自動化功能必須呼叫 n8n。
7. 不要再問問題。先建立可運行版本，再依優先順序完成。

## 技術

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Lucide Icons
- 可使用 Recharts 顯示 Dashboard
- 使用 Zod 驗證前端送入 server route 的資料

若資料夾是空的，建立新 Next.js 專案；若已有 starter，保留可用設定，不要重建兩次。

## 八個核心頁面

買家端：

1. `/products`：商品瀏覽／搜尋、商品卡、詳情、加入購物車。
2. `/ai/recommend`：AI 商品推薦，呼叫 WF_03。
3. `/cart`：購物車與送出訂單，呼叫 WF_01。
4. `/support`：AI 客服，呼叫 WF_04；顯示來源、是否等待賣家及賣家回覆。

賣家端：

1. `/seller`：Dashboard，呼叫 WF_05。
2. `/seller/products`：商品管理、AI 商品描述預覽，呼叫 WF_02；提供 PDF/TXT 知識上傳入口。
3. `/seller/orders`：訂單列表與明細。
4. `/seller/support`：客服案件列表、對話與賣家回覆。

買家與賣家使用不同 layout／導覽。登入採 Demo 模式；賣家身分在 server side 固定綁定 store_id，不把 store_id 完全信任瀏覽器輸入。

## 現有 n8n webhook

不要自行拼接路徑，完整 URL 從 server env 讀取：

```env
N8N_WF01_ORDER_URL=""
N8N_WF02_DESCRIPTION_URL=""
N8N_WF03_RECOMMENDATION_URL=""
N8N_WF04_CUSTOMER_SERVICE_URL=""
N8N_WF05_DASHBOARD_URL=""
N8N_RAG_UPLOAD_URL=""
N8N_SELLER_REPLY_URL=""
N8N_TIMEOUT_MS="60000"
DEMO_STORE_ID="store_001"
DEMO_BUYER_ID="buyer_001"
```

不得把 webhook URL 或秘密金鑰放在 `NEXT_PUBLIC_*`。

## 建立五個獨立 adapter

建立：

```text
src/lib/n8n/base.ts
src/lib/n8n/wf01-order.ts
src/lib/n8n/wf02-description.ts
src/lib/n8n/wf03-recommendation.ts
src/lib/n8n/wf04-customer-service.ts
src/lib/n8n/wf05-dashboard.ts
```

`base.ts` 只負責 timeout、JSON 解析、request id、錯誤轉換。每一條 workflow adapter 自己處理目前工作流的輸入輸出，不要求工作流改成統一 envelope。

Adapter 規則：

- server-only。
- 保留工作流目前使用的 snake_case。
- 可以將回傳轉為前端 camelCase ViewModel。
- 若回傳不是 JSON、HTTP 非 2xx、timeout 或欄位缺失，回傳可讀錯誤。
- 不得用 mock 結果冒充 n8n 成功；Demo fallback 必須清楚標示。

## Route Handlers

建立同源 server routes：

```text
POST /api/integrations/orders
POST /api/integrations/product-description
POST /api/integrations/recommendations
POST /api/integrations/customer-service
GET  /api/integrations/dashboard
POST /api/integrations/knowledge-upload
POST /api/integrations/seller-reply
```

這些 Route Handlers 只做：驗證、讀取 Demo 身分、呼叫相應 adapter、將結果回傳 UI。不要在 Route Handler 重做 n8n 邏輯。

## 頁面串接

### AI 推薦

表單欄位：query、category、budget_min、budget_max、preferences、limit。送到 WF_03。結果卡片支援不同可能欄位名稱，經 adapter 正規化後至少顯示 product_id、name、price、stock、reason。

### 訂單

購物車可跨賣家分組。送出資料依 WF_01 當天實測格式組裝。不要強迫 WF_01 接受新 API 契約。成功後顯示訂單編號／結果；失敗顯示 n8n 訊息。

### 商品文案

賣家輸入 product_name、category、brand、model、price、features、specifications、target_customer、tone，呼叫 WF_02。顯示 title、short_description、description、features、seo_keywords，先預覽再套用。

### 客服

送出 session_id、store_id、customer_name、message、top_k。呼叫 WF_04。adapter 至少正規化：answer、rag_status、needs_human、human_status、sources、session_id。顯示「轉交賣家」狀態與來源。

### Dashboard

呼叫 WF_05。adapter 正規化 `kpi` 與 `low_stock_products`，顯示目前流程有提供的指標，不因缺少 ROI 欄位而要求改寫 WF_05。ROI 可先顯示標註為估算的 UI 卡。

## UI 狀態

每個功能都要有：初始、loading、success、empty、error、retry。n8n 未啟用、timeout、模型失敗、沒有知識來源與等待人工必須使用不同訊息。

## README

建立 README.md，內容包括：目標中小企業、n8n 核心架構、八頁功能、五條工作流、環境變數、啟動方式、Demo 帳號、PDF/TXT RAG、三種測試情境與外部 API 可擴充方向。

禁止出現任何個人電腦絕對路徑，例如 `C:\\Users\\...`。只用相對路徑與 localhost 服務網址。

## 驗收

完成後執行：

```bash
npm install
npm run lint
npm run build
```

修正所有 TypeScript 與 build 錯誤。最後輸出：

1. 完成檔案摘要。
2. 每個頁面對應哪條 n8n workflow。
3. 必填環境變數。
4. 尚未串上真實 webhook 的位置，不可宣稱已完成。
