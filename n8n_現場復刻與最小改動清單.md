# n8n 現場復刻與最小改動清單

這不是「修復清單」。WF_01 至 WF_05 視為隊友已測試並可運行的流程；本清單只協助現場復刻與串接。

## A. 共通復刻順序

每條流程都依此順序：

1. 新建空白 workflow。
2. 依練習版本放入相同節點與連線。
3. 設定 Credentials，不把 key 寫進 Code node。
4. 設定 production webhook path。
5. 使用固定測試 payload 執行一次。
6. 檢查 Respond to Webhook 的 HTTP 回應。
7. Active 後再把 production URL 填入前端 `.env`。
8. 截圖保留成功 execution，供 Demo／除錯。

## B. WF_01 至 WF_05 鎖定規則

- 不重命名工作流與核心節點，避免隊友找不到。
- 不為了統一 API 格式重寫 Code node。
- 不把既有 Supabase 操作改成另一套 ORM。
- 不更換 Gemini／資料庫／Webhook 架構。
- 除非實際 execution 失敗，否則不改主要連線。
- 允許小改：Credentials、host URL、測試值、環境相關設定、WF_04 的 RAG 目標 URL。

## C. 五條流程測試表

| 流程 | 目前 production path | 最小成功條件 |
|---|---|---|
| WF_01_NewOrder | `/webhook/order-created` | 接到訂單 payload、流程完成、DB 有結構化結果、前端拿到成功回應 |
| WF_02_AI_ProductDescription | `/webhook/ai-product-description` | Gemini 回合法 JSON，前端顯示文案預覽 |
| WF_03_AI_ProductRecommendation | `/webhook/ai-product-recommendation` | 依真實候選商品回推薦，不憑空產生商品 |
| WF_04_AI_CustomerService_RAG | `/webhook/ai-customer-service` | 回答、來源、needs_human 狀態可被前端顯示 |
| WF_05_Dashboard_KPI | `/webhook/dashboard-kpi` | 回傳 kpi 與 low_stock_products |

## D. RAG_01 文件準備復刻

節點順序：

```text
Form Trigger
-> 準備檔案 Code
-> Switch PDF/TXT
-> Extract From File
-> 統一文字 Code
-> Qdrant Vector Store (insert)
   |-- Ollama Embeddings
   `-- Default Data Loader -> Recursive Character Splitter
```

最小新增：表單加入 scope、store_id、document_type；使用 Switch 選擇 `platform_knowledge` 或 `store_<store_id>_knowledge`。若動態名稱不穩，使用兩個固定 Qdrant 節點。

## E. RAG_02 客服查詢 API 復刻

以目前 Chat Trigger 版為參考，建立另一條 Webhook 版：

```text
Webhook POST
-> 驗證 question/store_id/top_k
-> 判斷 Collection
-> AI Agent + Qdrant Tool + Ollama
-> 若 Ollama error：Gemini fallback
-> 整理 answer/status/sources/needs_human
-> Respond to Webhook
```

WF_04 只需把原 RAG HTTP Request 的 URL 指向此 webhook；不要重寫 WF_04。

## F. EXT_01 賣家回覆（核心完成後）

```text
Webhook POST
-> 驗證 ticket_id/store_id/message
-> 更新既有客服案件／對話表
-> 新增 seller message
-> 將 status 改為 resolved
-> Respond
```

若 WF_04 已有可用的客服資料表，直接沿用；不要創第二套重複表。

## G. EXT_02 Public API Gateway（最後做）

```text
Webhook POST /public/v1/customer-service
-> 檢查 x-api-key
-> HTTP Request 呼叫 WF_04 production webhook
-> 映射公開格式
-> Respond
```

第一版只提供客服 API。這條是加分展示，不可優先於五條核心流程、RAG 與 Demo 影片。

## H. 現場停止改動條件

下列條件成立後，不再整理架構：

- 五條流程各成功一次。
- 推薦、文案、訂單、客服、Dashboard 都能由前端觸發。
- RAG 有答案與無答案兩種情境成功。
- 賣家能回覆至少一筆人工案件。
- 剩餘時間少於 30 分鐘。
