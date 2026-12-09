import { Activity, CircleHelp } from "lucide-react";

type InlineErrorProps = {
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
};

export function InlineError({ message, onRetry, retrying = false }: InlineErrorProps) {
  return (
    <div className={`error-banner${onRetry ? " page-error" : ""}`} role="alert">
      <CircleHelp size={15} />
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} disabled={retrying}>
          <Activity size={14} /> {retrying ? "Retrying..." : "Retry"}
        </button>
      )}
    </div>
  );
}
