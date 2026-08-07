# FlowMart 新電腦啟動與 n8n 線上串接手冊

本手冊適用於把 FlowMart 專案複製到另一台 Windows 電腦，並連接比賽提供的線上 n8n：<https://learning.n8n.tw/>。

## 先理解整體架構

```text
使用者瀏覽器
  → 新電腦上的 FlowMart（http://localhost:3000）
  → FlowMart 的 /api/integrations/* 伺服器端 API
  → learning.n8n.tw 的 Production Webhook
  → n8n 工作流處理資料
  → Respond to Webhook 回傳 JSON
  → FlowMart 顯示結果
```

前端與 n8n 是兩個服務：

- FlowMart 在比賽用電腦執行。
- n8n 在 `learning.n8n.tw` 線上執行，不必在比賽用電腦另外安裝 n8n。
- 瀏覽器只呼叫 FlowMart 自己的 API；Webhook 網址保存在 `.env.local`，不會直接放進瀏覽器程式碼。

> 重要：線上 n8n 裡的 `localhost` 是 n8n 主機，不是你的筆電。線上 n8n 無法直接存取只開在筆電上的 `localhost:3000`、Ollama、Qdrant 或本機資料庫。

---

## 第一部分：在新電腦啟動 FlowMart

### 1. 準備項目

新電腦需要：

- Windows 10 或 Windows 11。
- 可連上網路。
- Node.js `22.13.0` 以上版本。
- 完整的 FlowMart 專案資料夾。
- 可登入 `learning.n8n.tw` 的比賽帳號。

專案資料夾至少應包含：

```text
app/
src/
public/
package.json
package-lock.json
.env.example
```

不需要從舊電腦複製 `node_modules`。每台新電腦都應重新安裝依賴。

### 2. 安裝 Node.js

若新電腦還沒有 Node.js，請從 Node.js 官方網站安裝 LTS 版本：

<https://nodejs.org/>

安裝後關閉並重新開啟 PowerShell，執行：

```powershell
node -v
npm -v
```

`node -v` 必須顯示 `v22.13.0` 或更高版本。

### 3. 開啟正確的專案資料夾

假設專案解壓縮在：

```text
C:\Users\你的帳號\Desktop\123
```

請在 PowerShell 執行：

```powershell
cd "C:\Users\你的帳號\Desktop\123"
Get-Item package.json, package-lock.json
```

兩個檔案都能顯示，才代表目前位置正確。

### 4. 安裝專案依賴

第一次在新電腦啟動時執行：

```powershell
npm ci
```

如果專案沒有 `package-lock.json`，才改用：

```powershell
npm install
```

不要另外執行 `npm install -g vinext`。`vinext` 已經列在專案依賴中，`npm ci` 會自動安裝正確版本。

若 PowerShell 顯示 `npm.ps1 cannot be loaded`，可改用：

```powershell
npm.cmd ci
npm.cmd run dev
```

### 5. 建立環境設定檔

執行：

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

先保留檔案，稍後把 n8n 的六條 Production Webhook URL 填入。

`.env.local` 不可上傳到公開 GitHub，也不要在簡報或 Demo 畫面中顯示完整 Webhook 網址。

### 6. 啟動前端

```powershell
npm run dev
```

開啟：

<http://localhost:3000>

網站會先顯示帳號登入頁：

| 角色 | 帳號 | 密碼 |
|---|---|---|
| 買家 | `buyer_001` | `demo1234` |
| 賣家 | `seller_001` | `demo1234` |

登入時先選擇買家或賣家。買家只能進入商城，賣家只能進入賣家工作台；切換角色時必須先登出。

PowerShell 視窗必須保持開啟。按 `Ctrl+C` 才會停止伺服器。

如果 3000 連接埠被占用，可暫時改用：

```powershell
npm run dev -- --port 3001
```

然後開啟 <http://localhost:3001>。

### 7. 比賽前的基本檢查

```powershell
npm exec eslint app src tests -- --ignore-pattern work
npm run build
```

這兩個指令都成功後，再進行 Demo。專案根目錄目前可能保留 `work/sites-stage/dist` 等已編譯檔，直接執行 `npm run lint` 會把這些產物一起掃描；上面的指令只檢查實際原始碼。

---

## 第二部分：在 learning.n8n.tw 建立 Webhook

### 1. 登入線上 n8n

1. 開啟 <https://learning.n8n.tw/>。
2. 使用主辦單位提供的帳號登入。
3. 進入自己的 Project 或 Workspace。
4. 建立新 Workflow。
5. 每條工作流使用不同名稱與不同 Webhook Path。

建議先完成最重要的客服流程 `WF_04`，確認端到端串通後，再複製做其他流程。

### 2. 最小可連線工作流

每條工作流一開始可先做最小測試版：

```text
Webhook
  → Edit Fields（或 Set）
  → Respond to Webhook
```

Webhook 節點設定：

- HTTP Method：依下表選擇 `POST` 或 `GET`。
- Path：使用下表建議值，不能和其他工作流重複。
- Respond：選擇 `Using Respond to Webhook Node`。

Respond to Webhook 節點設定：

- Respond With：`JSON`。
- Response Code：`200`。
- Response Body：輸出符合本手冊後面契約的 JSON。

連線測試成功後，必須把中間的 `Edit Fields` 測試資料換成真正的資料庫、AI、RAG、通知與錯誤處理節點；不要把固定假資料當成最終比賽成果。

### 3. Test URL 與 Production URL 的差別

n8n 的 Webhook 節點會提供兩種網址：

- Test URL：通常包含 `/webhook-test/`，只在按下 `Listen for test event` 的短暫測試期間使用。
- Production URL：通常包含 `/webhook/`，Workflow 發布或啟用後可持續接收請求。

操作順序：

1. 建立節點後先按 `Listen for test event`。
2. 用 Test URL 測試資料格式。
3. 測試成功後儲存 Workflow。
4. 按右上角 `Publish` 或切換為 `Active`；不同 n8n 版本文字可能不同。
5. 回到 Webhook 節點，複製完整的 Production URL。
6. 把 Production URL 貼到 FlowMart 的 `.env.local`。

不要自行拼接網址，也不要把 Test URL 填進 `.env.local`。

### 4. FlowMart 使用的六條 Webhook

| FlowMart 環境變數 | n8n 工作流 | 方法 | 建議 Path |
|---|---|---:|---|
| `N8N_WF01_ORDER_URL` | WF_01 訂單 | POST | `flowmart-order` |
| `N8N_WF02_DESCRIPTION_URL` | WF_02 商品文案 | POST | `flowmart-product-description` |
| `N8N_WF03_RECOMMENDATION_URL` | WF_03 商品推薦 | POST | `flowmart-recommendation` |
| `N8N_WF04_CUSTOMER_SERVICE_URL` | WF_04 RAG 客服 | POST | `flowmart-customer-service` |
| `N8N_WF05_DASHBOARD_URL` | WF_05 儀表板 | GET | `flowmart-dashboard` |
| `N8N_RAG_UPLOAD_URL` | RAG_01 知識上傳 | POST | `flowmart-rag-upload` |

> Path 只是建議名稱。真正要填進 `.env.local` 的是 Webhook 節點顯示的完整 Production URL。

### 5. 填寫 `.env.local`

範例：

```dotenv
N8N_WF01_ORDER_URL="https://learning.n8n.tw/webhook/flowmart-order"
N8N_WF02_DESCRIPTION_URL="https://learning.n8n.tw/webhook/flowmart-product-description"
N8N_WF03_RECOMMENDATION_URL="https://learning.n8n.tw/webhook/flowmart-recommendation"
N8N_WF04_CUSTOMER_SERVICE_URL="https://learning.n8n.tw/webhook/flowmart-customer-service"
N8N_WF05_DASHBOARD_URL="https://learning.n8n.tw/webhook/flowmart-dashboard"
N8N_RAG_UPLOAD_URL="https://learning.n8n.tw/webhook/flowmart-rag-upload"
N8N_TIMEOUT_MS="60000"
DEMO_STORE_ID="store_001"
DEMO_BUYER_ID="buyer_001"
```

上面只是格式範例。請以你在 n8n Webhook 節點複製到的完整網址為準。

修改 `.env.local` 後，必須重新啟動前端：

```powershell
# 在正在執行 npm run dev 的視窗按 Ctrl+C
npm run dev
```

這些變數不能加上 `NEXT_PUBLIC_`，因為 Webhook URL 應只由 FlowMart 伺服器端讀取。

---

## 第三部分：六條工作流的資料契約

n8n 的 Webhook 節點收到 POST JSON 後，資料通常位於 `$json.body`。例如客服問題可使用：

```text
{{$json.body.message}}
```

實際位置請以 Webhook 測試執行畫面顯示的 Input 為準。

### WF_01：建立訂單

FlowMart 傳給 n8n：

```json
{
  "customer_id": "buyer_001",
  "buyer_id": "buyer_001",
  "customer": {
    "name": "王小明",
    "email": "buyer@example.com",
    "phone": "0912345678",
    "address": "台北市內湖區測試路 1 號"
  },
  "items": [
    {
      "product_id": "prod_001",
      "store_id": "store_001",
      "product_name": "學生平板",
      "price": 8990,
      "quantity": 1
    }
  ],
  "checkout_groups": [
    {
      "store_id": "store_001",
      "items": [
        {
          "product_id": "prod_001",
          "product_name": "學生平板",
          "price": 8990,
          "quantity": 1
        }
      ],
      "subtotal": 8990
    }
  ],
  "total_amount": 8990,
  "idempotency_key": "唯一且不可重複的字串"
}
```

n8n 至少回傳：

```json
{
  "order_id": "ORD-20260807-001",
  "status": "created",
  "message": "訂單建立成功"
}
```

建議節點：

```text
Webhook → 驗證欄位 → 檢查 idempotency_key → 寫入訂單
→ 依店家拆單 → 通知店家 → Respond to Webhook
```

### WF_02：AI 商品文案

FlowMart 傳給 n8n：

```json
{
  "product_name": "輕量學生平板",
  "category": "平板",
  "brand": "FlowTech",
  "model": "FT-10",
  "price": 8990,
  "features": ["10 吋螢幕", "長效電池"],
  "specifications": {
    "memory": "8GB",
    "storage": "128GB"
  },
  "target_customer": "學生",
  "tone": "親切專業"
}
```

n8n 回傳：

```json
{
  "title": "輕巧學習，整天不斷電",
  "short_description": "適合學生上課與娛樂的高性價比平板。",
  "description": "完整商品文案內容",
  "features": ["10 吋清晰螢幕", "長效續航"],
  "seo_keywords": ["學生平板", "平價平板"],
  "target_customer": "學生"
}
```

建議節點：

```text
Webhook → 驗證商品欄位 → AI Model → Structured Output Parser
→ 記錄生成結果 → Respond to Webhook
```

### WF_03：AI 商品推薦

FlowMart 傳給 n8n：

```json
{
  "store_id": "store_001",
  "customer_id": "buyer_001",
  "query": "一萬元內適合學生的平板",
  "category": "平板",
  "budget_min": 0,
  "budget_max": 10000,
  "preferences": ["續航力", "輕量"],
  "limit": 3
}
```

n8n 回傳：

```json
{
  "recommendations": [
    {
      "product_id": "prod_001",
      "name": "輕量學生平板",
      "price": 8990,
      "stock": 12,
      "image_url": "https://example.com/product.png",
      "reason": "價格符合預算，重量輕且續航時間長",
      "score": 0.94
    }
  ]
}
```

建議節點：

```text
Webhook → 讀取商品與即時庫存 → 篩選預算／分類
→ AI 排序與解釋 → Structured Output Parser → Respond to Webhook
```

價格與庫存應來自資料庫或 API，不要讓 AI 自行猜測。

### WF_04：RAG 客服

FlowMart 傳給 n8n：

```json
{
  "store_id": "store_001",
  "session_id": "session_1234",
  "customer_name": "網站訪客",
  "message": "這台平板可以退貨嗎？",
  "top_k": 3
}
```

n8n 有找到可靠資料時回傳：

```json
{
  "session_id": "session_1234",
  "answer": "商品到貨後七天內可依退貨政策申請退貨。",
  "rag_status": "answered",
  "needs_human": false,
  "human_status": "",
  "sources": [
    {
      "title": "退換貨政策",
      "source": "return-policy.pdf",
      "preview": "到貨後七天內可申請退貨……",
      "page": 2
    }
  ]
}
```

沒有可靠資料時回傳：

```json
{
  "session_id": "session_1234",
  "answer": "目前知識庫沒有足夠資訊，已轉交賣家回覆。",
  "rag_status": "no_source",
  "needs_human": true,
  "human_status": "waiting_seller",
  "sources": []
}
```

建議節點：

```text
Webhook → 驗證問題 → Vector Store Retriever → 判斷相關性
  ├─ 有可靠來源 → AI 根據來源回答 → 整理 sources
  └─ 無可靠來源 → 建立客服案件 → 通知賣家
→ 記錄對話 → Respond to Webhook
```

### WF_05：賣家儀表板

這條 Webhook 必須設定為 `GET`，FlowMart 不會傳 Request Body。

n8n 回傳：

```json
{
  "date": "2026-08-07",
  "kpi": {
    "today_orders": 18,
    "today_revenue": 126800,
    "pending_payment_orders": 2,
    "awaiting_shipment_orders": 5,
    "shipped_orders": 7,
    "completed_orders": 4,
    "low_stock_count": 2
  },
  "low_stock_products": [
    {
      "product_id": "prod_002",
      "name": "藍牙耳機",
      "stock": 2
    }
  ]
}
```

建議節點：

```text
Webhook (GET) → 查詢今日訂單 → Aggregate KPI
→ 查詢低庫存商品 → 合併結果 → Respond to Webhook
```

### RAG_01：上傳知識文件

FlowMart 使用 `multipart/form-data` 傳送：

| 欄位 | 說明 |
|---|---|
| `file` | PDF 或 TXT 檔案 |
| `scope` | `platform` 或 `store` |
| `store_id` | FlowMart 伺服器自動加入 `store_001` |
| `document_type` | 文件類型 |
| `product_id` | 選填，商品文件才需要 |

在 n8n Webhook 測試畫面確認：

- 一般欄位是否在 `$json.body`。
- 檔案是否出現在 Binary 區域，通常可由 `$binary.file` 取得。

建議節點：

```text
Webhook → 驗證 PDF/TXT → 擷取文字 → 切片
→ Embedding → 寫入 Vector Store → Respond to Webhook
```

n8n 回傳任一有效 JSON 即可，建議：

```json
{
  "success": true,
  "document_id": "doc_001",
  "chunks": 24,
  "message": "知識文件已建立索引"
}
```

---

## 第四部分：線上 n8n 與本機 RAG 的限制

### 可以直接運作

- 本機 FlowMart → `https://learning.n8n.tw/...`。
- 線上 n8n → Gemini、OpenAI 或其他公開 AI API。
- 線上 n8n → Qdrant Cloud、Pinecone、Supabase、Neon 等公開雲端服務。
- 線上 n8n → Google Sheets、Gmail、LINE 等已設定 Credential 的服務。

### 不會直接運作

- 線上 n8n → `http://localhost:3000` 的 FlowMart。
- 線上 n8n → 筆電上的 `http://localhost:11434` Ollama。
- 線上 n8n → 只綁定本機的 Qdrant 或資料庫。

### 比賽時建議做法

時間有限時，建議：

1. AI Model 使用線上 n8n 能直接連接的 Gemini 或其他公開 API。
2. Vector Store 使用公開雲端服務，或使用比賽平台現有可用的資料儲存節點。
3. 訂單與客服 Demo 資料可放在 n8n Data Table、雲端資料庫或 Google Sheets。
4. FlowMart 保持本機執行，只把使用者操作資料送到 n8n，讓 n8n 直接回傳結果。
5. 不要讓 n8n 工作流反向呼叫筆電上的 `localhost`。

API Key、資料庫密碼及 AI Credential 應存放在 n8n 的 Credentials 功能中，不要寫死在 Code 節點、Webhook 回應或前端程式碼。

目前 FlowMart 不會傳送額外的 Webhook 驗證密碼，只會附加 `x-flowmart-request-id`。第一次串接可依比賽平台規則把 Webhook Authentication 設為 `None`；若要公開長期部署，應再替 FlowMart 增加驗證 Header，不能只依靠網址不公開。

---

## 第五部分：端到端測試順序

### 1. 先測 WF_04 客服

1. 在 n8n 的 WF_04 按 `Listen for test event`。
2. 暫時把 `.env.local` 的 `N8N_WF04_CUSTOMER_SERVICE_URL` 設為 Test URL。
3. 重新啟動 `npm run dev`。
4. 開啟 <http://localhost:3000/support>。
5. 輸入「這台平板可以退貨嗎？」。
6. 回 n8n 查看 Webhook 收到的 Input。
7. 確認 Respond to Webhook 回傳有效 JSON。
8. 測試成功後發布或啟用 Workflow。
9. 把 `.env.local` 改為 Production URL。
10. 再次重新啟動 FlowMart 並測試。

### 2. 再測其他頁面

| 順序 | FlowMart 頁面 | 應觸發的工作流 |
|---:|---|---|
| 1 | `/support` | WF_04 客服 |
| 2 | `/ai/recommend` | WF_03 推薦 |
| 3 | `/seller/products` 產生文案 | WF_02 商品文案 |
| 4 | `/cart` 送出訂單 | WF_01 訂單 |
| 5 | `/seller` | WF_05 儀表板 |
| 6 | `/seller/products` 上傳文件 | RAG_01 知識上傳 |

### 3. 每條流程都要檢查四個位置

```text
FlowMart 畫面
  → FlowMart PowerShell 是否報錯
  → n8n Executions 是否成功
  → Respond to Webhook 的 JSON 是否符合契約
```

如果只看到 n8n 節點變綠，不代表整條產品流程成功；一定要回到 FlowMart 確認結果真的顯示。

---

## 第六部分：常見錯誤

### `'vinext' is not recognized`

原因：新電腦尚未安裝專案依賴，或 PowerShell 不在正確專案資料夾。

```powershell
cd "專案完整路徑"
npm ci
npm run dev
```

### `WORKFLOW_NOT_CONFIGURED`

原因：對應的 `.env.local` 變數沒有填寫。

處理：填入完整 Production Webhook URL，然後重新啟動 FlowMart。

### `WORKFLOW_NOT_ACTIVE_OR_URL_WRONG` 或 HTTP 404

常見原因：

- 填入 Test URL。
- Workflow 尚未發布或啟用。
- HTTP Method 不一致。
- Webhook Path 貼錯。

### `INVALID_WORKFLOW_RESPONSE`

原因：n8n 回傳純文字、HTML 或空內容，而不是有效 JSON。

處理：使用 Respond to Webhook 節點，Respond With 設為 `JSON`。

### `N8N_TIMEOUT`

原因：工作流超過 `.env.local` 的 `N8N_TIMEOUT_MS`，預設為 60000 毫秒。

處理：先到 n8n Executions 找出變慢的節點；不要只是不斷增加 timeout。

### n8n 收得到資料，但 FlowMart 畫面仍失敗

原因通常是回傳欄位名稱不符合契約。例如客服需要 `answer`、`rag_status`、`needs_human`、`sources`。

處理：比對本手冊的 Response JSON，並檢查 Respond to Webhook 的實際 Output。

### n8n 連不到 Ollama 或資料庫

若 URL 是 `localhost` 或私人 IP，線上 n8n 通常無法存取。請改用可公開連線的雲端服務，或把服務安全地部署到公開 HTTPS 網址。

### 修改 `.env.local` 後沒有變化

停止並重新啟動：

```powershell
# Ctrl+C
npm run dev
```

---

## 第七部分：比賽 Demo 檢查表

比賽公開頁面的評分特別重視流程真正跑通、錯誤情境、商業價值、展示說服力與 n8n 運用深度。Demo 前確認：

- [ ] 新電腦重新開機後，能獨立完成 `npm ci` 與 `npm run dev`。
- [ ] 六個環境變數都使用 Production URL。
- [ ] 所有必要 Workflow 都已發布或啟用。
- [ ] 至少完整展示一條「前端操作 → n8n execution → 前端結果」流程。
- [ ] 客服能展示有來源回答與無來源轉人工兩個分支。
- [ ] AI 回答附上來源，不捏造價格、庫存與政策。
- [ ] n8n 有錯誤處理或 fallback 分支。
- [ ] n8n Executions 能看到成功紀錄與 request ID。
- [ ] 已匯出 Workflow JSON，並另存一份到 USB 或雲端。
- [ ] `.env.local`、API Key、Credential 沒有放進 Workflow JSON 或公開 GitHub。
- [ ] 已準備 2–5 分鐘 Demo 備案影片或螢幕錄影。

建議 Demo 主線：

```text
賣家上傳退貨政策 PDF
  → n8n 切片並寫入知識庫
  → 買家在 FlowMart 詢問退貨
  → n8n RAG 回答並附來源
  → 問一個知識庫沒有的問題
  → n8n 走無來源錯誤處理或通知分支
```

這條主線能同時展示前端、RAG、工作流分支與商業價值。

---

## 官方參考資料

- [比賽 n8n 線上平台](https://learning.n8n.tw/)
- [n8n Taiwan Open Hackathon 2026 公開活動頁](https://n8n-taiwanopen.pages.dev/)
- [n8n Webhook 節點文件](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
- [n8n Respond to Webhook 節點文件](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.respondtowebhook/)
- [n8n 官方文件首頁](https://docs.n8n.io/)
