import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, Mic, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { notificationService } from "../services/portalServices";

export default function DashboardLayout({
  title,
  subtitle,
  navItems,
  notificationsPath,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await notificationService.list(true);
        if (active) setUnreadCount(res.unread_count || 0);
      } catch {
        // Ignore transient errors
      }
    }
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const roleLabel =
    user?.role === "ADMIN"
      ? "Administrator"
      : user?.role === "DEPARTMENT_STAFF"
      ? `${user?.department || "Dept"} Staff`
      : "Student";

  const initial = (user?.full_name || "U").charAt(0).toUpperCase();

  return (
    <div className="sw-shell">
      {sidebarOpen && (
        <div className="sw-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sw-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sw-brand">
          <div className="sw-brand-mark">
            <Mic size={20} />
          </div>
          <div className="sw-brand-text">
            <h2>Swara</h2>
            <span>SVCE Complaint Desk</span>
          </div>
          <button
            type="button"
            className="sw-mobile-menu-btn"
            style={{ marginLeft: "auto", background: "rgba(255,255,255,0.16)", color: "#fff", border: "none" }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sw-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sw-nav-item ${isActive ? "active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge > 0 && <span className="sw-nav-badge">{item.badge}</span>}
                {item.to === notificationsPath && unreadCount > 0 && (
                  <span className="sw-nav-badge">{unreadCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sw-sidebar-footer">
          <button type="button" className="sw-nav-item sw-logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="sw-main">
        <header className="sw-topbar">
          <div className="sw-topbar-left">
            <button
              type="button"
              className="sw-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="sw-page-title">{title}</h1>
              {subtitle && <p className="sw-page-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="sw-topbar-right">
            <span className="sw-role-chip">{roleLabel}</span>
            <button
              type="button"
              className="sw-icon-btn"
              onClick={() => navigate(notificationsPath)}
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="sw-dot-badge">{unreadCount}</span>}
            </button>
            <div className="sw-user-chip">
              <div className="sw-avatar">{initial}</div>
              <div className="sw-user-meta">
                <strong>{user?.full_name}</strong>
                <span>{user?.college_id}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="sw-content">{children}</main>
      </div>
    </div>
  );
}
