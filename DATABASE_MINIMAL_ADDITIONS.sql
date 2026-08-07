-- FlowMart 最小資料庫補充
-- 只有既有資料庫缺少人工客服案件／訊息時才執行。
-- 不取代 WF_01 至 WF_05 現在使用的 stores、products、orders 等表。

create extension if not exists pgcrypto;

create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  store_id text not null,
  product_id text,
  customer_id text,
  reason text not null,
  status text not null default 'waiting_seller'
    check (status in ('waiting_seller','in_progress','resolved','closed','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_support_tickets_store_status
  on support_tickets(store_id, status, created_at desc);

create table if not exists support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  sender_role text not null check (sender_role in ('buyer','seller','system')),
  sender_id text,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_messages_ticket
  on support_messages(ticket_id, created_at);

-- 若既有客服對話表已能保存 AI 回覆與來源，請直接沿用，不要建立重複表。
