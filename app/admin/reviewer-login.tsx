"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewerLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin-login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Sign-in failed.");
      setPassword("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally { setBusy(false); }
  };

  return <main className="admin-guard"><div className="guard-card">
    <span className="eyebrow">DATA IMMIGRANT · RESTRICTED</span>
    <h1>Review assessment responses</h1>
    <p>Enter the private reviewer password provided by the assessment coordinator.</p>
    <form onSubmit={submit} className="candidate-form">
      <label>Reviewer password<input type="password" value={password} autoComplete="current-password" required onChange={(e) => setPassword(e.target.value)} placeholder="Reviewer password" /></label>
      {error && <div className="alert" role="alert">{error}</div>}
      <button className="button primary wide" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in to review"}</button>
    </form>
    <a className="button outline" href="/">Return to assessment</a>
  </div></main>;
}
