import { NavLink } from "react-router-dom";
import { useI18n } from "../i18n";

export default function Sidebar() {
    const { t } = useI18n();
    const linkStyle = ({ isActive }: { isActive: boolean }) => `block rounded-lg px-3 py-3 text-sm ${ isActive ? "bg-bg-elevated text-text-primary" : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary" }`;

  return (
    <aside className="flex flex-col w-60 min-h-screen shrink-0 bg-bg-elevated border-r border-border-subtle p-5">

      <nav className="flex-1 space-y-2">
        <NavLink to="/dashboard" className={linkStyle}>
          🏠 {t("Feed")}
        </NavLink>

        <NavLink to="/explore" className={linkStyle}>
          🌍 {t("Explore")}
        </NavLink>

        <NavLink to="/connections" className={linkStyle}>
          👥 {t("Connections")}
        </NavLink>

        <NavLink to="/messages" className={linkStyle}>
          💬 {t("Messages")}
        </NavLink>

        <NavLink to="/notifications" className={linkStyle}>
          🔔 {t("Notifications")}
        </NavLink>

        <NavLink to="/settings" className={linkStyle}>
          ⚙️ {t("Settings")}
        </NavLink>
      </nav>

    </aside>
  );
}