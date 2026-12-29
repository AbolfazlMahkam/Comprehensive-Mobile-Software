import { useEffect, type ReactNode } from "react";
import { useI18n } from "../lib/i18n";

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ open, title, onClose, children }: SheetProps) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div id="sheet-scrim" onClick={onClose} />
      <section
        id="sheet"
        className="sheet--tall"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sheet-drag">
          <span className="sheet-handle" aria-hidden="true" />
          <header className="sheet-head">
            <button
              type="button"
              className="icon-btn"
              aria-label={t("action.cancel")}
              onClick={onClose}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            <h2>{title}</h2>
            <span className="sheet-head-spacer" aria-hidden="true" />
          </header>
        </div>
        <div id="sheet-body">{children}</div>
      </section>
    </>
  );
}
