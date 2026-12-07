import { NavLink } from "react-router-dom";

export default function Sidebar() {
    
    const linkStyle = ({ isActive }: { isActive: boolean }) => `block rounded-lg px-3 py-3 text-sm ${ isActive ? "bg-[#14161f] text-white" : "text-gray-400 hover:bg-[#14161f] hover:text-white" }`;

  return (
    <aside className="flex flex-col w-60 min-h-screen shrink-0 bg-[#090a0d] border-r border-[#1c1e27] p-5">

      <nav className="flex-1 space-y-2">
        <NavLink to="/dashboard" className={linkStyle}>
          🏠 Feed
        </NavLink>

        <NavLink to="/explore" className={linkStyle}>
          🌍 Explore
        </NavLink>

        <NavLink to="/connections" className={linkStyle}>
          👥 Connections
        </NavLink>

        <NavLink to="/messages" className={linkStyle}>
          💬 Messages
        </NavLink>

        <NavLink to="/notifications" className={linkStyle}>
          🔔 Notifications
        </NavLink>

        <NavLink to="/settings" className={linkStyle}>
          ⚙️ Settings
        </NavLink>
      </nav>

    </aside>
  );
}