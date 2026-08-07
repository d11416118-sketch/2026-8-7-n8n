"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Bot, ChevronRight, MessageSquareText, RefreshCw, Send, Sparkles, UserRound } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type SupportMessage = { id: string; senderRole: "buyer" | "seller"; senderAccount: string; body: string; createdAt: string };
type SupportThread = { id: string; buyerAccount: string; buyerName: string; subject: string; productName?: string; status: "open" | "closed"; lastMessageAt: string; messages: SupportMessage[] };
type AiLog = { id: string; buyerAccount: string; sessionId: string; question: string; answer: string; status: "success" | "error"; createdAt: string };
type ApiResult<T> = { ok: boolean; data?: T; error?: { code: string; message: string } };

function timeLabel(value: string) {
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function SellerSupportPage() {
  const [view, setView] = useState<"messages" | "ai">("messages");
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [logs, setLogs] = useState<AiLog[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState<ApiResult<never>["error"]>();
  const [replyState, setReplyState] = useState<"idle" | "loading" | "success" | "error">("idle");

  const load = useCallback(async () => {
    setState("loading");
    setError(undefined);
    try {
      const [threadResponse, logResponse] = await Promise.all([
        fetch("/api/support/threads", { cache: "no-store" }),
        fetch("/api/support/ai-logs", { cache: "no-store" }),
      ]);
      const threadResult = await threadResponse.json() as ApiResult<SupportThread[]>;
      const logResult = await logResponse.json() as ApiResult<AiLog[]>;
      if (!threadResult.ok) throw threadResult.error;
      setThreads(threadResult.data || []);
      setLogs(logResult.ok ? logResult.data || [] : []);
      setSelectedId((current) => current || threadResult.data?.[0]?.id);
      setState("success");
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setError({ code: known?.code || "SUPPORT_LOAD_FAILED", message: known?.message || "客服紀錄暫時無法讀取。" });
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const selected = useMemo(() => threads.find((thread) => thread.id === selectedId), [threads, selectedId]);

  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") || "").trim();
    if (!message) return;
    setReplyState("loading");
    try {
      const response = await fetch("/api/support/threads", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ threadId: selected.id, message }),
      });
      const result = await response.json() as ApiResult<SupportThread>;
      if (!result.ok || !result.data) throw result.error;
      setThreads((current) => current.map((thread) => thread.id === result.data!.id ? result.data! : thread));
      form.reset();
      setReplyState("success");
      window.setTimeout(() => setReplyState("idle"), 1600);
    } catch {
      setReplyState("error");
    }
  }

  return <div className="seller-content support-records-page">
    <PageHeading eyebrow="CUSTOMER CARE" title="客服紀錄與回覆" description="查看買家聯絡訊息、直接回覆，並檢視 RAG 智慧客服的問答紀錄。" action={<div className="heading-actions"><WorkflowTag id="RAG" label="AI 客服紀錄" /><button className="refresh-button" onClick={load}><RefreshCw size={16} />更新</button></div>} />
    <div className="support-view-tabs"><button className={view === "messages" ? "active" : ""} onClick={() => setView("messages")}><MessageSquareText size={16} />客戶訊息 <span>{threads.length}</span></button><button className={view === "ai" ? "active" : ""} onClick={() => setView("ai")}><Bot size={16} />AI 客服紀錄 <span>{logs.length}</span></button></div>
    {state === "loading" && <LoadingState label="正在讀取客服紀錄…" />}
    {state === "error" && error && <ErrorState message={error.message} code={error.code} onRetry={load} />}
    {state === "success" && view === "messages" && !threads.length && <EmptyState icon={<MessageSquareText size={30} />} title="目前沒有客戶訊息" detail="買家從商品頁或智慧客服頁聯絡賣家後，對話會出現在這裡。" />}
    {state === "success" && view === "messages" && threads.length > 0 && <div className="ticket-layout">
      <section className="panel ticket-list">
        <div className="ticket-list-head"><span className="section-kicker">INBOX · {threads.length}</span></div>
        {threads.map((thread) => <button className={`ticket ${selectedId === thread.id ? "active" : ""}`} key={thread.id} onClick={() => setSelectedId(thread.id)}><span className="ticket-avatar human"><UserRound size={17} /></span><div><span><strong>{thread.buyerName}</strong><small>{timeLabel(thread.lastMessageAt)}</small></span><h3>{thread.subject}</h3><p>{thread.messages.at(-1)?.body}</p>{thread.productName && <em>{thread.productName}</em>}</div><ChevronRight size={16} /></button>)}
      </section>
      {selected && <section className="panel conversation-panel">
        <div className="conversation-head"><div><span className="ticket-avatar human"><UserRound size={17} /></span><div><strong>{selected.buyerName}</strong><span>{selected.subject}{selected.productName ? ` · ${selected.productName}` : ""}</span></div></div><span className={`conversation-status ${selected.status === "open" ? "waiting" : "resolved"}`}>{selected.status === "open" ? "處理中" : "已結案"}</span></div>
        <div className="conversation-body">{selected.messages.map((message) => <div className={`conversation-message ${message.senderRole === "seller" ? "seller-replied" : ""}`} key={message.id}><span>{message.senderRole === "seller" ? "FM" : <UserRound size={14} />}</span><div><small>{message.senderRole === "seller" ? "賣家回覆" : selected.buyerName} · {timeLabel(message.createdAt)}</small><p>{message.body}</p></div></div>)}</div>
        <form className="reply-box" onSubmit={reply}><label>回覆客戶<textarea name="message" placeholder="輸入清楚、友善的回覆…" required /></label>{replyState === "success" && <SuccessState title="回覆已送出" detail="買家重新整理聯絡賣家頁即可看到。" />}{replyState === "error" && <ErrorState message="回覆暫時無法送出。" code="REPLY_FAILED" />}<div><span><Sparkles size={14} />回覆會保存在站內客服紀錄</span><button className="primary-small" disabled={replyState === "loading"}><Send size={15} />{replyState === "loading" ? "傳送中…" : "送出回覆"}</button></div></form>
      </section>}
    </div>}
    {state === "success" && view === "ai" && <section className="panel ai-log-panel">{!logs.length ? <EmptyState icon={<Bot size={30} />} title="尚無 AI 客服紀錄" detail="買家使用 RAG 智慧客服後，問題與回答會記錄在這裡。" /> : logs.map((log) => <article className="ai-log-row" key={log.id}><div><span className={`ai-log-status ${log.status}`}><i />{log.status === "success" ? "已回答" : "失敗"}</span><small>{log.buyerAccount} · {timeLabel(log.createdAt)}</small></div><h3>{log.question}</h3><p>{log.answer}</p><code>{log.sessionId}</code></article>)}</section>}
  </div>;
}
