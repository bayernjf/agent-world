import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "./Dialog";

interface Props {
  open: boolean;
  title: string;
  description?: string;
  initialValue?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

/** Accessible replacement for window.prompt (edit-and-continue flows). */
export default function PromptDialog({
  open,
  title,
  description,
  initialValue = "",
  confirmLabel,
  onCancel,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) setValue(initialValue);
  }, [open, initialValue]);

  return (
    <Dialog open={open} onClose={onCancel} className="modal prompt-dialog" ariaLabel={title}>
      <div className="modal__header">
        <h2>{title}</h2>
      </div>
      <div className="modal__body">
        {description && <p className="muted">{description}</p>}
        <textarea
          rows={4}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label={title}
          data-autofocus
        />
      </div>
      <div className="modal__footer">
        <button className="btn" onClick={onCancel}>
          {t("common.cancel")}
        </button>
        <button className="btn btn--primary" onClick={() => onConfirm(value)}>
          {confirmLabel ?? t("common.confirm")}
        </button>
      </div>
    </Dialog>
  );
}
