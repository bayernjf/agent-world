import type { ReactNode } from "react";

export type AsyncStateKind = "loading" | "empty" | "error";

interface Props {
  kind: AsyncStateKind;
  title: ReactNode;
  detail?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

/**
 * One presentation for loading, empty and failed async regions (AW-07).
 * Loading/empty are polite status messages; failures are assertive alerts so
 * screen readers announce them without the user having to hunt for the text.
 */
export default function AsyncState({
  kind,
  title,
  detail,
  actionLabel,
  onAction,
  compact = false,
}: Props) {
  return (
    <div
      className={`async-state async-state--${kind}${compact ? " async-state--compact" : ""}`}
      role={kind === "error" ? "alert" : "status"}
      aria-live={kind === "error" ? "assertive" : "polite"}
      aria-busy={kind === "loading" || undefined}
    >
      {kind === "loading" && <span className="async-state__spinner" aria-hidden="true" />}
      <div className="async-state__copy">
        <strong>{title}</strong>
        {detail && <p>{detail}</p>}
      </div>
      {actionLabel && onAction && (
        <button type="button" className="btn btn--sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
