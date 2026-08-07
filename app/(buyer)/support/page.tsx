"use client";

import { FormEvent, useState } from "react";
import { Bot, FileText, Headphones, Send, Sparkles, UserRound } from "lucide-react";
import { ErrorState, LoadingState, PageHeading, WorkflowTag } from "@/src/components/ui";

type Source = { title?: string; source?: string; preview?: string; page?: number | null };
type Answer = { sessionId: string; answer: string; ragStatus: string; needsHuman: boolean; humanStatus?: string; sources: Source[] };
type Message = { role: "buyer" | "assistant"; text: string; answer?: Answer };
type ApiResult = { ok: boolean; data?: Answer; error?: { code: string; message: string } };

export default function SupportPage() {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "你好！我是 FlowMart 智慧客服。你可以詢問商品保固、配送或使用方式，我會以知識庫內容回答。" }]);
  const [input, setInput] = useState("這個商品有保固嗎？");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiResult["error"]>();
  const [sessionId] = useState(() => `session_${crypto.randomUUID().slice(0, 8)}`);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = input.trim(); if (!text || loading) return;
    setMessages((current) => [...current, { role: "buyer", text }]); setInput(""); setLoading(true); setError(undefined);
    try {
      const response = await fetch("/api/integrations/customer-service", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionId, customerName: "網站訪客", message: text, topK: 3 }) });
      const result = await response.json() as ApiResult;
      if (!result.ok || !result.data) throw result.error;
      setMessages((current) => [...current, { role: "assistant", text: result.data!.answer || "知識庫目前沒有足夠資料。", answer: result.data }]);
    } catch (reason) {
      const known = reason as ApiResult["error"];
      setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "客服工作流目前無法回應。" });
    } finally { setLoading(false); }
  }

  return <div className="content-wrap support-page">
    <PageHeading eyebrow="KNOWLEDGE-BASED SUPPORT" title="答案有來源，找不到就交給人" description="問題會進入 WF_04，由 Qdrant 檢索知識、Ollama 回答；來源不足時清楚轉交賣家。" action={<WorkflowTag id="WF_04" label="RAG 客服" />} />
    <div className="support-layout">
      <section className="chat-panel panel">
        <div className="chat-head"><div className="bot-avatar"><Bot size={20} /></div><div><strong>FlowMart 智慧客服</strong><span><i /> n8n 工作流待命</span></div><small>{sessionId}</small></div>
        <div className="messages" aria-live="polite">{messages.map((message, index) => <div className={`message ${message.role}`} key={index}><div className="message-avatar">{message.role === "assistant" ? <Sparkles size={16} /> : <UserRound size={16} />}</div><div className="bubble"><p>{message.text}</p>{message.answer?.needsHuman && <div className="human-handoff"><Headphones size={17} /><div><strong>已轉交賣家</strong><span>{message.answer.humanStatus || "等待賣家確認後回覆"}</span></div></div>}{message.answer && message.answer.sources.length > 0 && <div className="source-list"><span>回答來源</span>{message.answer.sources.map((source, sourceIndex) => <div key={sourceIndex}><FileText size={15} /><div><strong>{source.title || source.source || `知識片段 ${sourceIndex + 1}`}</strong>{source.preview && <small>{source.preview}</small>}</div>{source.page != null && <em>p.{source.page}</em>}</div>)}</div>}</div></div>)}{loading && <LoadingState label="正在檢索知識庫…" />}{error && <ErrorState message={error.message} code={error.code} />}</div>
        <form className="chat-compose" onSubmit={send}><label><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="輸入保固、配送或商品問題…" aria-label="客服問題" /><button disabled={loading || !input.trim()} aria-label="送出問題"><Send size={18} /></button></label><small>AI 只根據知識庫回答 · 找不到來源時自動轉人工</small></form>
      </section>
      <aside className="support-side"><div className="panel quick-questions"><span className="section-kicker">建議提問</span><h3>你也可以這樣問</h3>{["配送通常需要幾天？", "商品保固範圍是什麼？", "退換貨需要哪些資料？"].map((question) => <button key={question} onClick={() => setInput(question)}>{question}<span>→</span></button>)}</div><div className="knowledge-path"><span>問題</span><i /><span>Qdrant</span><i /><span>Ollama</span><i /><span>答案 / 人工</span></div></aside>
    </div>
  </div>;
}
