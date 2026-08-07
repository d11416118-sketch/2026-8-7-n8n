# Codex 分階段提示詞 - n8n 主軸復刻版

主提示詞過大或時間不足時，依序貼以下段落。每階段都以前一階段成果為基礎，不重建專案。

## 階段 1：建立八頁骨架與 adapter 架構

建立 FlowMart Next.js 前端、買家／賣家兩套 layout、八個核心頁面與 `.env.example`。建立 `src/lib/n8n/base.ts` 及 WF_01 至 WF_05 五個獨立 adapter 空殼。不要實作 n8n 的商業邏輯，不要求工作流統一格式。完成後確保 build 成功。

## 階段 2：先串最容易展示的三條流程

串接 WF_03 AI 商品推薦、WF_02 AI 商品描述、WF_05 Dashboard。完整 webhook URL 從 server env 取得。adapter 配合目前回傳格式並轉成 UI ViewModel。所有頁面有 loading、error、retry，不得用假結果冒充成功。

## 階段 3：購物車與 WF_01

完成商品卡、購物車、跨賣家分組與訂單送出。依 WF_01 當天實測 payload 串接，不重構 WF_01。成功顯示實際回傳；失敗保留 n8n 錯誤訊息。完成 build。

## 階段 4：WF_04 RAG 客服

完成客服 UI，送出 session_id、store_id、message、top_k。adapter 正規化 answer、sources、rag_status、needs_human、human_status。支援等待賣家與賣家回覆顯示。不要在 Next.js 內呼叫 Ollama、Qdrant 或 Gemini。

## 階段 5：賣家客服與文件上傳

完成賣家客服紀錄頁、回覆表單、買家端重新取得回覆。新增 PDF/TXT 上傳 UI，轉發到 n8n RAG 文件準備工作流。不要承諾其他格式。

## 階段 6：README、錯誤與收尾

移除個人本機絕對路徑。補 README、Demo 帳號、環境變數、工作流對照與錯誤說明。執行 lint、typecheck、build。列出仍需人工填入的 webhook URL，不修改 WF_01 至 WF_05。

## 階段 7：有時間才做外部 API 展示

只新增一個文件或測試頁，示範第三方系統如何呼叫 n8n Public API Gateway 的客服端點。不要為此改動五條核心工作流，也不要拖延核心提交。
