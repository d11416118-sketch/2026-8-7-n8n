# EXT_02 Public API Gateway 規格

## 1. 目的

在不修改 WF_04 的前提下，提供給其他網站、LINE Bot、App 或專案使用的客服 REST API。

## 2. n8n 節點

```text
Webhook POST /public/v1/customer-service
-> Code: 讀取 headers/body、驗證 x-api-key 與欄位
-> IF valid?
   |-- false -> Respond 401/400
   `-- true  -> HTTP Request: 呼叫 WF_04 production webhook
                -> Code: 映射公開格式
                -> Respond 200
-> Error branch -> Respond 502
```

API Key 可先放 n8n Credential／環境變數；不要寫死在公開 workflow JSON。

## 3. Request

Headers：

```http
Content-Type: application/json
x-api-key: partner-demo-key
```

Body：

```json
{
  "store_id": "store_001",
  "session_id": "external-session-001",
  "customer_name": "第三方網站訪客",
  "message": "這項商品有保固嗎？",
  "top_k": 3
}
```

## 4. Response

```json
{
  "success": true,
  "data": {
    "session_id": "external-session-001",
    "answer": "依知識庫內容，此商品提供一年保固。",
    "needs_human": false,
    "human_status": "not_required",
    "sources": []
  },
  "error": null
}
```

## 5. 非目標

- 第一版不公開訂單、商品修改或 Dashboard API。
- 不在 Gateway 內重做 RAG。
- 不改 WF_04 的節點與回傳，只做 mapping。
- 核心 Demo 未完成前不製作此流程。
