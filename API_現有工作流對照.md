# API 對照 - 現有工作流優先

## 原則

以下是前端與 n8n 的「對照」，不是要求隊友重寫成新的統一 API。工作流實際成功 payload 優先，前端 adapter 處理差異。

## WF_01 New Order

- URL env：`N8N_WF01_ORDER_URL`
- 方法：POST
- 用途：購物車／結帳資料送入現有訂單流程。
- 輸入：依現場成功測試的 direct order 或 checkout group 格式。
- 前端不得自行宣告訂單成功；必須等待工作流回應。

## WF_02 AI Product Description

- URL env：`N8N_WF02_DESCRIPTION_URL`
- 方法：POST

```json
{
  "product_name": "商品名稱",
  "category": "平板",
  "brand": "示範品牌",
  "model": "Demo 1",
  "price": 9990,
  "features": ["輕量", "長效續航"],
  "specifications": {"memory": "8GB"},
  "target_customer": "學生",
  "tone": "專業、清楚、簡潔"
}
```

## WF_03 AI Product Recommendation

- URL env：`N8N_WF03_RECOMMENDATION_URL`
- 方法：POST

```json
{
  "store_id": "store_001",
  "customer_id": "buyer_001",
  "query": "想找一萬元內適合學生的平板",
  "category": "平板",
  "budget_min": 0,
  "budget_max": 10000,
  "preferences": ["輕量", "續航"],
  "limit": 3
}
```

## WF_04 AI Customer Service

- URL env：`N8N_WF04_CUSTOMER_SERVICE_URL`
- 方法：POST

```json
{
  "store_id": "store_001",
  "session_id": "session_001",
  "customer_name": "網站訪客",
  "message": "這個商品有保固嗎？",
  "top_k": 3
}
```

前端 adapter 優先讀取：`answer`、`rag_status`、`needs_human`、`human_status`、`sources`、`session_id`。

## WF_05 Dashboard

- URL env：`N8N_WF05_DASHBOARD_URL`
- 方法：GET

前端 adapter 優先讀取：

```json
{
  "kpi": {
    "today_orders": 0,
    "today_revenue": 0,
    "pending_payment_orders": 0,
    "awaiting_shipment_orders": 0,
    "shipped_orders": 0,
    "completed_orders": 0,
    "low_stock_count": 0
  },
  "low_stock_products": []
}
```

## RAG_01 文件上傳

PDF／TXT；欄位：file、scope、store_id、document_type、product_id（可選）。

## EXT_01 賣家回覆

```json
{
  "ticket_id": "ticket_001",
  "store_id": "store_001",
  "seller_id": "seller_001",
  "message": "此商品可由門市協助進一步確認。"
}
```
