# FlowMart 智營市集

FlowMart 是面向客服與工程人力有限之中小型電商的智慧營運市集。Next.js 前端只負責操作介面、輸入驗證與 server-side adapter；訂單、AI 文案、商品推薦、RAG 客服與 KPI 都由 n8n 工作流執行。

## 核心架構

```text
買家／賣家 UI
  -> 同源 Route Handlers（Zod 驗證、固定 Demo 身分）
  -> 五個獨立 server-only adapters
  -> n8n WF_01 至 WF_05
  -> 既有資料庫／Gemini／Qdrant／Ollama
```

前端不重做 n8n 的商業邏輯，不將 Webhook URL 暴露成 `NEXT_PUBLIC_*`，也不使用假結果掩蓋工作流錯誤。不同工作流的輸入輸出差異由 `src/lib/n8n/` 內各自的 adapter 吸收。

## 八個核心頁面

| 頁面 | 功能 | n8n 對應 |
|---|---|---|
| `/products` | 商品瀏覽、搜尋、詳情與加入購物車 | 一般展示資料 |
| `/ai/recommend` | 依需求、預算與偏好取得推薦 | WF_03 |
| `/cart` | 跨賣家分組與送出訂單 | WF_01 |
| `/support` | RAG 客服、來源與人工轉接狀態 | WF_04 |
| `/seller` | 今日 KPI 與低庫存 | WF_05 |
| `/seller/products` | 商品清單、AI 文案預覽、知識文件上傳 | WF_02、RAG_01 |
| `/seller/orders` | 訂單列表與明細 | 既有資料庫；來源為 WF_01 |

商品、訂單與客服清單目前含清楚標示的前端展示資料，方便在尚未接資料庫時檢查畫面。所有五個核心自動化動作均只接受 n8n 真實成功回傳。

## 環境變數

複製 `.env.example` 為 `.env.local`，填入每條已啟用的 n8n production Webhook 完整網址：

- `N8N_WF01_ORDER_URL`
- `N8N_WF02_DESCRIPTION_URL`
- `N8N_WF03_RECOMMENDATION_URL`
- `N8N_WF04_CUSTOMER_SERVICE_URL`
- `N8N_WF05_DASHBOARD_URL`
- `N8N_RAG_UPLOAD_URL`
- `N8N_TIMEOUT_MS`：預設 60000 ms
- `DEMO_STORE_ID`：預設 `store_001`
- `DEMO_BUYER_ID`：預設 `buyer_001`

賣家 `store_id` 與買家 Demo 身分由 server route 注入，不信任瀏覽器自行傳入的值。

## 啟動

第一次在其他 Windows 電腦安裝，或需要串接比賽提供的線上 n8n 時，請先閱讀 [新電腦啟動與 n8n 線上串接手冊](./新電腦啟動與n8n線上串接手冊.md)。

```bash
npm install
npm run dev
```

開啟 `http://localhost:3000`。提交前執行：

```bash
npm run lint
npm run build
```

### Demo 登入帳號

開啟網站後會先進入角色登入頁。買家與賣家不可在登入後互相切換工作區，必須先登出再選擇另一個角色。

| 角色 | 帳號 | 密碼 | 登入後頁面 |
|---|---|---|---|
| 買家 | `buyer_001` | `demo1234` | `/products` |
| 賣家 | `seller_001` | `demo1234` | `/seller` |

## Demo 身分與測試情境

- Demo 賣家：好日選物，`store_001`
- Demo 買家：`buyer_001`

1. 推薦：在 `/ai/recommend` 輸入「一萬元內適合學生的平板」，確認 WF_03 execution 成功並回傳真實商品。
2. 訂單與 KPI：加入商品，在 `/cart` 送出；確認 WF_01 寫入後，回 `/seller` 重新整理 WF_05 數字。
3. RAG：先以賣家帳號在 `/seller/products` 上傳 PDF／TXT，再登出並以買家帳號於 `/support` 詢問有來源與無來源問題。

## PDF／TXT RAG

文件上傳使用 `multipart/form-data`，欄位包含 `file`、`scope`、`store_id`、`document_type` 與選填的 `product_id`。前端補入固定 Demo `store_id`，再將原始 FormData 轉送至 `N8N_RAG_UPLOAD_URL`。n8n 負責文字抽取、切片、Ollama Embedding 與 Qdrant 寫入。

## 對外 API 擴充

核心 Demo 穩定後，可依原始規格壓縮檔中的 Public API Gateway 設計，在 n8n 新增 API Gateway，以 `x-api-key` 驗證後轉呼叫現有 WF_04。此擴充不要求修改 WF_04，也不在目前前端冒充已完成。

## 串接現況

本專案已完成頁面、Route Handlers、五個 adapter 與錯誤映射；未提供實際 Webhook URL，因此尚未驗證真實 WF_01 至 WF_05 execution。填妥 `.env.local` 後，請依原始規格壓縮檔記錄的現場成功 payload 微調相對應 adapter，無須修改 n8n 核心流程。
