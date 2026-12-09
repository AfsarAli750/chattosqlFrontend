"use client";

import type { FormEvent, RefObject } from "react";
import { Activity, ArrowRight, CircleHelp, Clock3, KeyRound, Mic, Send, Sparkles, Table2 } from "lucide-react";

type QueryComposerProps = {
  question: string;
  connected: boolean;
  canAsk: boolean;
  busy: boolean;
  listening: boolean;
  inputRef: RefObject<HTMLTextAreaElement>;
  onQuestionChange: (value: string) => void;
  onAsk: (event: FormEvent<HTMLFormElement>) => void;
  onToggleVoice: () => void;
};

const suggestions = [
  { label: "Count records in each table", question: "Show me the total number of records in each table", icon: Table2, tone: "purple" },
  { label: "Find top categories by value", question: "Which categories have the highest average value?", icon: Activity, tone: "peach" },
  { label: "Summarize the latest data", question: "Show me a summary of the latest data", icon: Clock3, tone: "green" },
];

export function QueryComposer({
  question,
  connected,
  canAsk,
  busy,
  listening,
  inputRef,
  onQuestionChange,
  onAsk,
  onToggleVoice,
}: QueryComposerProps) {
  return (
    <>
      <section className="ask-card">
        <div className="ask-card-head">
          <button type="button" className="ask-spark ask-focus" onClick={() => inputRef.current?.focus()} aria-label="Focus question input" title="Focus question input">
            <Sparkles size={15} />
          </button>
          <b>Ask a question</b>
          <span className="beta-pill">AI POWERED</span>
          <button type="button" className="help-button" title="Ask a plain-English question" aria-label="Help with asking a question">
            <CircleHelp size={16} />
          </button>
        </div>
        <form onSubmit={onAsk}>
          <label className="visually-hidden" htmlFor="query-question">Your question</label>
          <textarea
            id="query-question"
            ref={inputRef}
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            placeholder="e.g. What were our top 5 products by revenue last month?"
            maxLength={5000}
          />
          <div className="ask-card-bottom">
            <span><KeyRound size={13} /> {connected ? "Connected to your database" : "Connect a database to get started"}</span>
            <div className="ask-actions">
              <button
                type="button"
                className={`voice-button ${listening ? "is-listening" : ""}`}
                onClick={onToggleVoice}
                disabled={busy || !connected}
                aria-label={listening ? "Stop speaking" : "Speak your question"}
                title={listening ? "Stop listening" : "Speak your question"}
                aria-pressed={listening}
              >
                <Mic size={15} /><span>{listening ? "Listening" : "Speak"}</span>
              </button>
              <button type="submit" disabled={busy || !canAsk || !question.trim()} className="ask-button">
                {busy ? "Thinking..." : "Ask Chat to SQL"}<Send size={14} />
              </button>
            </div>
          </div>
        </form>
      </section>
      <div className="suggestions-label">NEED A STARTING POINT?</div>
      <div className="suggestions">
        {suggestions.map(({ label, question: suggestion, icon: Icon, tone }) => (
          <button type="button" key={label} onClick={() => onQuestionChange(suggestion)}>
            <span className={`suggest-icon ${tone}`}><Icon size={15} /></span>
            <span>{label}</span>
            <ArrowRight size={14} />
          </button>
        ))}
      </div>
    </>
  );
}
