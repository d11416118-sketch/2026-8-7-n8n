# 前端 Adapter 契約 - 配合現有 n8n，不要求重構

## 1. 核心原則

WF_01 至 WF_05 的實際 webhook 輸入輸出是來源真相。前端 adapter 負責吸收差異；不得以這份文件要求隊友重寫流程。

## 2. Server-only 環境變數

```env
N8N_WF01_ORDER_URL=""
N8N_WF02_DESCRIPTION_URL=""
N8N_WF03_RECOMMENDATION_URL=""
N8N_WF04_CUSTOMER_SERVICE_URL=""
N8N_WF05_DASHBOARD_URL=""
N8N_RAG_UPLOAD_URL=""
N8N_SELLER_REPLY_URL=""
N8N_TIMEOUT_MS="60000"
```

## 3. Base client

`base.ts` 回傳：

```ts
type N8nCallResult<T> =
  | { ok: true; data: T; status: number; requestId: string }
  | { ok: false; error: { code: string; message: string; retryable: boolean; raw?: unknown }; status: number; requestId: string };
```

前端 UI 可以使用一致 result，但 n8n 本身不必統一 envelope。

## 4. ViewModel

### WF_02 商品文案

```ts
type ProductDescriptionView = {
  title: string;
  shortDescription: string;
  description: string;
  features: string[];
  seoKeywords: string[];
  targetCustomer?: string;
};
```

### WF_03 推薦

```ts
type RecommendationView = {
  productId: string;
  name: string;
  price: number;
  stock?: number;
  imageUrl?: string;
  reason: string;
  score?: number;
};
```

### WF_04 客服

```ts
type CustomerServiceView = {
  sessionId: string;
  answer: string;
  ragStatus: string;
  needsHuman: boolean;
  humanStatus?: string;
  sources: Array<{ title?: string; source?: string; preview?: string; page?: number | null }>;
};
```

### WF_05 Dashboard

```ts
type DashboardView = {
  date?: string;
  todayOrders: number;
  todayRevenue: number;
  pendingPaymentOrders: number;
  awaitingShipmentOrders: number;
  shippedOrders: number;
  completedOrders: number;
  lowStockCount: number;
  lowStockProducts: unknown[];
};
```

## 5. 錯誤映射

- fetch timeout -> `N8N_TIMEOUT`
- 404 -> `WORKFLOW_NOT_ACTIVE_OR_URL_WRONG`
- 401/403 -> `N8N_AUTH_FAILED`
- 非 JSON -> `INVALID_WORKFLOW_RESPONSE`
- 5xx -> `WORKFLOW_EXECUTION_FAILED`
- 成功 HTTP 但 `success:false` -> 使用工作流原 error_code/message

不得把 error 轉成成功 Demo 資料。
