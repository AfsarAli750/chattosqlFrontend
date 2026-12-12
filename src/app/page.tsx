"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, Database } from "lucide-react";
import { AuthScreen } from "@/components/AuthScreen";
import { ActiveDatabaseCard } from "@/components/ActiveDatabaseCard";
import { DatabaseDialog } from "@/components/DatabaseDialog";
import { InlineError } from "@/components/InlineError";
import { QueryComposer } from "@/components/QueryComposer";
import { ResultsPanel } from "@/components/ResultsPanel";
import { TipsPanel } from "@/components/TipsPanel";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { parseConnections, parseQueryResult, request, toRows } from "@/lib/api";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import type { QueryHistoryItem, QueryResult, ResultTab, SavedConnection } from "@/types/query";

export default function Home() {
  const [email, setEmail] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [databaseUrl, setDatabaseUrl] = useState("");
  const [databaseName, setDatabaseName] = useState("");
  const [databases, setDatabases] = useState<SavedConnection[]>([]);
  const [selectedDatabaseId, setSelectedDatabaseId] = useState<number | null>(null);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<ResultTab>("results");
  const [showConnection, setShowConnection] = useState(false);
  const [connectCalloutDismissed, setConnectCalloutDismissed] = useState(false);
  const questionInputRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const selectedDatabase = databases.find((database) => database.id === selectedDatabaseId) ?? null;
  const connected = databases.length > 0;
  const rows = useMemo(() => toRows(result?.query_result), [result]);
  const columns = useMemo(() => [...new Set(rows.flatMap((row) => Object.keys(row)))], [rows]);

  const toggleTheme = useCallback(() => setDarkMode((mode) => !mode), []);
  const onSpeechTranscript = useCallback((transcript: string) => {
    setQuestion((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}${transcript}`);
  }, []);
  const onSpeechError = useCallback((message: string) => setError(message), []);
  const { listening, toggle: toggleVoiceInput, stop: stopVoiceInput } = useSpeechInput(onSpeechTranscript, onSpeechError);

  const loadConnections = useCallback(async (preserveSelection = true) => {
    setLoadingConnections(true);
    try {
      const connections = parseConnections(await request("/query/"));
      setDatabases(connections);
      setSelectedDatabaseId((current) => preserveSelection && connections.some((item) => item.id === current)
        ? current
        : connections[0]?.id ?? null);
      setError("");
      return connections;
    } finally {
      setLoadingConnections(false);
    }
  }, []);

  const handleAuthenticated = useCallback(async (authenticatedEmail: string) => {
    setEmail(authenticatedEmail);
    setSignedIn(true);
    try {
      window.localStorage.setItem("chat-to-sql:email", authenticatedEmail);
      await loadConnections(false);
    } catch {
      setDatabases([]);
      setSelectedDatabaseId(null);
      setError("Signed in, but saved databases could not be loaded. Check the API connection and try again.");
    }
  }, [loadConnections]);

  const refreshDatabases = useCallback(async () => {
    try {
      const connections = await loadConnections();
      window.localStorage.setItem(`chat-to-sql:database-connected:${email.toLowerCase()}`, String(connections.length > 0));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load saved databases");
    }
  }, [email, loadConnections]);

  const openConnectionDialog = useCallback(() => {
    setShowConnection(true);
    void refreshDatabases();
  }, [refreshDatabases]);

  const closeConnectionDialog = useCallback(() => setShowConnection(false), []);

  async function connectDatabase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedDatabaseName = databaseName.trim();
    const trimmedDatabaseUrl = databaseUrl.trim();
    if (!trimmedDatabaseName) {
      setError("Enter a name for this connection.");
      return;
    }
    if (!/^postgresql\+psycopg:\/\/\S+$/i.test(trimmedDatabaseUrl)) {
      setError("Your database URL is invalid. Enter a PostgreSQL URL like postgresql+psycopg://user:password@host:5432/database.");
      return;
    }

    setBusy(true);
    try {
      const response = await request("/query/database", {
        db_url: trimmedDatabaseUrl,
        database_name: trimmedDatabaseName,
      });
      if (!response || typeof response !== "object" || !("id" in response)) {
        throw new Error("The server did not return a valid connection ID.");
      }

      const connection = parseConnections([{
        id: response.id,
        name: trimmedDatabaseName,
      }])[0];
      if (!connection) throw new Error("The server did not return a valid connection ID.");

      setDatabases((current) => [connection, ...current.filter((item) => item.id !== connection.id)]);
      setSelectedDatabaseId(connection.id);
      window.localStorage.setItem(`chat-to-sql:database-connected:${email.toLowerCase()}`, "true");
      setDatabaseName("");
      setDatabaseUrl("");
      setShowConnection(false);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not save database connection";
      if (/internal server error|http\s*5\d{2}\b|request failed\s*\(5\d{2}\)/i.test(message)) {
        setError(
          "Could not verify this database connection. Your URL or credentials may be incorrect, " +
          "or the database server may be unavailable. Check the URL, username, password, hostname, port, " +
          "and database name, then try again.",
        );
      } else {
        setError(/invalid database url|could not connect|http 400|http 422/i.test(message)
          ? `Your database URL may be incorrect or unreachable. ${message}`
          : message);
      }
    } finally {
      setBusy(false);
    }
  }

  const runQuestion = useCallback(async () => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || busy) return;
    if (selectedDatabaseId === null) {
      setError("Select a saved database before asking a question.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const queryResult = parseQueryResult(await request("/query/ask", {
        question: trimmedQuestion,
        db_id: selectedDatabaseId,
      }));
      setResult(queryResult);
      setTab("results");
      setNotice("");
      setHistory((items) => [{
        question: queryResult.question,
        answer: queryResult.answer || queryResult.error || "Query completed",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }, ...items]);
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not run your question");
    } finally {
      setBusy(false);
    }
  }, [busy, question, selectedDatabaseId]);

  function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runQuestion();
  }

  async function logout() {
    try {
      await request("/auth/logout", {});
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not log out. Please try again.");
      return;
    }
    stopVoiceInput();
    window.localStorage.removeItem("chat-to-sql:email");
    setSignedIn(false);
    setDatabases([]);
    setSelectedDatabaseId(null);
    setResult(null);
    setHistory([]);
  }

  async function copySql() {
    if (!result?.sql_query) return;
    try {
      await navigator.clipboard.writeText(result.sql_query);
      setNotice("SQL copied to clipboard.");
    } catch {
      setError("Could not copy SQL. Check clipboard permissions and try again.");
    }
  }

  function startNewQuery() {
    setResult(null);
    setQuestion("");
    setError("");
    questionInputRef.current?.focus();
  }

  function selectDatabase(id: number) {
    setSelectedDatabaseId(id);
    setShowConnection(false);
  }

  useEffect(() => {
    setDarkMode(window.localStorage.getItem("chat-to-sql:theme") === "dark");
    const savedEmail = window.localStorage.getItem("chat-to-sql:email")
      ?? window.localStorage.getItem("queryly:email");
    if (savedEmail) window.localStorage.setItem("chat-to-sql:email", savedEmail);
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("queryly:"))
      .forEach((key) => window.localStorage.removeItem(key));
    if (savedEmail) setEmail(savedEmail);

    void loadConnections(false)
      .then(() => setSignedIn(true))
      .catch(() => setSignedIn(false))
      .finally(() => setCheckingSession(false));
    setThemeLoaded(true);
  }, [loadConnections]);

  useEffect(() => {
    if (!themeLoaded) return;
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    window.localStorage.setItem("chat-to-sql:theme", darkMode ? "dark" : "light");
  }, [darkMode, themeLoaded]);

  useEffect(() => {
    if (result) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
        setError("");
        questionInputRef.current?.focus();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && connected && question.trim() && !busy) {
        event.preventDefault();
        void runQuestion();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [busy, connected, question, runQuestion]);

  if (checkingSession) {
    return <main className="session-loading" role="status" aria-live="polite">Restoring your workspace...</main>;
  }

  if (!signedIn) {
    return <AuthScreen darkMode={darkMode} onToggleTheme={toggleTheme} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <main className="app-shell">
      <WorkspaceSidebar
        email={email}
        connected={connected}
        history={history}
        onHome={startNewQuery}
        onNewQuery={startNewQuery}
        onOpenDatabases={openConnectionDialog}
        onSelectHistory={setQuestion}
        onLogout={() => void logout()}
      />
      <section className="main-panel">
        <WorkspaceHeader
          connected={connected}
          savedConnections={databases.length}
          email={email}
          darkMode={darkMode}
          notice={notice}
          onToggleTheme={toggleTheme}
          onLogout={() => void logout()}
          onDismissNotice={() => setNotice("")}
        />
        <div className="workspace-scroll">
          <div className="work-area">
            <div className="page-heading">
              <div>
                <span className="eyebrow"><span className="eyebrow-dot" /> CHAT TO SQL</span>
                <h1>Ask your data<span className="heading-period">.</span></h1>
                <p>Turn questions into insights. No SQL required.</p>
              </div>
              <button type="button" className="connect-button" onClick={openConnectionDialog}>
                <Database size={16} />{connected ? `Manage database (${databases.length})` : "Connect database"}<ChevronDown size={14} />
              </button>
            </div>

            {error && !showConnection && <InlineError message={error} onRetry={() => void refreshDatabases()} retrying={loadingConnections} />}
            {!connected && !loadingConnections && !connectCalloutDismissed && (
              <div className="connect-callout">
                <div className="callout-icon"><Database size={19} /></div>
                <div className="callout-copy">
                  <b>First, connect your database</b>
                  <span>Add a database connection to start asking questions about your data.</span>
                </div>
                <button type="button" className="callout-button" onClick={openConnectionDialog}>Connect database <ArrowRight size={15} /></button>
                <button type="button" className="callout-close" aria-label="Dismiss" onClick={() => setConnectCalloutDismissed(true)}>×</button>
              </div>
            )}
            {loadingConnections && (
              <div className="database-list-card" role="status">
                <div className="database-list-heading"><Database size={16} /><b>Loading your databases...</b></div>
              </div>
            )}
            {selectedDatabase && (
              <ActiveDatabaseCard name={selectedDatabase.name} id={selectedDatabase.id} onChange={openConnectionDialog} />
            )}

            <div className="query-layout">
              <div className="query-column">
                <QueryComposer
                  question={question}
                  connected={connected}
                  canAsk={selectedDatabaseId !== null}
                  busy={busy}
                  listening={listening}
                  inputRef={questionInputRef}
                  onQuestionChange={setQuestion}
                  onAsk={handleAsk}
                  onToggleVoice={toggleVoiceInput}
                />
                <ResultsPanel
                  result={result}
                  rows={rows}
                  columns={columns}
                  tab={tab}
                  containerRef={resultsRef}
                  onTabChange={setTab}
                  onCopySql={() => void copySql()}
                />
              </div>
              <TipsPanel />
            </div>

            <footer className="page-footer">
              <span>Made for curious minds <span className="footer-heart">✦</span></span>
              <span><span className="footer-led" /> All systems operational</span>
            </footer>
          </div>
        </div>
      </section>

      <DatabaseDialog
        open={showConnection}
        databases={databases}
        selectedDatabaseId={selectedDatabaseId}
        loading={loadingConnections}
        busy={busy}
        error={error}
        databaseName={databaseName}
        databaseUrl={databaseUrl}
        onClose={closeConnectionDialog}
        onSelect={selectDatabase}
        onSubmit={connectDatabase}
        onDatabaseNameChange={setDatabaseName}
        onDatabaseUrlChange={setDatabaseUrl}
      />
    </main>
  );
}
