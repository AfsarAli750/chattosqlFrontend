"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowDownToLine, ArrowRight, Braces, Check, ChevronDown, CircleHelp, Clock3, Command, Database, Eye, EyeOff, FileCode2, KeyRound, Layers3, LogOut, MessageSquareText, Mic, Moon, Plus, Send, ShieldCheck, Sparkles, Sun, Table2, X } from "lucide-react";

const API = "/api/backend";
type Result = { question: string; sql_query?: string; query_result?: unknown; answer?: string; error?: string | null };
type HistoryItem = { question: string; answer: string; time: string };
type SavedConnection = { id: number; name: string };
type SpeechResultLike = { isFinal: boolean; 0: { transcript: string } };
type SpeechEventLike = { resultIndex: number; results: ArrayLike<SpeechResultLike> };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

async function request(path: string, body?: unknown) {
  const hasBody = body !== undefined;
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, { method: hasBody ? "POST" : "GET", credentials: "include", headers: hasBody ? { "Content-Type": "application/json" } : undefined, body: hasBody ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Can't reach the frontend API proxy. Check that the frontend server is running, then retry.");
  }
  const responseText = await response.text();
  let data: unknown = {};
  try { data = responseText ? JSON.parse(responseText) : {}; } catch { data = {}; }
  if (!response.ok) {
    const detail = data && typeof data === "object" ? (data as { detail?: unknown }).detail : undefined;
    if (typeof detail === "string") throw new Error(detail);
    if (Array.isArray(detail)) {
      const messages = detail.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const issue = item as { loc?: unknown[]; msg?: unknown };
        const field = Array.isArray(issue.loc) ? issue.loc.filter((part) => part !== "body").join(" → ") : "";
        const message = typeof issue.msg === "string" ? issue.msg : "Invalid value";
        return [`${field ? `${field}: ` : ""}${message}`];
      });
      if (messages.length) throw new Error(messages.join("; "));
    }
    if (detail !== undefined) throw new Error(typeof detail === "object" ? JSON.stringify(detail) : String(detail));
    if (responseText.trim()) throw new Error(responseText.trim().slice(0, 1000));
    throw new Error(`Request failed (${response.status})`);
  }
  return data;
}

function prettyRows(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw.map((row) => row && typeof row === "object" ? row as Record<string, unknown> : { value: row });
  if (raw && typeof raw === "object") return [raw as Record<string, unknown>];
  return [];
}

function parseConnections(data: unknown): SavedConnection[] {
  const entries = Array.isArray(data) ? data : data && typeof data === "object" && Array.isArray((data as Record<string, unknown>).connections) ? (data as { connections: unknown[] }).connections : [];
  return entries.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const id = Number(row.id);
    if (!Number.isInteger(id) || id < 1) return [];
    const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : `Database ${id}`;
    return [{ id, name }];
  });
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [databaseUrl, setDatabaseUrl] = useState("");
  const [databaseName, setDatabaseName] = useState("");
  const [databases, setDatabases] = useState<SavedConnection[]>([]);
  const [selectedDatabaseId, setSelectedDatabaseId] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const [savedConnections, setSavedConnections] = useState(0);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"results" | "sql">("results");
  const [showConnection, setShowConnection] = useState(false);
  const [connectCalloutDismissed, setConnectCalloutDismissed] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);

  const rows = useMemo(() => prettyRows(result?.query_result), [result]);
  const columns = useMemo(() => [...new Set(rows.flatMap((row) => Object.keys(row)))], [rows]);
  const selectedDatabase = databases.find((database) => database.id === selectedDatabaseId) ?? null;

  async function authenticate(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (authMode === "register") await request("/auth/register", { email, password });
      await request("/auth/login", { email, password });
      setSignedIn(true);
      window.localStorage.setItem("queryly:email", email);
      setLoadingConnections(true);
      try {
        const savedDatabaseList = await request("/query/");
        const connections = parseConnections(savedDatabaseList);
        const isConnected = connections.length > 0;
        setDatabases(connections);
        setSelectedDatabaseId(connections[0]?.id ?? null);
        setSavedConnections(connections.length);
        setConnected(isConnected);
        window.localStorage.setItem(`queryly:database-connected:${email.toLowerCase()}`, String(isConnected));
      } catch {
        setConnected(false);
        setDatabases([]);
        setSelectedDatabaseId(null);
        setSavedConnections(0);
        setError("Signed in, but the saved databases could not be loaded. Check that the backend is running and your login cookie is being sent.");
      } finally {
        setLoadingConnections(false);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in"); }
    finally { setBusy(false); }
  }

  async function connectDatabase(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const saved = await request("/query/database", {
        db_url: databaseUrl.trim(),
        database_name: databaseName.trim(),
      }) as { id?: number };
      if (!Number.isInteger(saved.id) || (saved.id ?? 0) < 1) {
        throw new Error("The database was submitted, but the server did not return a valid connection ID.");
      }
      const added = { id: saved.id as number, name: databaseName.trim() || `Database ${saved.id}` };
      setDatabases((current) => [added, ...current.filter((connection) => connection.id !== added.id)]);
      setSelectedDatabaseId(added.id);
      setSavedConnections((count) => count + 1);
      window.localStorage.setItem(`queryly:database-connected:${email.toLowerCase()}`, "true");
      setConnected(true);
      setDatabaseName(""); setDatabaseUrl("");
      setShowConnection(false);
    }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save database connection"); }
    finally { setBusy(false); }
  }

  async function refreshDatabases() {
    setLoadingConnections(true);
    try {
      const data = await request("/query/");
      const connections = parseConnections(data);
      setDatabases(connections);
      setSavedConnections(connections.length);
      setConnected(connections.length > 0);
      if (!connections.some((connection) => connection.id === selectedDatabaseId)) {
        setSelectedDatabaseId(connections[0]?.id ?? null);
      }
      window.localStorage.setItem(`queryly:database-connected:${email.toLowerCase()}`, String(connections.length > 0));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load saved databases");
    } finally {
      setLoadingConnections(false);
    }
  }

  async function ask(event: React.FormEvent) {
    event.preventDefault(); if (!question.trim()) return; setBusy(true); setError("");
    try {
      if (selectedDatabaseId === null) throw new Error("Select a saved database before asking a question.");
      const data = await request("/query/ask", { question: question.trim(), db_id: selectedDatabaseId }) as Result;
      setResult(data); setTab(data.error ? "sql" : "results");
      setNotice(data.answer == null ? "Only one SELECT operation can be performed per query." : "");
      setHistory((items) => [{ question: data.question, answer: data.answer || data.error || "Query completed", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }, ...items]);
      setQuestion("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not run your question"); }
    finally { setBusy(false); }
  }

  async function runQuestion() {
    if (!question.trim() || busy) return;
    setBusy(true); setError("");
    try {
      if (selectedDatabaseId === null) throw new Error("Select a saved database before asking a question.");
      const data = await request("/query/ask", { question: question.trim(), db_id: selectedDatabaseId }) as Result;
      setResult(data); setTab(data.error ? "sql" : "results");
      setNotice(data.answer == null ? "Only one SELECT operation can be performed per query." : "");
      setHistory((items) => [{ question: data.question, answer: data.answer || data.error || "Query completed", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }, ...items]);
      setQuestion("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not run your question"); }
    finally { setBusy(false); }
  }

  function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    setError("");
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event) => {
      const words: string[] = [];
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) words.push(result[0].transcript.trim());
      }
      const transcript = words.filter(Boolean).join(" ");
      if (transcript) setQuestion((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}${transcript}`);
    };
    recognition.onerror = () => {
      setListening(false);
      setError("Could not hear you. Check microphone permission and try again.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Could not start voice input. Please try again.");
    }
  }

  async function logout() { try { await request("/auth/logout", {}); } finally { window.localStorage.removeItem("queryly:email"); setSignedIn(false); setConnected(false); setSavedConnections(0); setDatabases([]); setSelectedDatabaseId(null); setResult(null); } }
  async function copySql() { if (result?.sql_query) await navigator.clipboard.writeText(result.sql_query); }

  useEffect(() => {
    setDarkMode(window.localStorage.getItem("queryly:theme") === "dark");
    const savedEmail = window.localStorage.getItem("queryly:email");
    if (savedEmail) setEmail(savedEmail);
    setLoadingConnections(true);
    void request("/query/")
      .then((data) => {
        const connections = parseConnections(data);
        setSignedIn(true);
        setDatabases(connections);
        setSelectedDatabaseId(connections[0]?.id ?? null);
        setSavedConnections(connections.length);
        setConnected(connections.length > 0);
      })
      .catch(() => {
        setSignedIn(false);
      })
      .finally(() => setLoadingConnections(false));
    setThemeLoaded(true);
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    window.localStorage.setItem("queryly:theme", darkMode ? "dark" : "light");
  }, [darkMode, themeLoaded]);

  useEffect(() => {
    if (!result) return;
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 6000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setResult(null);
        setQuestion("");
        questionInputRef.current?.focus();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && connected && selectedDatabaseId !== null && question.trim() && !busy) {
        event.preventDefault();
        void runQuestion();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [connected, selectedDatabaseId, question, busy]);

  if (!signedIn) return <main className="auth-shell">
    <section className="auth-visual"><div className="auth-brand"><span className="brand-mark"><Layers3 size={19}/></span><span>Chat to SQL</span></div><div className="auth-copy"><span className="eyebrow"><Sparkles size={14}/> YOUR DATA, IN PLAIN ENGLISH</span><h1>Curiosity is a<br/><span>query away.</span></h1><p>Ask questions in your own words. Get clear answers from your database, powered by SQL.</p><div className="preview-card"><div className="preview-top"><span className="live-dot"/> LIVE QUERY <span className="preview-time">just now</span></div><div className="preview-question"><span className="mini-avatar">C</span> Which products drove the most revenue this month?</div><div className="preview-sql"><span>SELECT</span> product_name, <span>SUM</span>(revenue)<br/><span>FROM</span> orders <span>GROUP BY</span> product_name<br/><span>ORDER BY</span> revenue <span>DESC LIMIT</span> 5;</div><div className="preview-answer"><span className="answer-icon"><Sparkles size={13}/></span>    <div><b>Top performer: Studio Headphones</b><small>Generated in 1.2 seconds · 5 rows</small></div><ArrowRight size={15}/></div></div></div><div className="auth-foot"><span>Built for the curious.</span><span>Secure by design <ShieldCheck size={13}/></span></div></section>
    <section className="auth-panel"><div className="auth-form-wrap"><div className="mobile-brand"><span className="brand-mark"><Layers3 size={19}/></span> Chat to SQL</div><button className="theme-toggle auth-theme-toggle" onClick={() => setDarkMode((mode) => !mode)} aria-label={darkMode ? "Switch to day mode" : "Switch to night mode"}>{darkMode ? <Sun size={15}/> : <Moon size={15}/>}<span>{darkMode ? "Day mode" : "Night mode"}</span></button><span className="form-kicker">{authMode === "login" ? "WELCOME BACK" : "GET STARTED"}</span><h2>{authMode === "login" ? "Sign in to Queryly" : "Create your account"}</h2><p className="form-sub">{authMode === "login" ? "Your data is waiting for you." : "A better way to talk to your data."}</p><form onSubmit={authenticate} className="auth-form"><label>Email address</label><input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required/><label>Password</label><div className="password-field"><input type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}/><button type="button" className="icon-button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>{error && <div className="error-banner"><CircleHelp size={15}/>{error}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy ? "    Please wait..." : authMode === "login" ? "Sign in" : "Create account"}<ArrowRight size={16}/></button></form><div className="auth-switch">{authMode === "login" ? "New to Queryly?" : "Already have an account?"}<button onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setError(""); }}>{authMode === "login" ? "Create an account" : "Sign in"}</button></div><div className="secure-note"><ShieldCheck size={15}/> Your credentials are encrypted and secure</div></div></section>
  </main>;

  return <main className="app-shell"><aside className="sidebar"><div className="side-brand"><button type="button" className="brand-home" onClick={() => { setResult(null); setQuestion(""); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Chat to SQL home"><span className="brand-mark"><Layers3 size={19}/></span><span>Chat to SQL</span></button><button className="collapse-button" aria-label="Toggle sidebar"><Command size={15}/></button></div>  <button className="new-query" onClick={() => { setResult(null); setQuestion(""); }}><Plus size={16}/> New query <span>Ctrl K</span></button><div className="nav-label">WORKSPACE</div><button className="nav-item active"><MessageSquareText size={17}/> Ask your data</button><button className="nav-item" onClick={() => { setShowConnection(true); void refreshDatabases(); }}><Database size={17}/> Database <span className={`nav-status ${connected ? "good" : ""}`}/></button><div className="history-heading"><span className="nav-label">RECENT</span><Clock3 size={14}/></div><div className="history-list">{history.length ? history.map((item, i) => <button className="history-item" key={`${item.time}-${i}`} onClick={() => setQuestion(item.question)}><span className="history-bullet"/>{item.question}</button>) : <p className="empty-history">Your queries will show up here.</p>}</div><div className="sidebar-bottom"><button type="button" className="plan-card" onClick={() => { setShowConnection(true); void refreshDatabases(); }}><span className="plan-icon"><Activity size={15}/></span><span className="plan-copy"><b>Your workspace</b><span>{connected ? "Database connected" : "Connect a database to begin"}</span></span><ArrowRight size={14}/></button><div className="profile-row"><span className="profile-avatar">{email.charAt(0).toUpperCase() || "U"}</span><span className="profile-info"><b>{email.split("@")[0] || "Your account"}</b><small>Personal workspace</small></span><button className="logout-button" onClick={() => void logout()} aria-label="Log out"><LogOut size={16}/></button></div></div></aside>
    <section className="main-panel"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>Ask your data</b></div><div className="top-actions"><div className="connection-indicator"><span className={`status-dot ${connected ? "online" : ""}`}/>{connected ? `${savedConnections} saved` : "No database"}</div><button className="theme-toggle" onClick={() => setDarkMode((mode) => !mode)} aria-label={darkMode ? "Switch to day mode" : "Switch to night mode"} title={darkMode ? "Switch to day mode" : "Switch to night mode"}>{darkMode ? <Sun size={15}/> : <Moon size={15}/>}<span>{darkMode ? "Day" : "Night"}</span></button><span className="top-avatar">{email.charAt(0).toUpperCase() || "U"}</span><button className="top-logout" onClick={() => void logout()} title="Log out"><LogOut size={15}/><span>Log out</span></button></div></header>{notice && <div className="notification-toast" role="status"><CircleHelp size={16}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={15}/></button></div>}<div className="workspace-scroll"><div className="work-area"><div className="page-heading"><div><span className="eyebrow"><span className="eyebrow-dot"/> CHAT TO SQL</span><h1>Ask your data<span className="heading-period">.</span></h1><p>Turn questions into insights. No SQL required.</p></div><button className="connect-button" onClick={() => { setShowConnection(true); void refreshDatabases(); }}><Database size={16}/>{connected ? `Manage database (${savedConnections})` : "Connect database"}<ChevronDown size={14}/></button></div>
      {error && !showConnection && <div className="error-banner page-error" role="alert"><CircleHelp size={15}/><span>{error}</span><button type="button" onClick={() => void refreshDatabases()} disabled={loadingConnections}><Activity size={14}/> {loadingConnections ? "Retrying…" : "Retry"}</button></div>}
      {!connected && !loadingConnections && !connectCalloutDismissed && <div className="connect-callout"><div className="callout-icon"><Database size={19}/></div><div className="callout-copy"><b>First, connect your database</b><span>Add a database connection to start asking questions about your data.</span></div><button className="callout-button" onClick={() => setShowConnection(true)}>Connect database <ArrowRight size={15}/></button>      <button className="callout-close" aria-label="Dismiss" onClick={() => setConnectCalloutDismissed(true)}><X size={16}/></button></div>}
      {loadingConnections && <div className="database-list-card"><div className="database-list-heading"><Database size={16}/><b>      Loading your databases...</b></div></div>}
      {connected && selectedDatabase && <section className="database-list-card active-database-card"><div className="database-list-heading"><div><Database size={16}/><b>Active database</b><span>Selected</span></div><button onClick={() => { setShowConnection(true); void refreshDatabases(); }}>Change database</button></div><div className="active-database-summary"><span className="database-list-icon"><Database size={16}/></span><span className="database-list-name"><b>{selectedDatabase.name}</b><small>Connection ID {selectedDatabase.id}</small></span></div></section>}
      <div className="query-layout"><div className="query-column"><section className="ask-card"><div className="ask-card-head"><button type="button" className="ask-spark ask-focus" onClick={() => questionInputRef.current?.focus()} aria-label="Focus question input" title="Focus question input"><Sparkles size={15}/></button><b>Ask a question</b><span className="beta-pill">AI POWERED</span><button className="help-button" title="Ask a plain-English question"><CircleHelp size={16}/></button></div><form onSubmit={ask}><textarea ref={questionInputRef} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. What were our top 5 products by revenue last month?" maxLength={5000}/><div className="ask-card-bottom"><span><KeyRound size={13}/> {connected ? "Connected to your database" : "Connect a database to get started"}</span><div className="ask-actions"><button type="button" className={`voice-button ${listening ? "is-listening" : ""}`} onClick={toggleVoiceInput} disabled={busy || !connected} aria-label={listening ? "Stop speaking" : "Speak your question"} title={listening ? "Stop listening" : "Speak your question"} aria-pressed={listening}><Mic size={15}/><span>{listening ? "Listening" : "Speak"}</span></button><button type="submit" disabled={busy || !connected || selectedDatabaseId === null || !question.trim()} className="ask-button">{busy ? "      Thinking..." : "Ask Chat to SQL"}<Send size={14}/></button></div></div></form></section><div className="suggestions-label">NEED A STARTING POINT?</div><div className="suggestions"><button onClick={() => setQuestion("Show me the total number of records in each table")}> <span className="suggest-icon purple"><Table2 size={15}/></span><span>Count records in each table</span><ArrowRight size={14}/></button><button onClick={() => setQuestion("Which categories have the highest average value?")}><span className="suggest-icon peach"><Activity size={15}/></span><span>Find top categories by value</span><ArrowRight size={14}/></button><button onClick={() => setQuestion("Show me a summary of the latest data")}> <span className="suggest-icon green"><Clock3 size={15}/></span><span>Summarize the latest data</span><ArrowRight size={14}/></button></div>
      
      <section ref={resultsRef} className="results-card"><div className="results-header"><div className="result-title"><span className="result-spark"><Sparkles size={15}/></span><b>{result ? "Query result" : "Your results"}</b>{result && <span className="success-pill"><Check size={12}/> COMPLETE</span>}</div>{result && <button className="export-button" onClick={() => { const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "query-results.json"; a.click(); URL.revokeObjectURL(a.href); }}><ArrowDownToLine size={14}/> Export</button>}</div><div className="result-tabs"><button className={tab === "results" ? "selected" : ""} onClick={() => setTab("results")}><Table2 size={14}/> Results {result && `(${rows.length})`}</button><button className={tab === "sql" ? "selected" : ""} onClick={() => setTab("sql")}><Braces size={14}/> Generated SQL</button></div>{result ? <>{tab === "results" ? <div className="result-content">{result.error ? <div className="result-empty error-result"><CircleHelp size={20}/><b>      We couldn't complete that query</b><span>{result.error}</span></div> : <><div className="answer-box"><div className="answer-avatar"><Sparkles size={14}/></div><div><b>      Here's what I found</b><p>{result.answer || "Your query completed successfully."}</p></div></div>{rows.length ? <div className="table-wrap"><table><thead><tr>{columns.map((col) => <th key={col}>{col}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{columns.map((col) => <td key={col}>{row[col] == null ? <span className="null-value">null</span> : typeof row[col] === "object" ? JSON.stringify(row[col]) : String(row[col])}</td>)}</tr>)}</tbody></table></div> : <div className="result-empty"><Table2 size={19}/><span>The query returned no rows.</span></div>}<div className="rows-foot">Showing {rows.length} row{rows.length === 1 ? "" : "s"}</div></>}</div> : <div className="sql-pane"><div className="sql-toolbar"><span><span className="live-dot"/> SQL PREVIEW</span><button onClick={() => void copySql()}><FileCode2 size={13}/> Copy SQL</button></div><pre>{result.sql_query || "-- Your generated SQL will appear here\n-- Ask a question to get started"}</pre></div>}</> : <div className="result-empty"><div className="empty-visual"><Table2 size={23}/><span><Braces size={17}/></span></div><b>Your insights will appear here</b><span>Ask a question above and your results will show up here.</span></div>}</section></div><aside className="tips-column"><section className="tips-card"><div className="tips-head"><span className="tips-spark"><Sparkles size={14}/></span><b>Tips for better answers</b></div><div className="tip-row"><span className="tip-number">01</span><p><b>Be specific</b><span>Include time ranges, columns, or limits in your question.</span></p></div><div className="tip-row"><span className="tip-number">02</span><p><b>Use plain language</b><span>Ask as if you were talking to a data analyst.</span></p></div><div className="tip-row"><span className="tip-number">03</span><p><b>Iterate naturally</b><span>Refine your question until you find the insight you need.</span></p></div></section><div className="privacy-note"><ShieldCheck size={15}/><span><b>Your data stays yours</b><small>Queries are read-only and your credentials are never exposed.</small></span></div>      <div className="shortcut-note"><Command size={14}/> Tip: press <kbd>Ctrl</kbd><kbd>Enter</kbd> to run a query</div></aside></div><footer className="page-footer"><span>Made for curious minds       <span className="footer-heart">✦</span></span><span><span className="footer-led"/> All systems operational</span></footer></div></div></section>
    {showConnection && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowConnection(false); }}><section className="connection-modal"><div className="modal-head"><div className="modal-icon"><Database size={19}/></div><button className="icon-button" onClick={() => setShowConnection(false)} aria-label="Close"><X size={18}/></button></div><span className="form-kicker">YOUR DATA SOURCE</span><h2>Connect a database</h2><p className="modal-description">Paste a SQLAlchemy connection URL. Use a read-only database user for safer queries.</p><div className="manager-databases"><div className="manager-list-title"><b>Saved databases</b><span>{loadingConnections ? "Refreshing…" : `${databases.length} available`}</span></div>{databases.length ? databases.map((database) => <button type="button" key={database.id} className={`manager-database ${selectedDatabaseId === database.id ? "selected" : ""}`} onClick={() => { setSelectedDatabaseId(database.id); setShowConnection(false); }}><span className="database-list-icon"><Database size={15}/></span><span className="database-list-name"><b>{database.name}</b><small>Connection ID {database.id}</small></span><span className="database-selection">{selectedDatabaseId === database.id ? "Selected" : "Use database"}</span></button>) : <div className="manager-empty">{loadingConnections ? "Loading saved databases…" : "No saved databases yet. Add one below."}</div>}</div><h3 className="add-database-title">Add a database</h3><form onSubmit={connectDatabase}><label>Connection name</label><input className="url-input" value={databaseName} onChange={(e) => setDatabaseName(e.target.value)} placeholder="e.g. Company analytics" required/><label>Database connection URL</label><input className="url-input" value={databaseUrl} onChange={(e) => setDatabaseUrl(e.target.value)} placeholder="postgresql://user:password@host:5432/database" required/><div className="url-hint"><ShieldCheck size={14}/> Your URL is stored securely and linked to your account.</div>{error && <div className="error-banner"><CircleHelp size={15}/>{error}</div>}<button className="primary-button modal-submit" disabled={busy}>{busy ? "    Saving..." : "Save connection"}<ArrowRight size={16}/></button></form><div className="supported-databases"><span>SQLITE</span><span>POSTGRESQL</span><span>MYSQL</span><span>AND MORE</span></div></section></div>}
  </main>;
}
