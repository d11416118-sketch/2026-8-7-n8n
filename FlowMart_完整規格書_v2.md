# FlowMart 智營市集 - n8n 主軸復刻版規格書

文件版本：2.0（現場復刻／最小改動版）  
用途：n8n Taiwan Open Hackathon 2026 - 商業情境 AI 助手  
核心原則：比賽現場重新搭建作品；目前專案與工作流只作為練習成果、節點藍圖、資料格式與復刻依據。

## 0. 本版修正重點

上一版最大的錯誤，是把現有五條 n8n 工作流當成需要重構的系統。本版改成以下定案：

1. **n8n 是作品主體，前端只是操作與展示介面。**
2. **WF_01 至 WF_05 為隊友負責且視為可運行的既有流程。** 規格書不再判定其節點錯誤，也不要求重寫、統一格式或改名。
3. **前端配合現有工作流，而不是要求現有工作流配合前端。** 任何欄位差異由 Next.js server adapter 處理。
4. **比賽現場重新開始製作，但採「復刻」方式。** 團隊依熟悉的節點順序、測試資料與工作流藍圖重新搭建，不在現場重新發明架構。
5. 對 WF_01 至 WF_05 只允許必要的小改，例如設定 Credentials、替換環境網址、修正測試資料、改一個 HTTP Request 目標或補一個必要欄位。
6. RAG、人工客服與外部 API 優先以「新增外掛工作流」完成，避免侵入隊友流程。

## 1. 產品定位

FlowMart 是面向中小企業的多賣家智慧電商平台。主要價值為：

- 用 RAG 降低重複客服人力。
- 用 AI 商品推薦提高成交率。
- 用 n8n 視覺化流程降低部署與維護門檻，不必配置專職工程師。
- 把訂單、推薦、客服與處理結果結構化保存到既有資料庫。
- 可在完成核心 Demo 後，以 API Gateway 讓其他網站、LINE Bot 或 App 使用客服能力。

## 2. 比賽製作方式

### 2.1 什麼叫「重新開始，但用復刻」

比賽現場的工作方式不是直接展示練習專案，也不是臨場重新設計。正確方式是：

1. 先依本規格建立空白前端專案與空白 n8n workflow。
2. 根據事前練熟的節點清單，重建 WF_01 至 WF_05。
3. 使用相同的輸入 JSON、欄位名稱、Credentials 類型與測試資料驗證。
4. 前端依目前五個 webhook 的實際輸入輸出串接。
5. 最後才加入 RAG API 化、人工回覆與外部 API 等擴充。

允許事前準備的內容應以競賽規則為準；本文件定位為設計藍圖、節點檢查表、API 對照與提示詞，不替代現場搭建。

### 2.2 現場禁止做的事

- 不因為前端方便，就重寫 WF_01 至 WF_05。
- 不把 n8n 的 AI、RAG、訂單與 KPI 邏輯搬進 Next.js。
- 不為了統一格式，臨時改掉所有工作流欄位。
- 不在現場導入新框架、新資料庫或另一套 RAG 架構。
- 不以「架構更漂亮」為由犧牲能跑、能展示與能準時提交。

## 3. 工作流所有權與變更權限

| 類別 | 工作流 | 責任人／定位 | 現場策略 | 允許變更 |
|---|---|---|---|---|
| 鎖定核心 | WF_01_NewOrder | 隊友流程 | 按已練熟版本復刻 | Credentials、URL、測試值、必要欄位的小改 |
| 鎖定核心 | WF_02_AI_ProductDescription | 隊友流程 | 按已練熟版本復刻 | 同上 |
| 鎖定核心 | WF_03_AI_ProductRecommendation | 隊友流程 | 按已練熟版本復刻 | 同上 |
| 鎖定核心 | WF_04_AI_CustomerService_RAG | 隊友流程 | 按已練熟版本復刻 | 最多替換 RAG 呼叫目標、必要欄位與 Credentials |
| 鎖定核心 | WF_05_Dashboard_KPI | 隊友流程 | 按已練熟版本復刻 | Credentials、URL、測試值的小改 |
| RAG 外掛 | RAG_01_文件準備 | 既有 RAG 藍圖 | 復刻 PDF/TXT -> Ollama Embedding -> Qdrant | 可加入 scope/store_id 與 Collection 選擇 |
| RAG 外掛 | RAG_02_客服查詢_API | 由既有 RAG 客服問答複製概念 | Webhook 版 RAG 核心，供 WF_04 呼叫 | 可新增，不改 WF_04 內部主流程 |
| 客服外掛 | EXT_01_賣家人工回覆 | 新增 | 寫入賣家回覆與案件狀態 | 核心完成後新增 |
| 對外外掛 | EXT_02_Public_API_Gateway | 新增／最後做 | 驗證 API Key，轉呼叫 WF_04 | 不修改 WF_04 回傳格式 |

> 原則：先保住隊友流程，再用外掛工作流補能力。除非實際測試證明流程不能運行，否則規格書不對 WF_01 至 WF_05 做重構指令。

## 4. 現場最終架構

```text
買家端／賣家端 Next.js UI
        |
        | 同源 Route Handler（隱藏 webhook URL、轉換欄位）
        v
現有 n8n WF_01 至 WF_05
        |-- 既有 Supabase／資料庫
        |-- Gemini（商品描述、推薦）
        |-- WF_04 呼叫 RAG_02_客服查詢_API
                          |-- Qdrant
                          |-- Ollama qwen3:4b
                          `-- Gemini fallback

額外：EXT_01 賣家人工回覆
額外：EXT_02 Public API Gateway（最後有時間才做）
```

### 4.1 前端責任

- 建立買家與賣家分開頁面。
- 顯示表單、結果、錯誤、Loading 與 Demo 狀態。
- 使用 server-side adapter 呼叫現有 webhook。
- 將現有工作流輸出轉為 UI 所需型別。
- 不強迫 n8n 改名、改路徑或改成全新的統一 envelope。

### 4.2 n8n 責任

- 五個核心自動化流程。
- AI 模型呼叫、RAG、分支、資料寫入與 KPI。
- 失敗處理與人工轉接判定。
- 提供可由前端與其他專案呼叫的 webhook。

### 4.3 資料庫責任

沿用團隊現在能運行的資料庫與表格。除非缺少「客服工單／人工回覆」所需資料，否則不重建整套 Schema。

## 5. 現有五條工作流：前端配合契約

### 5.1 URL 策略

不要求工作流改成新路徑。前端 `.env` 直接保存每條正式 webhook 的完整網址：

```env
N8N_WF01_ORDER_URL="https://<n8n-host>/webhook/order-created"
N8N_WF02_DESCRIPTION_URL="https://<n8n-host>/webhook/ai-product-description"
N8N_WF03_RECOMMENDATION_URL="https://<n8n-host>/webhook/ai-product-recommendation"
N8N_WF04_CUSTOMER_SERVICE_URL="https://<n8n-host>/webhook/ai-customer-service"
N8N_WF05_DASHBOARD_URL="https://<n8n-host>/webhook/dashboard-kpi"
N8N_TIMEOUT_MS="60000"
```

以上環境變數只放在 server side，不加 `NEXT_PUBLIC_`。

### 5.2 Adapter 原則

每個工作流建立獨立 adapter，不建立一個會逼迫所有流程重構的超大型 client：

```text
src/lib/n8n/wf01-order.ts
src/lib/n8n/wf02-description.ts
src/lib/n8n/wf03-recommendation.ts
src/lib/n8n/wf04-customer-service.ts
src/lib/n8n/wf05-dashboard.ts
```

Adapter 可以：

- 將 UI 的 camelCase 轉為工作流目前接受的 snake_case。
- 保留目前流程已支援的欄位別名。
- 將不同工作流的輸出轉成一致的前端 ViewModel。
- 處理 timeout、非 JSON 回傳、HTTP 錯誤與空值。

Adapter 不可以：

- 在前端重做 Gemini 推薦。
- 在前端重做訂單驗證、扣庫存或 KPI 計算。
- 回傳假成功結果掩蓋 n8n 錯誤。
- 要求隊友為前端方便而重寫工作流。

### 5.3 五條工作流現況對照

| 工作流 | 保留的目前入口 | 前端主要動作 |
|---|---|---|
| WF_01 | `POST /webhook/order-created` | 購物車送出／建立訂單 |
| WF_02 | `POST /webhook/ai-product-description` | 賣家輸入基本商品資料，取得文案預覽 |
| WF_03 | `POST /webhook/ai-product-recommendation` | 買家輸入需求、預算、偏好，取得推薦 |
| WF_04 | `POST /webhook/ai-customer-service` | 送出客服問題，顯示答案、來源與人工狀態 |
| WF_05 | `GET /webhook/dashboard-kpi` | 賣家 Dashboard 取得 KPI 與低庫存清單 |

工作流的實際輸入輸出以現場成功測試結果為準；本規格不把推測格式當成強制標準。

## 6. 八個核心頁面

### 6.1 買家端四頁

#### A. 商品瀏覽／搜尋

- 商品卡、商品詳情、關鍵字、分類、價格、庫存與排序。
- 普通商品讀取可沿用前端目前可用的資料來源，不必為了形式額外建立 n8n 搜尋流程。
- 商品卡應帶有 `product_id`、`store_id`，供推薦、購物車與客服使用。

#### B. AI 商品推薦

- 呼叫 WF_03。
- 輸入至少包含 `query`、`store_id`、預算、偏好與 `limit`。
- 顯示真實商品、推薦理由與價格；不可由前端捏造商品。

#### C. 購物車／送出訂單

- 顯示跨賣家商品分組、數量與總額。
- 送出時呼叫 WF_01。
- 前端依 WF_01 實際接受格式組裝資料，不要求 WF_01 改成另一份新契約。
- 回傳成功後顯示訂單編號與狀態。

#### D. AI 客服（RAG）

- 呼叫 WF_04。
- 顯示 `answer`、來源、RAG 狀態與是否等待人工。
- AI 無法回答時建立／顯示等待賣家狀態。
- 買家重新整理或定時輪詢後顯示賣家回覆。

### 6.2 賣家端四頁

#### A. Dashboard

- 呼叫 WF_05。
- 顯示今日訂單、營業額、待付款、待出貨、已出貨、已完成與低庫存。
- ROI 若 WF_05 尚未提供，可先以「客服節省時間」展示卡顯示 Demo 計算，並清楚標註估算；不要為此重寫 WF_05。

#### B. 商品管理

- 商品列表、新增、編輯、上下架與庫存可沿用目前前端／資料庫功能。
- AI 文案按鈕呼叫 WF_02；結果先預覽，賣家確認後才寫入商品。
- 提供 PDF/TXT 知識文件上傳入口，呼叫 RAG_01 的 Form 或 webhook。

#### C. 訂單管理

- 顯示資料庫內訂單與狀態。
- 至少能查看訂單明細與更新展示狀態。
- 不因為頁面需求而改寫 WF_01 的核心流程。

#### D. AI 客服紀錄

- 顯示 AI 已解決、等待賣家、處理中與已解決。
- 賣家輸入回答時呼叫 EXT_01；買家端可重新取得回答。

## 7. RAG：沿用現有 n8n，僅做必要擴充

### 7.1 RAG_01 文件準備

沿用目前節點主鏈：

```text
Form Trigger
-> 準備檔案
-> Switch 判斷 PDF/TXT
-> Extract From File
-> 統一文字
-> Recursive Character Text Splitter
-> Ollama Embeddings
-> Qdrant Insert
```

只增加最少欄位：

- `scope`：`platform` 或 `store`
- `store_id`：賣家文件必填
- `document_type`
- `product_id`：可選

Collection 定案：

```text
platform_knowledge
store_<store_id>_knowledge
```

若動態 Collection 在現場不穩，允許先用一個平台 Collection 加一個 Demo 賣家 Collection，透過 Switch 連到兩個 Qdrant 節點；不要在現場為了抽象化浪費時間。

### 7.2 RAG_02 客服查詢 API

以目前的「RAG 客服問答」流程為藍圖，不重寫 RAG 演算法：

1. 複製相同的 Ollama Chat Model、Qdrant Tool、Embedding 與提示詞概念。
2. 將 Chat Trigger 版本保留作獨立測試。
3. 另外建立 Webhook Trigger 版本，供 WF_04 的 HTTP Request 呼叫。
4. 加入 Respond to Webhook，回傳目前 WF_04 已能處理的欄位。
5. Ollama 失敗時才走 Gemini fallback；Gemini 只能使用同一批檢索內容回答。

建議輸入：

```json
{
  "store_id": "store_001",
  "question": "這個商品保固多久？",
  "top_k": 3,
  "scope": "both"
}
```

建議回傳：

```json
{
  "status": "answered",
  "answer": "依知識庫內容，此商品提供一年保固。",
  "sources": [],
  "provider": "ollama",
  "needs_human": false
}
```

### 7.3 WF_04 唯一優先小改

WF_04 若目前呼叫本機 FastAPI RAG，只把該 HTTP Request 節點的 URL 改成 `RAG_02 客服查詢 API` 的 webhook URL；其他驗證、資料寫入、人工判斷與回傳節點不重構。

## 8. 人工客服

定案：RAG 解決不了時交給商品／對話所屬賣家。

最小可行流程：

```text
WF_04 判定 needs_human=true
-> 既有資料庫建立等待賣家紀錄
-> 賣家端讀取案件
-> EXT_01 接收 seller_message
-> 寫入回覆並將狀態改為 resolved
-> 買家端重新查詢後看到回覆
```

只有在既有資料庫真的沒有相關表時，才新增最小的 `support_tickets` 與 `support_messages`；不重建整套電商 Schema。

## 9. 提供 API 給其他專案

外部 API 不應要求 WF_04 改格式。最後新增 `EXT_02_Public_API_Gateway`：

```text
Webhook POST /public/v1/customer-service
-> 檢查 x-api-key
-> 驗證必要欄位
-> HTTP Request 呼叫現有 WF_04 webhook
-> 將 WF_04 實際回傳映射為公開格式
-> Respond to Webhook
```

公開請求：

```json
{
  "store_id": "store_001",
  "session_id": "partner-session-001",
  "message": "配送需要幾天？"
}
```

公開回傳：

```json
{
  "success": true,
  "answer": "依平台配送規定，預計 2 至 3 個工作天送達。",
  "needs_human": false,
  "sources": [],
  "session_id": "partner-session-001"
}
```

第一版只公開客服 API 就足夠證明可整合，不必在比賽現場一次公開所有功能。

## 10. 結構化資料庫輸出

### 10.1 必須結構化保存

- 訂單及商品明細：由 WF_01 的現有設計處理。
- AI 商品描述結果：至少保存到商品或生成紀錄。
- 推薦輸入與結果：有餘裕時保存；前端顯示不可只靠暫存字串。
- 客服對話：使用者問題、AI 回覆、來源、模型、狀態。
- 人工案件：等待賣家、賣家回覆、解決時間。
- Dashboard：由 WF_05 查詢現有資料計算。

### 10.2 資料庫原則

- 沿用現在可運行的 Supabase／PostgreSQL 表。
- 不要求改成另一套 Prisma Schema。
- 不要求所有表在現場重建。
- 只有缺表才執行 `DATABASE_MINIMAL_ADDITIONS.sql`。

## 11. 錯誤處理策略

錯誤處理以「讓流程能展示、錯誤可理解、不要靜默失敗」為目標，不要求全面重構。

| 情境 | 最小處理 |
|---|---|
| n8n webhook 未啟用 | 前端顯示工作流未啟用與重試按鈕 |
| Credentials 未設定 | n8n 執行紀錄可看到節點錯誤；前端顯示設定未完成 |
| Gemini 失敗 | WF_02／WF_03 回傳可讀錯誤；不偽造結果 |
| Ollama 失敗 | RAG_02 將檢索內容交 Gemini fallback |
| Qdrant 無結果 | 回傳 `needs_human=true`，交給賣家 |
| 資料庫失敗 | 回傳失敗，不把 UI 假資料寫成成功 |
| timeout | 前端顯示可重試；訂單重試沿用相同識別值（若現有 WF_01 支援） |
| 外部 API Key 錯誤 | Gateway 回傳 401，不呼叫 WF_04 |

## 12. README 規則

README 必須說明：

- 目標客戶：客服與工程人力有限的中小型電商企業。
- n8n 是核心，Next.js 是展示與 adapter。
- 五條核心工作流與 RAG 外掛的分工。
- Credentials 與環境變數。
- PDF/TXT 知識庫上傳方式。
- Demo 帳號與三個測試情境。
- 外部客服 API 的請求範例。

README 不得出現個人電腦絕對路徑，例如 `C:\\Users\\...`。可使用相對路徑與 `http://localhost:*`。

## 13. 四個半小時製作順序

### 第 1 階段：先跑起來（0:00-1:10）

- 建立前端骨架與八頁路由。
- 隊友復刻 WF_01 至 WF_05。
- 設定 Credentials 與資料庫。
- 用固定 payload 逐條測 webhook。

### 第 2 階段：串前端（1:10-2:30）

- 建立五個獨立 adapter。
- 串 WF_03 推薦、WF_01 訂單、WF_05 Dashboard。
- 串 WF_02 文案預覽。

### 第 3 階段：RAG 與人工（2:30-3:35）

- 復刻 RAG_01 文件準備。
- 建 RAG_02 Webhook 版客服查詢。
- WF_04 只替換 RAG URL。
- 測試無答案轉賣家與賣家回覆。

### 第 4 階段：提交（3:35-4:30）

- README、錯誤情境、Demo 資料。
- 錄製 2 至 5 分鐘 Demo。
- 外部 API Gateway 只有在核心全部成功後才做。
- 最後 20 分鐘不做架構重構。

## 14. Demo 必跑情境

1. **推薦成功**：買家輸入需求，WF_03 回傳真實商品與推薦理由。
2. **訂單成功**：加入購物車、送出，WF_01 寫入訂單；WF_05 Dashboard 數字更新。
3. **RAG 成功**：上傳 PDF/TXT，詢問文件內問題，顯示來源。
4. **轉人工成功**：詢問文件沒有的內容，WF_04 顯示等待賣家；賣家回覆後買家看到答案。
5. **商品文案成功**：賣家用 WF_02 生成文案並預覽。
6. **API 展示（有時間）**：Postman／curl 呼叫 Public API Gateway。

## 15. 完成定義

比賽版本完成不是指正式商用，而是：

- 八個核心頁面都能開啟並完成主要操作。
- WF_01 至 WF_05 都以現場復刻版本成功執行。
- 前端確實呼叫 n8n，不把核心 AI 與自動化藏在 Next.js。
- RAG 使用 Qdrant 與 Ollama，且能顯示知識庫內答案。
- 無答案能交給賣家，賣家能回覆。
- 訂單與客服結果有結構化資料。
- README 沒有個人本機位置。
- 核心成功後才做對外 API，不因加分功能拖垮主流程。
