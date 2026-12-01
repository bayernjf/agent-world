import { useTranslation } from "react-i18next";
import Dialog from "./Dialog";

interface Props {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      className={`modal-confirm ${danger ? "modal-confirm--danger" : ""}`}
      style={{ width: 380, margin: 0 }}
      ariaLabel={title}
    >
      <p className="modal-confirm__title">{title}</p>
      {description ? <p className="modal-confirm__desc">{description}</p> : null}
      <div className="modal-confirm__actions">
        <button className="btn" onClick={onCancel}>
          {cancelLabel ?? t("common.cancel")}
        </button>
        <button
          className={`btn ${danger ? "btn--danger" : ""}`}
          onClick={onConfirm}
          data-autofocus
          autoFocus
        >
          {confirmLabel ?? t("common.confirm")}
        </button>
      </div>
    </Dialog>
  );
}
