import Link from "next/link";
import { ArrowRight, Bot, Boxes, ChartNoAxesCombined, ShoppingBag, Sparkles, Workflow } from "lucide-react";

const flows = [
  { id: "WF_01", title: "訂單自動化", icon: ShoppingBag },
  { id: "WF_02", title: "AI 商品文案", icon: Sparkles },
  { id: "WF_03", title: "智慧推薦", icon: Boxes },
  { id: "WF_04", title: "RAG 客服", icon: Bot },
  { id: "WF_05", title: "營運 KPI", icon: ChartNoAxesCombined },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link className="brand" href="/"><span className="brand-mark"><span /></span><span>FlowMart<small>智營市集</small></span></Link>
        <div><Link href="/products">買家商城</Link><Link className="solid-link" href="/seller">賣家工作台 <ArrowRight size={15} /></Link></div>
      </nav>
      <section className="landing-hero">
        <div className="landing-copy">
          <span className="hero-pill"><span className="pulse-dot" /> Powered by n8n automation</span>
          <h1>把每一次成交，<br />交給流程好好接住。</h1>
          <p>為中小商家打造的智慧營運市集。從找商品、問問題到出貨追蹤，五條 n8n 工作流讓每一步清楚、可調整、不中斷。</p>
          <div className="hero-actions"><Link className="primary-cta" href="/products">開始逛逛 <ArrowRight size={18} /></Link><Link className="text-cta" href="/ai/recommend"><Sparkles size={17} /> 讓 AI 幫我找</Link></div>
          <div className="hero-proof"><div><strong>5</strong><span>條核心工作流</span></div><div><strong>24 / 7</strong><span>智慧客服在線</span></div><div><strong>0</strong><span>假成功資料</span></div></div>
        </div>
        <div className="flow-stage" aria-label="n8n 工作流功能總覽">
          <div className="flow-stage-head"><div><Workflow size={17} /><span>FlowMart Orchestrator</span></div><span className="live-chip">● LIVE READY</span></div>
          <div className="flow-line" />
          {flows.map(({ id, title, icon: Icon }, index) => <div className="flow-node" style={{ "--node-delay": `${index * 80}ms` } as React.CSSProperties} key={id}><span><Icon size={18} /></span><div><small>{id}</small><strong>{title}</strong></div><i /></div>)}
          <div className="flow-footer"><span>UI</span><b>→</b><span className="n8n-core">n8n</span><b>→</b><span>Supabase · Qdrant · AI</span></div>
        </div>
      </section>
      <section className="landing-strip"><span>不是另一套黑盒後端</span><strong>前端只做介面與轉接，商業流程完整留在 n8n。</strong><Link href="/seller">查看營運端 →</Link></section>
    </main>
  );
}
