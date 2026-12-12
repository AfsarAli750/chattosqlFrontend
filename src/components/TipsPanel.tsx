import { Clock3, Command, ShieldCheck, Sparkles } from "lucide-react";

export function TipsPanel() {
  return (
    <aside className="tips-column">
      <section className="tips-card">
        <div className="tips-head"><span className="tips-spark"><Sparkles size={14} /></span><b>Tips for better answers</b></div>
        <div className="tip-row"><span className="tip-number">01</span><p><b>Be specific</b><span>Include time ranges, columns, or limits in your question.</span></p></div>
        <div className="tip-row"><span className="tip-number">02</span><p><b>Use plain language</b><span>Ask as if you were talking to a data analyst.</span></p></div>
        <div className="tip-row"><span className="tip-number">03</span><p><b>Iterate naturally</b><span>Refine your question until you find the insight you need.</span></p></div>
      </section>
      <div className="privacy-note">
        <ShieldCheck size={15} />
        <span><b>Read-only mode</b><small>Only SELECT queries are allowed. INSERT, UPDATE, DELETE, and other write operations are blocked.</small></span>
      </div>
      <div className="shortcut-note"><Command size={14} /> Tip: press <kbd>Ctrl</kbd><kbd>Enter</kbd> to run a query</div>
    </aside>
  );
}
