import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEventHandler,
  type ReactNode,
  type RefObject,
} from "react";

/**
 * Shared modal primitive.
 *
 * Every product dialog needs the same contract: dialog semantics, an accessible
 * name, focus moved inside, Tab contained, Escape/backdrop dismissal, background
 * scroll locked, and focus returned to the opener. Keeping this in one place
 * avoids the drift that produced the audit's AW-01 finding.
 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const dialogStack: string[] = [];
let bodyOverflowBeforeLock: string | null = null;

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true",
  );
}

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Surface class, e.g. "modal modal--wide" or "modal-confirm". */
  className?: string;
  /** Backdrop class; override for bespoke shells such as "gallery-detail". */
  backdropClassName?: string;
  /** Optional explicit name when the dialog has no visible heading. */
  ariaLabel?: string;
  style?: CSSProperties;
  /** Element that should receive focus first; defaults to the first field/button. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Exposes the dialog surface, for owners that manage focus or measure it. */
  panelRef?: RefObject<HTMLElement | null>;
  /** Owner-level key handling, e.g. a panel that owns single-key shortcuts. */
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  /** Test id for the backdrop element. */
  testId?: string;
  /** Stable trigger to focus when the dialog closes (if the opener unmounts). */
  returnFocusRef?: RefObject<HTMLElement | null>;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
}

export default function Dialog({
  open,
  onClose,
  children,
  className = "modal",
  backdropClassName = "modal-backdrop",
  ariaLabel,
  style,
  initialFocusRef,
  returnFocusRef,
  panelRef,
  onKeyDown,
  testId,
  closeOnBackdrop = true,
  closeOnEscape = true,
}: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dialogId = useId();

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialogStack.push(dialogId);
    const isTop = () => dialogStack[dialogStack.length - 1] === dialogId;
    const opener =
      returnFocusRef?.current ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    if (dialogStack.length === 1) {
      bodyOverflowBeforeLock = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const heading = dialog.querySelector<HTMLElement>(
      "h2, .modal-confirm__title, [data-dialog-title]",
    );
    if (heading) {
      if (!heading.id) heading.id = `dialog-title-${dialogId.replace(/:/g, "")}`;
      dialog.setAttribute("aria-labelledby", heading.id);
      dialog.removeAttribute("aria-label");
    } else if (ariaLabel) {
      dialog.setAttribute("aria-label", ariaLabel);
    } else {
      dialog.setAttribute("aria-label", "Dialog");
    }

    const focusInitial = () => {
      if (!isTop() || !dialog.isConnected) return;
      const target =
        initialFocusRef?.current ??
        dialog.querySelector<HTMLElement>("[data-autofocus]") ??
        focusableElements(dialog)[0] ??
        dialog;
      target.focus();
    };
    const raf = requestAnimationFrame(focusInitial);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTop()) return;
      if (event.key === "Escape" && closeOnEscape) {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableElements(dialog);
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKeyDown, true);
      const stackIndex = dialogStack.lastIndexOf(dialogId);
      if (stackIndex >= 0) dialogStack.splice(stackIndex, 1);
      if (dialogStack.length === 0) {
        document.body.style.overflow = bodyOverflowBeforeLock ?? "";
        bodyOverflowBeforeLock = null;
      }
      if (opener && opener !== document.body && opener.isConnected) {
        opener.focus();
      }
    };
  }, [open, ariaLabel, closeOnEscape, dialogId, initialFocusRef, returnFocusRef]);

  if (!open) return null;

  return (
    <div
      className={backdropClassName}
      data-testid={testId}
      onClick={
        closeOnBackdrop
          ? (event) => {
              if (event.target === event.currentTarget) onClose();
            }
          : undefined
      }
    >
      <div
        ref={(node) => {
          dialogRef.current = node;
          if (panelRef) panelRef.current = node;
        }}
        className={className}
        style={style}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
