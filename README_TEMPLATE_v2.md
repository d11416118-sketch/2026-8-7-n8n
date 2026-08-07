# FlowMart 智營市集

FlowMart 是為客服與工程人力有限的中小型電商企業打造的多賣家 AI 電商平台。作品以 **n8n 視覺化工作流** 為核心，前端負責操作、展示與串接。

> 本專案為 n8n Taiwan Open Hackathon 現場復刻版本。付款、物流與 Demo 帳號皆為展示用途。

## 核心價值

- RAG 自動客服，降低重複人力。
- AI 商品推薦，提高商品配對與成交機會。
- AI 商品文案，縮短上架時間。
- 訂單、客服與營運結果結構化保存。
- 不需要專職工程師也能透過 n8n 維護流程。

## 八個核心功能

買家：商品瀏覽／搜尋、AI 商品推薦、購物車／送出訂單、AI 客服。  
賣家：Dashboard、商品管理、訂單管理、AI 客服紀錄。

## n8n 工作流

| 工作流 | 功能 |
|---|---|
| WF_01_NewOrder | 新訂單與結構化資料 |
| WF_02_AI_ProductDescription | Gemini 商品文案 |
| WF_03_AI_ProductRecommendation | Gemini 商品推薦 |
| WF_04_AI_CustomerService_RAG | 客服編排、紀錄與人工判定 |
| WF_05_Dashboard_KPI | 訂單、營業額與低庫存 KPI |
| RAG_01_文件準備 | PDF/TXT 切塊、Embedding、Qdrant |
| RAG_02_客服查詢_API | Qdrant + Ollama；Ollama 失敗時 Gemini fallback |
| EXT_01_賣家人工回覆 | 賣家回覆等待案件 |
| EXT_02_Public_API_Gateway | 提供第三方客服 API（加分功能） |

WF_01 至 WF_05 依團隊已練熟版本於現場復刻，只做 Credentials、URL 與必要欄位的小改。前端 adapter 配合目前工作流，不要求重構。

## 架構

```text
Next.js UI / server adapter
        -> n8n WF_01 ~ WF_05
              -> Supabase / PostgreSQL
              -> Gemini
              -> RAG_02 -> Qdrant + Ollama
```

## 環境變數

複製 `.env.example` 為 `.env.local`，填入各條 production webhook 的完整 URL：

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

秘密值不得使用 `NEXT_PUBLIC_`。

## 啟動前端

```bash
npm install
npm run dev
```

開啟 `http://localhost:3000`。

## RAG 準備

1. 啟動可供 n8n 連線的 Ollama。
2. 確認模型：`qwen3:4b`、`batiai/qwen3-embedding:4b`。
3. 確認 Qdrant Credential 可連線。
4. 執行 RAG_01，上傳 PDF 或 TXT。
5. 平台文件寫入 `platform_knowledge`；賣家文件寫入 `store_<store_id>_knowledge`。
6. 使用 RAG_02 的 webhook 測試回答與來源。
7. 將 RAG_02 production URL 填入 WF_04 的 RAG HTTP Request 節點。

## Demo 情境

1. AI 推薦真實商品。
2. 送出訂單後 Dashboard 更新。
3. RAG 回答文件內問題並顯示來源。
4. RAG 無答案時轉交賣家；賣家回覆後買家看到答案。
5. AI 產生商品文案預覽。

## 外部客服 API

核心完成後，可建立 n8n Public API Gateway：

```http
POST /webhook/public/v1/customer-service
x-api-key: partner-demo-key
Content-Type: application/json
```

```json
{
  "store_id": "store_001",
  "session_id": "external-session-001",
  "message": "配送需要幾天？"
}
```

## 錯誤處理

- webhook 未啟用：確認 workflow 已 Active，並使用 production URL。
- Qdrant 無資料：先執行 RAG_01，確認 Collection 名稱。
- Ollama 失敗：RAG_02 走 Gemini fallback。
- WF_04 無法回答：建立等待賣家案件，不讓模型編造。
- 前端 timeout：顯示重試，不偽造成功。

## 專案路徑規則

文件只使用相對路徑，例如 `./src`、`./docs`，以及通用服務網址，例如 `http://localhost:3000`。不得寫入任何個人電腦絕對路徑。
