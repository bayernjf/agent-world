import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "./Tooltip";
import AccountDialog from "./AccountDialog";
import AdminPanel from "./AdminPanel";
import FeedbackModal from "./FeedbackModal";
import { logout } from "./AuthPages";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeSwitcher from "./ThemeSwitcher";
import GuidedToursMenu from "./GuidedToursMenu";
import { useSession, type SessionUser } from "../store/session";

export type Me = SessionUser;

export default function UserMenu() {
  const { t } = useTranslation();
  const me = useSession((s) => s.user);
  const openClaim = useSession((s) => s.openClaim);
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);

  const isDemo = me?.isDemo === true;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleLogout = async () => {
    await logout();
    window.location.assign("/login");
  };

  const initial = me?.email ? me.email[0]!.toUpperCase() : "·";

  return (
    <div className="user-menu" ref={rootRef}>
      <Tooltip
        content={
          me
            ? t("modals:userMenu.loggedInAs", { email: me.email })
            : t("modals:userMenu.account")
        }
      >
        <button
          ref={chipRef}
          className="chip user-menu__chip"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="user-menu__avatar">{initial}</span>
          {t("modals:userMenu.account")}
        </button>
      </Tooltip>
      {open && (
        <div className="user-menu__pop">
          <div className="user-menu__email" title={me?.email}>
            {me?.email ?? "…"}
          </div>
          {isDemo && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openClaim("manual");
              }}
            >
              {t("auth:demo.menu.claim")}
            </button>
          )}
          {!isDemo && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAccountOpen(true);
              }}
            >
              {t("modals:userMenu.profile")}
            </button>
          )}
          {(me?.role === "owner" || me?.role === "admin") && !isDemo && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAdminOpen(true);
              }}
            >
              {t("modals:userMenu.admin")}
            </button>
          )}
          {me && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setFeedbackOpen(true);
              }}
            >
              {t("feedback:entry.button")}
            </button>
          )}
          <GuidedToursMenu onReplay={() => setOpen(false)} />
          <LanguageSwitcher />
          <ThemeSwitcher />
          {isDemo ? (
            <button type="button" className="user-menu__logout" onClick={handleLogout}>
              {t("auth:demo.menu.exitDemo")}
            </button>
          ) : (
            <button type="button" className="user-menu__logout" onClick={handleLogout}>
              {t("modals:userMenu.logout")}
            </button>
          )}
        </div>
      )}
      <AccountDialog
        open={accountOpen}
        me={me}
        onClose={() => setAccountOpen(false)}
        returnFocusRef={chipRef}
      />
      <AdminPanel
        open={adminOpen}
        me={me}
        onClose={() => setAdminOpen(false)}
        returnFocusRef={chipRef}
      />
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}
