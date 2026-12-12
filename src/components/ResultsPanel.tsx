"use client";

import { ArrowDownToLine, Braces, Check, CircleHelp, FileCode2, Sparkles, Table2 } from "lucide-react";
import type { QueryResult, QueryRow, ResultTab } from "@/types/query";
import type { RefObject } from "react";

type ResultsPanelProps = {
  result: QueryResult | null;
  rows: QueryRow[];
  columns: string[];
  tab: ResultTab;
  containerRef: RefObject<HTMLElement>;
  onTabChange: (tab: ResultTab) => void;
  onCopySql: () => void;
};

export function ResultsPanel({ result, rows, columns, tab, containerRef, onTabChange, onCopySql }: ResultsPanelProps) {
  function exportRows() {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "query-results.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section ref={containerRef} className="results-card">
      <div className="results-header">
        <div className="result-title">
          <span className="result-spark"><Sparkles size={15} /></span>
          <b>{result ? result.error ? "Query needs adjustment" : "Query result" : "Your results"}</b>
          {result && !result.error && <span className="success-pill"><Check size={12} /> COMPLETE</span>}
        </div>
        {result && !result.error && <button type="button" className="export-button" onClick={exportRows}><ArrowDownToLine size={14} /> Export</button>}
      </div>
      <div className="result-tabs" aria-label="Query output">
        <button type="button" aria-pressed={tab === "results"} className={tab === "results" ? "selected" : ""} onClick={() => onTabChange("results")}>
          <Table2 size={14} /> Results {result && `(${rows.length})`}
        </button>
        <button type="button" aria-pressed={tab === "sql"} className={tab === "sql" ? "selected" : ""} onClick={() => onTabChange("sql")} disabled={!result?.sql_query}>
          <Braces size={14} /> Generated SQL
        </button>
      </div>
      {result ? (
        tab === "results" ? (
          <div className="result-content">
            {result.error ? (
              <div className="result-empty error-result">
                <CircleHelp size={20} />
                <b>{result.error === "Question cannot be answered using the schema"
                  ? "This question isn't covered by your database"
                  : "We couldn't complete that query"}</b>
                <span>{result.error === "Question cannot be answered using the schema"
                  ? "I couldn't match it to the available tables and columns. Try naming a table, field, or metric in your database."
                  : result.error}</span>
              </div>
            ) : (
              <>
                <div className="answer-box">
                  <div className="answer-avatar"><Sparkles size={14} /></div>
                  <div><b>Here's what I found</b><p>{result.answer || "Your query completed successfully."}</p></div>
                </div>
                {rows.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
                      <tbody>
                        {rows.map((row, index) => (
                          <tr key={index}>
                            {columns.map((column) => (
                              <td key={column}>
                                {row[column] == null
                                  ? <span className="null-value">null</span>
                                  : typeof row[column] === "object"
                                    ? JSON.stringify(row[column])
                                    : String(row[column])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="result-empty"><Table2 size={19} /><span>The query returned no rows.</span></div>
                )}
                <div className="rows-foot">Showing {rows.length} row{rows.length === 1 ? "" : "s"}</div>
              </>
            )}
          </div>
        ) : (
          <div className="sql-pane">
            <div className="sql-toolbar">
              <span><span className="live-dot" /> SQL PREVIEW</span>
              <button type="button" onClick={onCopySql}><FileCode2 size={13} /> Copy SQL</button>
            </div>
            <pre>{result.sql_query || "-- Generated SQL will appear here"}</pre>
          </div>
        )
      ) : (
        <div className="result-empty">
          <div className="empty-visual"><Table2 size={23} /><span><Braces size={17} /></span></div>
          <b>Your insights will appear here</b>
          <span>Ask a question above and your results will show up here.</span>
        </div>
      )}
    </section>
  );
}
