"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { caseStudy, durationMinutes, getQuestionsForVersion, questions, sections } from "@/lib/assessment";

type Session = {
  id: string; name: string; email: string; startedAt: number;
  expiresAt: number; submittedAt: number | null; answers: Record<string, string>; version: string;
};
type Stage = "intro" | "quiz" | "review" | "done";
const storageKey = "di-assessment-session-v1";
const minutesFormat = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
};
const countWords = (text: string) => text.trim() ? text.trim().split(/\s+/).length : 0;
const sectionIndex = (id: string) => sections.findIndex((s) => s.id === id);

function Logo() {
  return <a className="brand" href="/" aria-label="Data Immigrant assessment home">
    <span className="brand-mark">DI<span>.</span></span><span className="brand-name">DATA IMMIGRANT <small>ENGINEERING / ASSESSMENT</small></span>
  </a>;
}

function LeafGlyph() {
  return <svg viewBox="0 0 42 42" width="42" height="42" fill="none" aria-hidden="true"><path d="M32.5 8C16.8 9 9 15.7 9 27.1c0 6.2 4.7 8.6 9.5 6.5 10.1-4.4 15.5-16.5 14-25.6Z" fill="#C5E7C6"/><path d="M9 35c4.5-9 10.4-14.4 20.5-19" stroke="#226B4C" strokeWidth="2.1" strokeLinecap="round"/></svg>;
}

export default function Home() {
  const [stage, setStage] = useState<Stage>("intro");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const submitting = useRef(false);
  const initialized = useRef(false);
  const visibleQuestions = useMemo(() => getQuestionsForVersion(session?.version ?? "2"), [session?.version]);
  const currentQuestion = visibleQuestions[index];
  const answeredCount = visibleQuestions.filter((question) => answers[question.id]?.trim()).length;
  const remaining = session ? Math.max(0, session.expiresAt - now) : durationMinutes * 60 * 1000;
  const expired = Boolean(session && now > session.expiresAt);
  const section = currentQuestion ? sections[sectionIndex(currentQuestion.section)] : sections[0];
  const sectionQuestionIndex = currentQuestion ? visibleQuestions.filter((q) => q.section === currentQuestion.section).findIndex((q) => q.id === currentQuestion.id) : 0;
  const progress = (answeredCount / visibleQuestions.length) * 100;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const storedId = localStorage.getItem(storageKey);
    if (!storedId) return;
    fetch("/api/assessment?id=" + encodeURIComponent(storedId), { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error("Session no longer available."); return await response.json() as Session; })
      .then((data: Session) => {
        setSession(data); setName(data.name); setEmail(data.email);
        setAnswers(data.answers || {}); setStage(data.submittedAt ? "done" : "quiz");
      }).catch(() => localStorage.removeItem(storageKey));
  }, []);

  useEffect(() => {
    if (!session || session.submittedAt || stage === "done") return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [session, stage]);

  useEffect(() => {
    if (!session || session.submittedAt || stage === "done" || expired) return;
    setSaveState("saving");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/assessment", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: session.id, answers }),
        });
        if (!response.ok) throw new Error();
        setSaveState("saved");
      } catch { setSaveState("offline"); }
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [answers, session, stage, expired]);

  const submit = useCallback(async () => {
    if (!session || submitting.current || session.submittedAt) return;
    submitting.current = true; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/assessment", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: session.id, answers }),
      });
      const data = await response.json() as { submittedAt: number; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not submit.");
      setSession((previous) => previous ? { ...previous, submittedAt: data.submittedAt } : null);
      setStage("done");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not submit. Please retry.");
      submitting.current = false;
    } finally { setBusy(false); }
  }, [session, answers]);

  useEffect(() => {
    if (!session || session.submittedAt || !expired || submitting.current) return;
    void submit();
  }, [expired, session, submit]);

  const start = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/assessment", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await response.json() as Session & { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to begin.");
      localStorage.setItem(storageKey, data.id);
      setSession(data); setNow(Date.now()); setAnswers({}); setIndex(0); setStage("quiz");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Unable to begin. Try again."); }
    finally { setBusy(false); }
  };

  const updateAnswer = (value: string) => setAnswers((previous) => ({ ...previous, [currentQuestion.id]: value }));
  const jumpToQuestion = (nextIndex: number) => { setIndex(nextIndex); setStage("quiz"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const questionOptions = useMemo(() => {
    if (!currentQuestion?.options) return [];
    const seed = currentQuestion.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return [...currentQuestion.options].sort((a, b) => {
      const value = (s: string) => s.split("").reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, seed + 17);
      return value(a) - value(b);
    });
  }, [currentQuestion]);

  return <div className="site-shell">
    <header className="topbar"><Logo /><div className="header-right"><span className="header-tag">CANDIDATE ASSESSMENT</span><span className="header-separator" /><span className="header-version">2027 / ENGINEERING</span></div></header>
    {stage === "intro" && <main className="landing">
      <div className="landing-content">
        <div className="intro-copy">
          <div className="eyebrow intro-eyebrow"><span className="eyebrow-line" /> A DIFFERENT KIND OF TECHNICAL ASSESSMENT</div>
          <h1>Think in <em>systems.</em><br/>Build with <em>purpose.</em></h1>
          <p className="lead">Welcome to Data Immigrant's engineering competency assessment. We are interested in how you connect software engineering to field evidence, environmental questions and people.</p>
          <div className="metric-row"><div><strong>105<span>min</span></strong><small>Available time</small></div><div><strong>13</strong><small>Questions</small></div><div><strong>100</strong><small>Possible points</small></div></div>
          <div className="intro-principle"><LeafGlyph/><p><strong>What matters to us</strong><br/>Clear reasoning, thoughtful trade-offs, technical honesty and respect for the communities a solution should serve.</p></div>
        </div>
        <div className="entry-card">
          <div className="entry-card-heading"><span className="eyebrow">YOUR ASSESSMENT</span><span className="pill">Ready when you are</span></div>
          <h2>Engineering, architecture<br/>and applied impact</h2>
          <div className="section-summary">{sections.map((s, i) => <div key={s.id} className="summary-row"><div className="summary-number">{String(i + 1).padStart(2, "0")}</div><div><strong>{s.label}</strong><small>{s.detail}</small></div><span className="summary-time">{s.minutes}m</span></div>)}</div>
          <form onSubmit={start} className="candidate-form">
            <label>Full name<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name"/></label>
            <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"/></label>
            <p className="form-disclaimer">Your time begins when you select Begin assessment. You have one attempt. Answers are saved automatically; only submit work you are happy for our recruitment team to review.</p>
            {message && <div className="alert" role="alert">{message}</div>}
            <button type="submit" className="button primary wide" disabled={busy}>{busy ? "Starting…" : "Begin assessment"}</button>
            <p className="form-footnote">We collect your name, email and responses for recruitment assessment. Avoid confidential or third-party personal information. Request deletion from the assessment coordinator.</p>
          </form>
        </div>
      </div>
      <div className="context-band"><div><span className="eyebrow">CONTEXT IS PROVIDED</span><h2>The DI operating model</h2></div><div className="context-steps"><div><b>01</b><strong>Fieldwork</strong><small>Environmental and agricultural evidence · LUCAS / EMBAL</small></div><div><b>02</b><strong>Technology</strong><small>OKRA&KALE · OKTech · LabelLens · GRS BUD</small></div><div><b>03</b><strong>Impact</strong><small>Useful products, community programmes and partnerships</small></div></div></div>
    </main>}

    {stage === "quiz" && session && <main className="exam">
      <aside className="exam-side"><div className="side-eyebrow">ASSESSMENT CONTENTS</div><div className="side-sections">{sections.map((s, sIndex) => {
        const sectionQuestions = visibleQuestions.map((q, idx) => ({...q, idx})).filter((q)=>q.section===s.id);
        return <div className="side-section" key={s.id}><div className="side-section-head"><span className="side-section-num">0{sIndex+1}</span><div><strong>{s.label}</strong><small>{s.detail}</small></div></div><div className="question-pips">{sectionQuestions.map((q)=> <button key={q.id} aria-label={"Go to question " + (q.idx+1)} title={"Question " + (q.idx+1)} onClick={()=>jumpToQuestion(q.idx)} className={"pip " + (index===q.idx ? "current " : "") + (answers[q.id]?.trim() ? "answered" : "")}>{q.idx+1}</button>)}</div></div>;
      })}</div><div className="side-bottom"><span>PROGRESS</span><div className="progress-bg"><div style={{width:progress+"%"}} /></div><strong>{answeredCount} of {visibleQuestions.length} answered</strong><small>Your work is saved to this assessment session.</small></div></aside>
      <div className="exam-main">
        <div className="exam-info"><div><span className="eyebrow">{section.label.toUpperCase()} / QUESTION {String(sectionQuestionIndex+1).padStart(2,"0")}</span><div className="question-meta">{currentQuestion.type === "mcq" ? "Select one answer" : "Written response"} <span>·</span> {currentQuestion.points} points</div></div><div className={"timer " + (remaining < 600_000 ? "urgent" : "")}><span className="timer-icon">◷</span><div><strong>{minutesFormat(remaining)}</strong><small>TIME REMAINING</small></div></div></div>
        <div className="question-content">
          {index===0 && <div className="reference-note"><span className="note-icon">i</span><p><strong>Read first.</strong> DI combines environmental fieldwork, technology and social impact. Within its technology work, OKRA&KALE connects the OKFarmer publication with OKTech software products including LabelLens. GRS BUD convenes developers through Labs and venture-building. LUCAS concerns land-use/land-cover field evidence; EMBAL concerns agricultural biodiversity.{session.version === "2" && <> DI is also prototyping a <strong>Green AI Assessment / Evidence Passport</strong> that associates projects, assessments, performance and environmental metrics, evidence status, methodology versions and reports. The prototype is not a certification; assumptions, missing data and quality thresholds must remain visible.</>}</p></div>}
          {currentQuestion.section === "case" && <details className="case-context" open={index === 10}><summary><span><span className="case-dot">●</span> {caseStudy.title}</span><small>Read the case brief</small></summary><div className="case-copy"><p className="eyebrow">{caseStudy.kicker.toUpperCase()}</p>{caseStudy.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</div></details>}
          <div className="question-count">QUESTION {String(index+1).padStart(2,"0")} <span>/ {visibleQuestions.length}</span></div>
          <h1>{currentQuestion.title}</h1>
          {currentQuestion.guidance && <p className="question-guidance">{currentQuestion.guidance}</p>}
          {currentQuestion.type === "mcq" ? <fieldset className="answer-options"><legend className="sr-only">Choose one answer</legend>{questionOptions.map((option,i)=><label className={"option " + (answers[currentQuestion.id]===option ? "selected" : "")} key={option}><input type="radio" name={currentQuestion.id} checked={answers[currentQuestion.id]===option} onChange={()=>updateAnswer(option)}/><span className="option-letter">{String.fromCharCode(65+i)}</span><span className="option-text">{option}</span><span className="option-check" aria-hidden="true">{answers[currentQuestion.id]===option ? "✓" : ""}</span></label>)}</fieldset>
          : <div className="answer-text-wrap"><label className="sr-only" htmlFor={currentQuestion.id}>Your response</label><textarea id={currentQuestion.id} maxLength={10000} spellCheck value={answers[currentQuestion.id]||""} onChange={(e)=>updateAnswer(e.target.value)} placeholder={currentQuestion.type==="essay" ? "Develop your response here. Show your assumptions, reasoning and trade-offs…" : "Type your response here. Be specific and explain your approach…"} rows={currentQuestion.type==="essay" ? 11 : 8}/><div className="answer-footer"><span>Structured thinking is more important than length.</span><span>{countWords(answers[currentQuestion.id]||"")} words</span></div></div>}
          {message && <div className="alert" role="alert">{message}</div>}
        </div>
        <div className="exam-footer"><div className="save-label"><span className={"save-indicator " + saveState}></span>{saveState === "saved" ? "Responses saved" : saveState === "saving" ? "Saving answers…" : "Connection interrupted — retrying on next edit"}</div><div className="nav-actions"><button className="button outline" disabled={index===0} onClick={()=>jumpToQuestion(index-1)}>Previous</button>{index<visibleQuestions.length-1 ? <button className="button primary" onClick={()=>jumpToQuestion(index+1)}>Next question</button> : <button className="button primary" onClick={()=>setStage("review")}>Review & submit</button>}</div></div>
      </div>
    </main>}

    {stage === "review" && session && <main className="review-before-submit"><span className="eyebrow">FINAL CHECK</span><h1>Review your assessment.</h1><p>You have answered {answeredCount} of {visibleQuestions.length} questions. You can return to any question before submitting. Once submitted, your answers cannot be changed.</p><div className="review-tiles">{visibleQuestions.map((q,i)=><button onClick={()=>jumpToQuestion(i)} key={q.id} className="review-tile"><span>{String(i+1).padStart(2,"0")}</span><strong>{q.title}</strong><span className={answers[q.id]?.trim() ? "answered-label" : "unanswered-label"}>{answers[q.id]?.trim() ? "Answered" : "Unanswered"}</span></button>)}</div>{message && <div className="alert" role="alert">{message}</div>}<div className="review-submit"><span>{minutesFormat(remaining)} remaining</span><button className="button primary" onClick={()=>void submit()} disabled={busy}>{busy ? "Submitting…" : "Submit assessment"}</button></div></main>}

    {stage === "done" && <main className="complete-page"><div className="complete-symbol">✓</div><span className="eyebrow">RECEIVED / DATA IMMIGRANT</span><h1>Thank you for<br/><em>thinking with us.</em></h1><p>Your technical assessment has been submitted. The Data Immigrant team will review your written responses and contact you regarding the next step. Your scores are not displayed before review.</p><div className="confirmation-details"><span><small>CANDIDATE</small><strong>{session?.name}</strong></span><span><small>STATUS</small><strong>Submitted successfully</strong></span></div></main>}
    <footer className="site-footer"><span>© {new Date().getFullYear()} DATA IMMIGRANT KFT · BUDAPEST</span><span>FIELDWORK / TECHNOLOGY / IMPACT</span><span>ASSESSMENT SERIES 001</span></footer>
  </div>;
}
