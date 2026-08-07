"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, BarChart3, Bot, CheckCircle2, LockKeyhole, ShoppingBag, Sparkles, Store, UserRound, Workflow } from "lucide-react";

type Role = "buyer" | "seller";
type Mode = "login" | "register";

const accounts: Record<Role, { account: string; label: string; description: string }> = {
  buyer: { account: "buyer_001", label: "買家帳號", description: "逛商品、取得 AI 推薦與使用智慧客服" },
  seller: { account: "seller_001", label: "賣家帳號", description: "查看營運、管理商品知識與訂單" },
};

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<Role>("buyer");
  const [account, setAccount] = useState(accounts.buyer.account);
  const [password, setPassword] = useState("demo1234");
  const [displayName, setDisplayName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function chooseRole(nextRole: Role) {
    setRole(nextRole);
    if (mode === "login") setAccount(accounts[nextRole].account);
    setError("");
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setAccount(nextMode === "login" ? accounts[role].account : "");
    setPassword(nextMode === "login" ? "demo1234" : "");
    setDisplayName("");
    setConfirmPassword("");
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "register" && password !== confirmPassword) {
        throw new Error("兩次輸入的密碼不一致。");
      }
      const response = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, account, password, displayName }),
      });
      const result = await response.json() as { ok: boolean; message?: string; redirectTo?: string };
      if (!response.ok || !result.ok || !result.redirectTo) throw new Error(result.message || `${mode === "login" ? "登入" : "註冊"}失敗，請稍後重試。`);
      window.location.assign(result.redirectTo);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `${mode === "login" ? "登入" : "註冊"}失敗，請稍後重試。`);
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-showcase">
        <div className="login-brand"><span className="brand-mark"><span /></span><span>FlowMart<small>智營市集</small></span></div>
        <div className="login-showcase-copy">
          <span className="hero-pill"><span className="pulse-dot" /> Powered by n8n automation</span>
          <h1>一個入口，<br />兩種營運視角。</h1>
          <p>依照你的帳號角色進入正確工作區，買家專注購物體驗，賣家專注商店營運。</p>
          <div className="login-flow"><span><ShoppingBag size={17} /> 買家商城</span><ArrowRight size={16} /><span className="n8n-core">n8n</span><ArrowRight size={16} /><span><BarChart3 size={17} /> 賣家營運</span></div>
        </div>
        <div className="login-proof"><div><Workflow size={17} /><span><strong>5 條核心流程</strong><small>訂單、文案、推薦、客服、KPI</small></span></div><div><Bot size={17} /><span><strong>RAG 智慧客服</strong><small>回答與來源同步呈現</small></span></div><div><Sparkles size={17} /><span><strong>角色分流</strong><small>登入後只看自己的工作區</small></span></div></div>
      </section>

      <section className="login-panel-wrap">
        <form className={`login-panel${mode === "register" ? " register-panel" : ""}`} onSubmit={submit}>
          <div className="login-heading"><span>{mode === "login" ? "ACCOUNT ACCESS" : "CREATE ACCOUNT"}</span><h2>{mode === "login" ? "登入" : "註冊"} FlowMart</h2><p>{mode === "login" ? "先選擇帳號角色，再輸入對應的 Demo 帳號。" : "選擇使用角色並建立你的 FlowMart 帳號。"}</p></div>
          <div className="role-picker" aria-label="選擇帳號角色">
            {(["buyer", "seller"] as const).map((item) => {
              const Icon = item === "buyer" ? UserRound : Store;
              return <button type="button" className={role === item ? "active" : ""} aria-pressed={role === item} onClick={() => chooseRole(item)} key={item}><span><Icon size={20} /></span><div><strong>{accounts[item].label}</strong><small>{accounts[item].description}</small></div>{role === item && <CheckCircle2 size={18} />}</button>;
            })}
          </div>
          {mode === "register" && <label className="login-field"><span>{role === "seller" ? "商店名稱" : "顯示名稱"}</span><div><UserRound size={17} /><input autoComplete="name" minLength={2} maxLength={40} required value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder={role === "seller" ? "例如：好日選物" : "例如：小明"} /></div></label>}
          <label className="login-field"><span>帳號</span><div><UserRound size={17} /><input autoComplete="username" minLength={3} maxLength={32} required value={account} onChange={(event) => setAccount(event.target.value)} placeholder={mode === "register" ? "3–32 個英文字母、數字或底線" : undefined} /></div></label>
          <label className="login-field"><span>密碼</span><div><LockKeyhole size={17} /><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : 1} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} /></div></label>
          {mode === "register" && <label className="login-field"><span>確認密碼</span><div><LockKeyhole size={17} /><input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div></label>}
          {mode === "login" && <div className="demo-credential"><span>Demo 登入資料</span><code>{accounts[role].account}</code><code>demo1234</code></div>}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="login-submit" disabled={loading}>{loading ? `正在${mode === "login" ? "登入" : "註冊"}…` : mode === "login" ? `以${role === "buyer" ? "買家" : "賣家"}身分登入` : `建立${role === "buyer" ? "買家" : "賣家"}帳號`} {!loading && <ArrowRight size={18} />}</button>
          <p className="auth-switch">{mode === "login" ? "還沒有帳號？" : "已經有帳號？"}<button type="button" onClick={() => switchMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "立即註冊" : "返回登入"}</button></p>
          <p className="login-note">此為比賽展示用帳號系統；正式上線應改接安全的會員驗證服務。</p>
        </form>
      </section>
    </main>
  );
}
