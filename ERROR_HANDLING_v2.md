# FlowMart 錯誤處理手冊 - 最小改動版

## 1. 目標

本手冊用於比賽現場快速判斷錯在哪一層。原則是先恢復 Demo，不因錯誤臨時重構 WF_01 至 WF_05。

## 2. 三層定位

1. 前端層：瀏覽器／Next.js Route Handler。
2. n8n 層：Webhook、Credentials、節點 execution。
3. 服務層：Supabase、Qdrant、Ollama、Gemini。

## 3. 快速檢查順序

1. 直接在 n8n 用固定 payload Execute Workflow。
2. n8n 成功後，用 production webhook 搭配 Postman／curl 測試。
3. webhook 成功後，才檢查前端 adapter。
4. 不要三層一起改。

## 4. 常見錯誤

| 現象 | 優先檢查 | 處理 |
|---|---|---|
| 前端 404 | production URL／workflow Active | 啟用 workflow，重新複製 production URL |
| 前端 timeout | Ollama 初次載入、n8n execution | 增加 server timeout；先單獨測 Ollama／n8n |
| WF_02／WF_03 無結果 | Gemini Credential、模型名稱 | 修 Credential／模型；不改流程架構 |
| WF_04 RAG 連不上 | RAG_02 URL、Webhook Active | 只更換 WF_04 的 RAG Request URL |
| Qdrant 查無資料 | Collection 名稱、文件是否匯入 | 重新執行 RAG_01；確認 platform/store Collection |
| A 賣家查到 B 賣家 | Collection 選擇錯誤 | 依 store_id 選擇 `store_<id>_knowledge` |
| Ollama 失敗 | Ollama Credential、模型是否存在 | 觸發 Gemini fallback；不要讓 Gemini無來源自由回答 |
| AI 回非法 JSON | 模型輸出／解析節點 | 回傳可讀錯誤或重試一次；不在前端猜資料 |
| 訂單重複 | 使用者重按、前端重試 | 若 WF_01 已支援識別值則沿用；否則鎖按鈕直到回應 |
| Dashboard 舊資料 | DB 尚未寫入／日期時區 | 先確認 WF_01 成功，再執行 WF_05 |
| 賣家看不到工單 | WF_04 未保存 needs_human | 檢查 DB execution；不要另外重建第二套流程 |
| 外部 API 401 | x-api-key | 修正 Gateway Credential／header |

## 5. 前端錯誤文案

- `WORKFLOW_NOT_ACTIVE`：此自動化流程尚未啟用，請確認 n8n workflow。
- `WORKFLOW_TIMEOUT`：流程處理時間較長，請稍後重試。
- `AI_PROVIDER_ERROR`：AI 服務暫時無法使用，請稍後再試。
- `RAG_NO_SOURCE`：目前知識庫沒有足夠資料，已轉交賣家確認。
- `DATABASE_ERROR`：資料暫時無法保存，請勿重複提交並聯絡管理者。

## 6. 現場止損

- 剩 45 分鐘：停止新增功能，只測核心。
- 剩 30 分鐘：不再修改 WF_01 至 WF_05 節點結構。
- 剩 20 分鐘：錄 Demo、整理 README、上傳。
- Public API Gateway 失敗時直接不展示，不影響主作品。
