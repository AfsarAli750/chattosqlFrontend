"use client";

import { Activity, ArrowRight, Clock3, Command, Database, Layers3, LogOut, MessageSquareText, Plus } from "lucide-react";
import type { QueryHistoryItem } from "@/types/query";

type WorkspaceSidebarProps = {
  email: string;
  connected: boolean;
  history: QueryHistoryItem[];
  onHome: () => void;
  onNewQuery: () => void;
  onOpenDatabases: () => void;
  onSelectHistory: (question: string) => void;
  onLogout: () => void;
};

export function WorkspaceSidebar({
  email,
  connected,
  history,
  onHome,
  onNewQuery,
  onOpenDatabases,
  onSelectHistory,
  onLogout,
}: WorkspaceSidebarProps) {
  return (
    <aside className="sidebar">
      <div className="side-brand">
        <button type="button" className="brand-home" onClick={onHome} aria-label="Chat to SQL home">
          <span className="brand-mark"><Layers3 size={19} /></span>
          <span>Chat to SQL</span>
        </button>
        <button type="button" className="collapse-button" aria-label="Toggle sidebar">
          <Command size={15} />
        </button>
      </div>
      <button type="button" className="new-query" onClick={onNewQuery}>
        <Plus size={16} /> New query <span>Ctrl K</span>
      </button>
      <div className="nav-label">WORKSPACE</div>
      <button type="button" className="nav-item active"><MessageSquareText size={17} /> Ask your data</button>
      <button type="button" className="nav-item" onClick={onOpenDatabases}>
        <Database size={17} /> Database <span className={`nav-status ${connected ? "good" : ""}`} />
      </button>
      <div className="history-heading"><span className="nav-label">RECENT</span><Clock3 size={14} /></div>
      <div className="history-list">
        {history.length ? history.map((item, index) => (
          <button
            type="button"
            className="history-item"
            key={`${item.time}-${index}`}
            onClick={() => onSelectHistory(item.question)}
          >
            <span className="history-bullet" />{item.question}
          </button>
        )) : <p className="empty-history">Your queries will show up here.</p>}
      </div>
      <div className="sidebar-bottom">
        <button type="button" className="plan-card" onClick={onOpenDatabases}>
          <span className="plan-icon"><Activity size={15} /></span>
          <span className="plan-copy">
            <b>Your workspace</b>
            <span>{connected ? "Database connected" : "Connect a database to begin"}</span>
          </span>
          <ArrowRight size={14} />
        </button>
        <div className="profile-row">
          <span className="profile-avatar">{email.charAt(0).toUpperCase() || "U"}</span>
          <span className="profile-info">
            <b>{email.split("@")[0] || "Your account"}</b>
            <small>Personal workspace</small>
          </span>
          <button type="button" className="logout-button" onClick={onLogout} aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
