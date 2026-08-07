# FlowMart 智營市集

FlowMart 是具備買家商城、賣家後台、n8n 自動化與站內備援的電商展示專案。需要跨系統編排或 RAG 的流程優先交給 n8n；訂單、訊息、商品與營運資料則由 FlowMart 的 D1 資料庫持久化，避免單一 workflow 離線時整個網站失效。

## 系統架構

```text
買家／賣家 UI
  -> 同源 Route Handlers（身分與輸入驗證）
  -> D1：商品、訂單、買賣家訊息、RAG 問答紀錄
  -> n8n：新訂單通知、AI 商品文案、RAG 客服、Dashboard KPI
  -> n8n 未設定／未啟用時，由站內流程提供功能備援
```

所有 n8n Webhook URL 都只放在伺服器環境變數，不會暴露成 `NEXT_PUBLIC_*`。

## 八個核心頁面

| 角色 | 頁面 | 完整功能 |
|---|---|---|
| 買家 | `/products` | 商品瀏覽、搜尋、詳情、加入購物車、聯絡賣家 |
| 買家 | `/ai/recommend` | 依需求、預算、偏好、真實商品與庫存智慧排序 |
| 買家 | `/cart` | 購物車、收件資料、持久化訂單、WF_01 同步與防重複提交 |
| 買家 | `/support` | n8n RAG 客服、固定 sessionId、聯絡賣家、查看賣家回覆 |
| 賣家 | `/seller` | 今日訂單、營業額、低庫存、客服節省時間與 ROI |
| 賣家 | `/seller/products` | 新增商品、草稿／上架、低庫存提醒、AI 商品文案 |
| 賣家 | `/seller/orders` | 真實訂單列表、搜尋、篩選、明細與出貨狀態更新 |
| 賣家 | `/seller/support` | 買家訊息回覆與 RAG AI 客服問答紀錄 |

## n8n 串接現況

| 流程 | Production Webhook | 專案行為 |
|---|---|---|
| WF_01 New Order | `/webhook/new-order` | 已按 workflow 的 `customer_name/customer_email/items` 契約串接；成功時記錄 n8n reference，失敗時保留站內訂單 |
| WF_02 AI Product Description | `/webhook/ai-product-description` | 已支援 `generated_content` 回應；流程未啟用時使用站內文案備援 |
| WF_03 Recommendation | 尚未提供 | 使用站內商品、預算、關鍵字與庫存排序 |
| WF_04 RAG Customer Service | `/webhook/rag-chat` | 已串接並保存固定 sessionId 與問答紀錄 |
| WF_05 Dashboard KPI | `/webhook/dashboard-kpi` | 嘗試讀取 n8n 狀態；流程未啟用時直接由 D1 計算 KPI |

`.env.example` 已填入目前可推導的正式 Webhook URL。n8n 匯出檔若包含 `apikey`、token 或其他明碼金鑰，請先在服務端更換金鑰，並改用 n8n Credentials，不要把密鑰提交到專案。

## 啟動與驗證

```bash
npm install
npm run dev
```

本機網址為 `http://localhost:3000`。提交或發布前執行：

```bash
npm run db:generate
npm run build
```

### Demo 登入

| 角色 | 帳號 | 密碼 |
|---|---|---|
| 買家 | `buyer_001` | `demo1234` |
| 賣家 | `seller_001` | `demo1234` |

## 建議展示流程

1. 賣家新增一項庫存為 1 的商品，Dashboard 立即顯示紅色低庫存提醒。
2. 買家搜尋該商品、加入購物車並送出訂單；訂單先寫入 FlowMart，再同步 WF_01。
3. 賣家在訂單管理看到新訂單並標記出貨，Dashboard 同步更新今日數字。
4. 買家從商品詳情點「聯絡賣家」，賣家於客服紀錄頁回覆，買家回到原對話查看。
5. 買家在智慧客服詢問退換貨規則；同一 sessionId 連續追問，賣家可查看 RAG 問答紀錄與 ROI。
