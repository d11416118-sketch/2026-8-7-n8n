"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    try { await fetch("/api/auth/logout", { method: "POST" }); }
    finally { window.location.assign("/login"); }
  }

  return <button type="button" className={compact ? "logout-button compact" : "logout-button"} onClick={logout} disabled={loading} aria-label="登出 FlowMart"><LogOut size={16} />{compact ? null : <span>{loading ? "登出中…" : "登出"}</span>}</button>;
}

