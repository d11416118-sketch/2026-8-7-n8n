"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Bot, ChevronRight, MessageSquareText, RotateCcw, Send, Sparkles, Store, UserRound } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type Answer = { sessionId: string; answer: string };
type Message = { role: "buyer" | "assistant"; text: string };
type SupportMessage = { id: string; senderRole: "buyer" | "seller"; body: string; createdAt: string };
type SupportThread = { id: string; subject: string; productName?: string; status: "open" | "closed"; lastMessageAt: string; messages: SupportMessage[] };
type ApiResult<T> = { ok: boolean; data?: T; error?: { code: string; message: string } };

const SESSION_STORAGE_KEY = "flowmart_rag_chat_session";
const welcomeMessage: Message = {
  role: "assistant",
  text: "你好！我是 FlowMart 智慧客服。你可以詢問退換貨、配送、付款、保固、會員制度或商品使用方式。",
};

function newSessionId() {
  return `flowmart_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

function timeLabel(value: string) {
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function SupportPage() {
  const [mode, setMode] = useState<"ai" | "seller">("ai");
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
  const [input, setInput] = useState("退貨期限多久？");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiResult<never>["error"]>();
  const [sessionId, setSessionId] = useState("");
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>();
  const [contactState, setContactState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [contactError, setContactError] = useState<ApiResult<never>["error"]>();
  const [productContext, setProductContext] = useState({ productId: "", productName: "", storeId: "store_001" });

  async function refreshThreads() {
    const response = await fetch("/api/support/threads", { cache: "no-store" });
    const result = await response.json() as ApiResult<SupportThread[]>;
    if (!result.ok) throw result.error;
    setThreads(result.data || []);
    setSelectedThreadId((current) => current || result.data?.[0]?.id);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
        const next = existing || newSessionId();
        sessionStorage.setItem(SESSION_STORAGE_KEY, next);
        setSessionId(next);
      } catch {
        setSessionId(newSessionId());
      }

      const params = new URLSearchParams(window.location.search);
      const productId = params.get("productId") || "";
      const productName = params.get("productName") || "";
      const storeId = params.get("storeId") || "store_001";
      if (params.get("contact") === "seller" || productId) setMode("seller");
      setProductContext({ productId, productName, storeId });
      void refreshThreads().catch(() => { /* The contact form remains usable. */ });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedThread = useMemo(() => threads.find((thread) => thread.id === selectedThreadId), [threads, selectedThreadId]);

  function startNewConversation() {
    const next = newSessionId();
    try { sessionStorage.setItem(SESSION_STORAGE_KEY, next); } catch { /* Keep the in-memory session. */ }
    setSessionId(next);
    setMessages([welcomeMessage]);
    setInput("");
    setError(undefined);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading || !sessionId) return;
    setMessages((current) => [...current, { role: "buyer", text: question }]);
    setInput("");
    setLoading(true);
    setError(undefined);
    try {
      const response = await fetch("/api/integrations/customer-service", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ question, sessionId }),
      });
      const result = await response.json() as ApiResult<Answer>;
      if (!result.ok || !result.data) throw result.error;
      if (result.data.sessionId !== sessionId) {
        setSessionId(result.data.sessionId);
        try { sessionStorage.setItem(SESSION_STORAGE_KEY, result.data.sessionId); } catch { /* Keep the in-memory session. */ }
      }
      setMessages((current) => [...current, { role: "assistant", text: result.data!.answer }]);
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "RAG 客服目前無法回應。" });
    } finally {
      setLoading(false);
    }
  }

  async function contactSeller(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setContactState("loading");
    setContactError(undefined);
    try {
      const response = await fetch("/api/support/threads", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          subject: data.get("subject"),
          message: data.get("message"),
          ...productContext,
        }),
      });
      const result = await response.json() as ApiResult<SupportThread>;
      if (!result.ok || !result.data) throw result.error;
      setThreads((current) => [result.data!, ...current]);
      setSelectedThreadId(result.data.id);
      form.reset();
      setContactState("success");
    } catch (reason) {
      const known = reason as ApiResult<never>["error"];
      setContactError({ code: known?.code || "CONTACT_FAILED", message: known?.message || "訊息暫時無法送出。" });
      setContactState("error");
    }
  }

  async function replySeller(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedThread) return;
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") || "").trim();
    if (!message) return;
    setContactState("loading");
    try {
      const response = await fetch("/api/support/threads", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ threadId: selectedThread.id, message }),
      });
      const result = await response.json() as ApiResult<SupportThread>;
      if (!result.ok || !result.data) throw result.error;
      setThreads((current) => current.map((thread) => thread.id === result.data!.id ? result.data! : thread));
      form.reset();
      setContactState("success");
    } catch {
      setContactState("error");
    }
  }

  return <div className="content-wrap support-page">
    <PageHeading eyebrow="CUSTOMER SUPPORT" title="智慧客服與賣家聯絡" description="一般規則由 RAG 即時回答；商品或訂單細節可直接傳訊給賣家並在同一頁查看回覆。" action={<WorkflowTag id={mode === "ai" ? "RAG" : "HUMAN"} label={mode === "ai" ? "rag-chat API" : "站內訊息"} />} />
    <div className="support-view-tabs buyer-support-tabs"><button className={mode === "ai" ? "active" : ""} onClick={() => setMode("ai")}><Bot size={16} />AI 智慧客服</button><button className={mode === "seller" ? "active" : ""} onClick={() => setMode("seller")}><Store size={16} />聯絡賣家 <span>{threads.length}</span></button></div>

    {mode === "ai" && <div className="support-layout">
      <section className="chat-panel panel">
        <div className="chat-head"><div className="bot-avatar"><Bot size={20} /></div><div><strong>FlowMart 智慧客服</strong><span><i /> n8n RAG 已連線</span></div><div className="chat-tools"><small>{sessionId || "建立聊天室中…"}</small><button type="button" onClick={startNewConversation} disabled={loading}><RotateCcw size={14} />新對話</button></div></div>
        <div className="messages" aria-live="polite">{messages.map((message, index) => <div className={`message ${message.role}`} key={`${message.role}-${index}`}><div className="message-avatar">{message.role === "assistant" ? <Sparkles size={16} /> : <UserRound size={16} />}</div><div className="bubble"><p>{message.text}</p></div></div>)}{loading && <LoadingState label="RAG 客服正在整理回答…" />}{error && <ErrorState message={error.message} code={error.code} />}</div>
        <form className="chat-compose" onSubmit={send}><label><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="輸入退換貨、配送、保固或商品問題…" aria-label="客服問題" /><button disabled={loading || !input.trim() || !sessionId}><Send size={18} /></button></label><small>同一聊天室會沿用 sessionId · 點「新對話」才會重設上下文</small></form>
      </section>
      <aside className="support-side"><div className="panel quick-questions"><span className="section-kicker">建議提問</span><h3>你也可以這樣問</h3>{["退貨期限多久？", "配送通常需要幾天？", "StudyPad Air 11 有哪些規格？"].map((question) => <button key={question} onClick={() => setInput(question)}>{question}<span>→</span></button>)}</div><div className="knowledge-path"><span>問題</span><i /><span>n8n</span><i /><span>RAG</span><i /><span>回答</span></div></aside>
    </div>}

    {mode === "seller" && <div className="buyer-contact-layout">
      <section className="panel contact-seller-form"><span className="section-kicker">NEW MESSAGE</span><h2>傳訊給好日選物</h2>{productContext.productName && <div className="contact-product"><Store size={16} /><div><small>詢問商品</small><strong>{productContext.productName}</strong></div></div>}<form onSubmit={contactSeller}><label>主旨<input name="subject" defaultValue={productContext.productName ? `詢問 ${productContext.productName}` : "商品／訂單問題"} required /></label><label>訊息<textarea name="message" rows={5} placeholder="請說明想詢問的商品、訂單或其他細節…" required /></label>{contactState === "success" && <SuccessState title="訊息已送出" detail="賣家回覆後會顯示在右側對話紀錄。" />}{contactState === "error" && contactError && <ErrorState message={contactError.message} code={contactError.code} />}<button className="submit-flow" disabled={contactState === "loading"}><Send size={16} />{contactState === "loading" ? "傳送中…" : "送出給賣家"}</button></form></section>
      <section className="buyer-conversations">{!threads.length ? <EmptyState icon={<MessageSquareText size={30} />} title="還沒有聯絡紀錄" detail="送出第一則訊息後，賣家的回覆會保留在這裡。" /> : <div className="ticket-layout buyer-ticket-layout"><div className="panel ticket-list">{threads.map((thread) => <button className={`ticket ${selectedThreadId === thread.id ? "active" : ""}`} key={thread.id} onClick={() => setSelectedThreadId(thread.id)}><span className="ticket-avatar human"><Store size={16} /></span><div><span><strong>{thread.subject}</strong><small>{timeLabel(thread.lastMessageAt)}</small></span><p>{thread.messages.at(-1)?.body}</p>{thread.productName && <em>{thread.productName}</em>}</div><ChevronRight size={16} /></button>)}</div>{selectedThread && <div className="panel conversation-panel"><div className="conversation-head"><div><span className="ticket-avatar human"><Store size={17} /></span><div><strong>好日選物</strong><span>{selectedThread.subject}</span></div></div></div><div className="conversation-body">{selectedThread.messages.map((message) => <div className={`conversation-message ${message.senderRole === "buyer" ? "seller-replied" : ""}`} key={message.id}><span>{message.senderRole === "seller" ? "FM" : <UserRound size={14} />}</span><div><small>{message.senderRole === "seller" ? "賣家" : "你"} · {timeLabel(message.createdAt)}</small><p>{message.body}</p></div></div>)}</div><form className="reply-box" onSubmit={replySeller}><label>繼續留言<textarea name="message" placeholder="輸入回覆…" required /></label><div><span>訊息會直接送到賣家客服頁</span><button className="primary-small" disabled={contactState === "loading"}><Send size={15} />送出</button></div></form></div>}</div>}</section>
    </div>}
  </div>;
}
