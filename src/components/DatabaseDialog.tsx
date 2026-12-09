"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { ArrowRight, Database, ShieldCheck, X } from "lucide-react";
import type { SavedConnection } from "@/types/query";
import { InlineError } from "@/components/InlineError";

type DatabaseDialogProps = {
  open: boolean;
  databases: SavedConnection[];
  selectedDatabaseId: number | null;
  loading: boolean;
  busy: boolean;
  error: string;
  databaseName: string;
  databaseUrl: string;
  onClose: () => void;
  onSelect: (id: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDatabaseNameChange: (value: string) => void;
  onDatabaseUrlChange: (value: string) => void;
};

export function DatabaseDialog({
  open,
  databases,
  selectedDatabaseId,
  loading,
  busy,
  error,
  databaseName,
  databaseUrl,
  onClose,
  onSelect,
  onSubmit,
  onDatabaseNameChange,
  onDatabaseUrlChange,
}: DatabaseDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} className="connection-modal" role="dialog" aria-modal="true" aria-labelledby="database-dialog-title">
        <div className="modal-head">
          <div className="modal-icon"><Database size={19} /></div>
          <button ref={closeButtonRef} type="button" className="icon-button" onClick={onClose} aria-label="Close database dialog">
            <X size={18} />
          </button>
        </div>
        <span className="form-kicker">YOUR DATA SOURCE</span>
        <h2 id="database-dialog-title">Connect a database</h2>
        <p className="modal-description">Paste a SQLAlchemy connection URL. Use a read-only database user for safer queries.</p>

        <div className="manager-databases">
          <div className="manager-list-title">
            <b>Saved databases</b>
            <span>{loading ? "Refreshing..." : `${databases.length} available`}</span>
          </div>
          {databases.length ? databases.map((database) => (
            <button
              type="button"
              key={database.id}
              className={`manager-database ${selectedDatabaseId === database.id ? "selected" : ""}`}
              onClick={() => onSelect(database.id)}
            >
              <span className="database-list-icon"><Database size={15} /></span>
              <span className="database-list-name">
                <b>{database.name}</b>
                <small>Connection ID {database.id}</small>
              </span>
              <span className="database-selection">{selectedDatabaseId === database.id ? "Selected" : "Use database"}</span>
            </button>
          )) : (
            <div className="manager-empty">{loading ? "Loading saved databases..." : "No saved databases yet. Add one below."}</div>
          )}
        </div>

        <h3 className="add-database-title">Add a database</h3>
        <form onSubmit={onSubmit}>
          <label htmlFor="database-name">Connection name</label>
          <input
            id="database-name"
            className="url-input"
            value={databaseName}
            onChange={(event) => onDatabaseNameChange(event.target.value)}
            placeholder="e.g. Company analytics"
            autoComplete="off"
            required
            disabled={busy}
          />
          <label htmlFor="database-url">Database connection URL</label>
          <input
            id="database-url"
            className="url-input"
            type="password"
            value={databaseUrl}
            onChange={(event) => onDatabaseUrlChange(event.target.value)}
            placeholder="postgresql+psycopg://user:password@host:5432/database"
            autoComplete="off"
            required
            disabled={busy}
          />
          <div className="url-hint"><ShieldCheck size={14} /> Use a full SQLAlchemy URL, such as PostgreSQL or sqlite:///./database.db.</div>
          {error && <InlineError message={error} />}
          <button className="primary-button modal-submit" disabled={busy}>
            {busy ? "Saving..." : "Save connection"}<ArrowRight size={16} />
          </button>
        </form>
        <div className="supported-databases"><span>SQLITE</span><span>POSTGRESQL</span><span>MYSQL</span><span>AND MORE</span></div>
      </section>
    </div>
  );
}
