"use client";

import { FormEvent, useState } from "react";
import { Bot, CheckCircle2, ChevronRight, Clock3, Headphones, MessageSquareReply, Send, UserRound } from "lucide-react";
import { demoTickets } from "@/src/data/demo";
import { ErrorState, LoadingState, PageHeading, SuccessState, WorkflowTag } from "@/src/components/ui";

type ApiResult = { ok: boolean; error?: { code: string; message: string } };

export default function SellerSupportPage() {
  const [selectedId, setSelectedId] = useState(demoTickets[0].id);
  const [filter, setFilter] = useState("全部");
  const [reply, setReply] = useState("您好，人為造成的螢幕破裂不在一般保固範圍；我們可以協助確認付費維修方案。");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<ApiResult["error"]>();
  const selected = demoTickets.find((ticket) => ticket.id === selectedId) || demoTickets[0];
  const visible = filter === "全部" ? demoTickets : demoTickets.filter((ticket) => ticket.status === filter);

  async function send(event: FormEvent) {
    event.preventDefault(); setState("loading"); setError(undefined);
    try {
      const response = await fetch("/api/integrations/seller-reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ticketId: selected.id, message: reply }) });
      const result = await response.json() as ApiResult;
      if (!result.ok) throw result.error;
      setState("success");
    } catch (reason) { const known = reason as ApiResult["error"]; setError({ code: known?.code || "REQUEST_FAILED", message: known?.message || "賣家回覆未送出。" }); setState("error"); }
  }

  return <div className="seller-content seller-support-page">
    <PageHeading eyebrow="HUMAN HANDOFF" title="客服案件" description="WF_04 找不到足夠來源時建立等待案件；賣家回覆透過 EXT_01 回寫，不建立第二套客服流程。" action={<div className="heading-actions"><WorkflowTag id="WF_04" label="AI 判定" /><WorkflowTag id="EXT_01" label="人工回覆" /></div>} />
    <div className="ticket-layout">
      <section className="panel ticket-list"><div className="ticket-list-head"><div className="filter-tabs">{["全部", "等待賣家", "AI 已解決", "已解決"].map((item) => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div></div>{visible.map((ticket) => <button className={selected.id === ticket.id ? "ticket active" : "ticket"} onClick={() => { setSelectedId(ticket.id); setState("idle"); }} key={ticket.id}><span className={`ticket-avatar ${ticket.status === "等待賣家" ? "human" : "ai"}`}>{ticket.status === "等待賣家" ? <UserRound size={18} /> : <Bot size={18} />}</span><div><span><strong>{ticket.customer}</strong><small>{ticket.time}</small></span><h3>{ticket.topic}</h3><p>{ticket.message}</p><em>{ticket.status}</em></div><ChevronRight size={17} /></button>)}</section>
      <section className="panel conversation-panel"><div className="conversation-head"><div><span className={`ticket-avatar ${selected.status === "等待賣家" ? "human" : "ai"}`}><Headphones size={18} /></span><div><strong>{selected.topic}</strong><span>{selected.customer} · {selected.id}</span></div></div><span className={`conversation-status ${selected.status === "等待賣家" ? "waiting" : "resolved"}`}>{selected.status === "等待賣家" ? <Clock3 size={14} /> : <CheckCircle2 size={14} />}{selected.status}</span></div><div className="conversation-body"><div className="timeline-event"><span><Bot size={15} /></span><div><small>WF_04 · 知識庫檢索</small><p>目前知識來源不足以確認「人為破損」是否屬於保固，已標記 <code>needs_human=true</code>。</p></div></div><div className="conversation-message"><span><UserRound size={16} /></span><div><small>{selected.customer}</small><p>{selected.message}</p></div></div>{state === "success" && <div className="conversation-message seller-replied"><span>FM</span><div><small>好日選物</small><p>{reply}</p></div></div>}</div><form className="reply-box" onSubmit={send}><label>賣家回覆<textarea rows={4} value={reply} onChange={(event) => setReply(event.target.value)} /></label>{state === "loading" && <LoadingState label="EXT_01 正在保存賣家回覆…" />}{state === "success" && <SuccessState title="回覆已送到 n8n" detail="買家端重新取得案件後即可顯示。" />}{state === "error" && error && <ErrorState message={error.message} code={error.code} />}<div><span><MessageSquareReply size={15} />回覆將結束等待狀態</span><button disabled={state === "loading" || !reply.trim()}><Send size={16} />送出回覆</button></div></form></section>
    </div>
  </div>;
}
