"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bot, RotateCcw, Send, Sparkles, UserRound } from "lucide-react";
import { ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type Answer = { sessionId: string; answer: string };
type Message = { role: "buyer" | "assistant"; text: string };
type ApiResult = { ok: boolean; data?: Answer; error?: { code: string; message: string } };

const SESSION_STORAGE_KEY = "flowmart_rag_chat_session";
const welcomeMessage: Message = {
  role: "assistant",
  text: "你好！我是 FlowMart 智慧客服。你可以詢問退換貨、配送、付款、保固、會員制度或商品使用方式。",
};

function newSessionId() {
  return `flowmart_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

export default function SupportPage() {
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
  const [input, setInput] = useState("退貨期限多久？");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiResult["error"]>();
  const [sessionId, setSessionId] = useState("");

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
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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
      const result = await response.json() as ApiResult;
      if (!result.ok || !result.data) throw result.error;

      if (result.data.sessionId !== sessionId) {
        setSessionId(result.data.sessionId);
        try { sessionStorage.setItem(SESSION_STORAGE_KEY, result.data.sessionId); } catch { /* Keep the in-memory session. */ }
      }
      setMessages((current) => [...current, { role: "assistant", text: result.data!.answer }]);
    } catch (reason) {
      const known = reason as ApiResult["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "RAG 客服目前無法回應。" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="content-wrap support-page">
      <PageHeading
        eyebrow="RAG CONVERSATIONAL SUPPORT"
        title="同一段對話，客服記得上下文"
        description="問題會送到 n8n RAG 客服；同一個聊天室持續使用相同 sessionId，讓後續追問保留對話脈絡。"
        action={<WorkflowTag id="RAG" label="rag-chat API" />}
      />
      <div className="support-layout">
        <section className="chat-panel panel">
          <div className="chat-head">
            <div className="bot-avatar"><Bot size={20} /></div>
            <div><strong>FlowMart 智慧客服</strong><span><i /> n8n RAG 已連線</span></div>
            <div className="chat-tools">
              <small>{sessionId || "建立聊天室中…"}</small>
              <button type="button" onClick={startNewConversation} disabled={loading} aria-label="開始新對話"><RotateCcw size={14} />新對話</button>
            </div>
          </div>
          <div className="messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`message ${message.role}`} key={`${message.role}-${index}`}>
                <div className="message-avatar">{message.role === "assistant" ? <Sparkles size={16} /> : <UserRound size={16} />}</div>
                <div className="bubble"><p>{message.text}</p></div>
              </div>
            ))}
            {loading && <LoadingState label="RAG 客服正在整理回答…" />}
            {error && <ErrorState message={error.message} code={error.code} />}
          </div>
          <form className="chat-compose" onSubmit={send}>
            <label>
              <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="輸入退換貨、配送、保固或商品問題…" aria-label="客服問題" />
              <button disabled={loading || !input.trim() || !sessionId} aria-label="送出問題"><Send size={18} /></button>
            </label>
            <small>同一聊天室會沿用 sessionId · 點「新對話」才會重設上下文</small>
          </form>
        </section>
        <aside className="support-side">
          <div className="panel quick-questions">
            <span className="section-kicker">建議提問</span>
            <h3>你也可以這樣問</h3>
            {["退貨期限多久？", "配送通常需要幾天？", "StudyPad Air 11 有哪些規格？"].map((question) => (
              <button key={question} onClick={() => setInput(question)}>{question}<span>→</span></button>
            ))}
          </div>
          <div className="knowledge-path"><span>問題</span><i /><span>n8n</span><i /><span>RAG</span><i /><span>回答</span></div>
        </aside>
      </div>
    </div>
  );
}
