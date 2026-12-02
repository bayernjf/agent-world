import { useState, type ReactNode } from "react";
import ConfirmDialog from "./ConfirmDialog";

export interface ConfirmActionOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

/**
 * Promise-free confirmation helper for imperative flows (delete, restore,
 * remove). It replaces window.confirm with the app's accessible dialog while
 * keeping call sites readable.
 */
export function useConfirmAction(): {
  ask: (options: ConfirmActionOptions, action: () => void) => void;
  dialog: ReactNode;
} {
  const [pending, setPending] = useState<{
    options: ConfirmActionOptions;
    action: () => void;
  } | null>(null);

  return {
    ask: (options, action) => setPending({ options, action }),
    dialog: (
      <ConfirmDialog
        open={pending !== null}
        title={pending?.options.title ?? ""}
        description={pending?.options.description}
        confirmLabel={pending?.options.confirmLabel}
        cancelLabel={pending?.options.cancelLabel}
        danger={pending?.options.danger}
        onConfirm={() => {
          const action = pending?.action;
          setPending(null);
          action?.();
        }}
        onCancel={() => setPending(null)}
      />
    ),
  };
}
