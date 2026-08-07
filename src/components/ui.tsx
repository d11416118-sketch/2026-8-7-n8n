import { AlertTriangle, CheckCircle2, LoaderCircle, RotateCw, Workflow } from "lucide-react";

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><span className="section-kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

export function WorkflowTag({ id, label }: { id: string; label: string }) {
  return <span className="workflow-tag"><Workflow size={14} /><strong>{id}</strong>{label}</span>;
}

export function LoadingState({ label = "正在等待 n8n 回應…" }: { label?: string }) {
  return <div className="state-card loading-state"><LoaderCircle className="spin" size={24} /><div><strong>{label}</strong><span>請勿關閉頁面或重複送出</span></div></div>;
}

export function ErrorState({ message, code, onRetry }: { message: string; code?: string; onRetry?: () => void }) {
  return <div className="state-card error-state"><AlertTriangle size={23} /><div><strong>{message}</strong>{code && <span>{code}</span>}</div>{onRetry && <button onClick={onRetry}><RotateCw size={15} />重試</button>}</div>;
}

export function SuccessState({ title, detail }: { title: string; detail?: string }) {
  return <div className="state-card success-state"><CheckCircle2 size={23} /><div><strong>{title}</strong>{detail && <span>{detail}</span>}</div></div>;
}

export function EmptyState({ icon, title, detail }: { icon?: React.ReactNode; title: string; detail: string }) {
  return <div className="empty-state">{icon}<h3>{title}</h3><p>{detail}</p></div>;
}
