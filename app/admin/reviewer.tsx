"use client";

import { useEffect, useMemo, useState } from "react";
import { getQuestionsForVersion, questions, sections } from "@/lib/assessment";

type Attempt = {
  id: string; name: string; email: string; startedAt: number; expiresAt: number;
  submittedAt: number | null; answers: Record<string, string>; mcqScore: number | null;
  manualScores: Record<string, number>; reviewerNotes: string; version: string;
};
const when = (ms: number) => new Date(ms).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function Reviewer() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const active = useMemo(() => attempts.find((r) => r.id === activeId), [attempts, activeId]);
  const activeQuestions = useMemo(() => getQuestionsForVersion(active?.version), [active?.version]);
  const total = (a: Attempt) => (a.mcqScore ?? 0) + Object.values(a.manualScores).reduce((sum, n) => sum + n, 0);

  useEffect(() => {
    fetch("/api/review", { cache: "no-store" }).then(async (r) => await r.json() as { error?: string; attempts: Attempt[] }).then((data) => {
      if (data.error) setError(data.error);
      else { setAttempts(data.attempts); setActiveId(data.attempts[0]?.id ?? ""); }
    }).catch(() => setError("Could not load responses.")).finally(() => setLoading(false));
  }, []);

  const updateScore = (id: string, value: string) => {
    setSaved(false);
    setAttempts((list) => list.map((a) => a.id === activeId ? {
      ...a, manualScores: { ...a.manualScores, [id]: Math.max(0, Math.min(10, Math.round(Number(value) || 0))) },
    } : a));
  };
  const updateNotes = (notes: string) => {
    setSaved(false);
    setAttempts((list) => list.map((a) => a.id === activeId ? { ...a, reviewerNotes: notes } : a));
  };
  const save = async () => {
    if (!active) return;
    setSaving(true); setError(""); setSaved(false);
    try {
      const response = await fetch("/api/review", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: active.id, scores: active.manualScores, notes: active.reviewerNotes }) });
      const data = await response.json() as { error?: string; saved?: boolean };
      if (!response.ok) throw new Error(data.error);
      setSaved(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setSaving(false); }
  };
  const exportCsv = () => {
    const encode = (v: unknown) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
    const columns = ["Name", "Email", "Assessment version", "Submitted", "MCQ / 30", "Manual / 70", "Total / 100", "Reviewer notes", ...questions.map((q) => q.id)];
    const lines = [columns.map(encode).join(","), ...attempts.map((a) => [
      a.name, a.email, a.version, a.submittedAt ? when(a.submittedAt) : "", a.mcqScore ?? "",
      Object.values(a.manualScores).reduce((sum, n) => sum + n, 0), total(a), a.reviewerNotes,
      ...questions.map((q) => a.answers[q.id] || ""),
    ].map(encode).join(","))];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "di-assessment-responses.csv"; a.click(); URL.revokeObjectURL(url);
  };

  return <div className="review-shell">
    <header className="topbar"><a href="/" className="brand"><span className="brand-mark">DI<span>.</span></span><span className="brand-name">DATA IMMIGRANT <small>ASSESSMENT OFFICE</small></span></a><div style={{display:"flex",alignItems:"center",gap:12}}><span className="pill dark">Reviewer access</span><button className="button outline" onClick={async()=>{await fetch("/api/admin-logout",{method:"POST"});window.location.assign("/admin");}}>Sign out</button></div></header>
    <div className="review-heading"><div><span className="eyebrow">RECRUITMENT / TECHNICAL ASSESSMENT</span><h1>Candidate responses</h1><p>Review reasoning, score written submissions and export an assessment record.</p></div><button className="button outline" onClick={exportCsv} disabled={!attempts.length}>Export CSV</button></div>
    {error && <div className="alert" role="alert">{error}</div>}
    {loading ? <p>Loading submissions…</p> : <div className="review-grid">
      <aside className="review-list"><h2>Attempts <span>{attempts.length}</span></h2>{attempts.length ? attempts.map((a) =>
        <button key={a.id} onClick={() => {setActiveId(a.id);setSaved(false);}} className={"candidate-row " + (activeId === a.id ? "active" : "")}>
          <strong>{a.name}</strong><small>{a.email}</small><span className={"status " + (a.submittedAt ? "complete" : "")}>{a.submittedAt ? "Submitted" : "In progress"} · {total(a)}/100</span>
        </button>
      ) : <p className="muted small-pad">No candidates have started yet.</p>}</aside>
      {active ? <main className="review-detail">
        <div className="detail-head"><div><span className="eyebrow">CANDIDATE / {active.submittedAt ? "SUBMITTED" : "IN PROGRESS"} · VERSION {active.version}</span><h2>{active.name}</h2><p>{active.email} · Started {when(active.startedAt)}</p></div><div className="score-box"><strong>{total(active)}<span>/100</span></strong><small>Current score</small></div></div>
        <div className="review-score-breakdown"><span>MCQ auto-score <b>{active.mcqScore ?? "—"}/30</b></span><span>Written review <b>{Object.values(active.manualScores).reduce((s,n)=>s+n,0)}/70</b></span><span>{Object.keys(active.manualScores).length} of 7 written answers graded</span></div>
        <p className="grading-rubric"><strong>Suggested 10-point rubric:</strong> 0–2: limited understanding · 3–5: partially reasoned · 6–8: sound, practical approach · 9–10: rigorous, contextual and well justified.</p>
        {sections.map((section) => <section key={section.id} className="review-section"><h3>{section.label}</h3>{activeQuestions.filter((q)=>q.section===section.id).map((question)=><div className="answer-review" key={question.id}><div className="review-qtitle"><span>{question.id.toUpperCase()}</span><strong>{question.title}</strong></div><div className="response-text">{active.answers[question.id] || <em>Not answered</em>}</div>{question.type!=="mcq" && <label className="grade-field">Score <input type="number" min="0" max="10" step="1" disabled={!active.submittedAt} value={active.manualScores[question.id] ?? ""} placeholder="—" onChange={(e)=>updateScore(question.id,e.target.value)}/> <small>/ 10</small></label>}</div>)}</section>)}
        <label className="notes-label">Reviewer notes<textarea rows={4} disabled={!active.submittedAt} value={active.reviewerNotes} onChange={(e)=>updateNotes(e.target.value)} placeholder="Strengths, risks and interview follow-up questions…"/></label>
        <div className="review-actions"><span className="muted">{saved ? "Review saved." : "Written scores and notes are saved when you select Save review."}</span><button className="button primary" disabled={!active.submittedAt || saving} onClick={save}>{saving ? "Saving…" : "Save review"}</button></div>
      </main> : <main className="review-detail empty">Select a candidate to review.</main>}
    </div>}
  </div>;
}
