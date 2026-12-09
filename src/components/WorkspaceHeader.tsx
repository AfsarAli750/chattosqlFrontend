"use client";

import { CircleHelp, LogOut, Moon, Sun, X } from "lucide-react";

type WorkspaceHeaderProps = {
  connected: boolean;
  savedConnections: number;
  email: string;
  darkMode: boolean;
  notice: string;
  onToggleTheme: () => void;
  onLogout: () => void;
  onDismissNotice: () => void;
};

export function WorkspaceHeader({
  connected,
  savedConnections,
  email,
  darkMode,
  notice,
  onToggleTheme,
  onLogout,
  onDismissNotice,
}: WorkspaceHeaderProps) {
  return (
    <>
      <header className="topbar">
        <div className="breadcrumb">Workspace <span>/</span> <b>Ask your data</b></div>
        <div className="top-actions">
          <div className="connection-indicator">
            <span className={`status-dot ${connected ? "online" : ""}`} />
            {connected ? `${savedConnections} saved` : "No database"}
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={darkMode ? "Switch to day mode" : "Switch to night mode"}
            title={darkMode ? "Switch to day mode" : "Switch to night mode"}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            <span>{darkMode ? "Day" : "Night"}</span>
          </button>
          <span className="top-avatar">{email.charAt(0).toUpperCase() || "U"}</span>
          <button type="button" className="top-logout" onClick={onLogout} title="Log out">
            <LogOut size={15} /><span>Log out</span>
          </button>
        </div>
      </header>
      {notice && (
        <div className="notification-toast" role="status">
          <CircleHelp size={16} />
          <span>{notice}</span>
          <button type="button" onClick={onDismissNotice} aria-label="Dismiss notification"><X size={15} /></button>
        </div>
      )}
    </>
  );
}
