import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { notificationService } from "../services/portalServices";
import { extractErrorMessage } from "../services/api";
import EmptyState from "./EmptyState";
import LoadingSpinner from "./LoadingSpinner";

export default function NotificationList({ onUnreadChange }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    return notificationService.list(false).then((res) => {
      setItems(res.notifications || []);
      setError("");
      if (onUnreadChange) onUnreadChange(res.unread_count || 0);
    }).catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [onUnreadChange]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    await notificationService.markRead(id);
    load();
  };

  const markAll = async () => {
    await notificationService.markAllRead();
    load();
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">
            <Bell size={18} color="#087F8C" /> Notifications
          </h3>
          <p className="sw-card-sub">Live updates on complaints, routing, and account status</p>
        </div>
        {items.some((n) => !n.is_read) && (
          <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={markAll}>
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {error && <div className="sw-alert sw-alert-error">{error}</div>}

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up!"
          description="Notifications will appear here when tickets are submitted, assigned, or updated."
        />
      ) : (
        items.map((n) => (
          <div key={n.notification_id} className={`sw-notif-item ${!n.is_read ? "unread" : ""}`}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span className="sw-badge sw-badge-assigned">{n.notification_type.replace(/_/g, " ")}</span>
                {n.ticket_number && <span className="sw-ticket-code">{n.ticket_number}</span>}
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "#0f2930" }}>{n.notification_message}</p>
              <span style={{ fontSize: "0.73rem", color: "#5a7276" }}>
                {new Date(n.created_at).toLocaleString()}
              </span>
            </div>
            {!n.is_read && (
              <button type="button" className="sw-btn sw-btn-outline sw-btn-sm" onClick={() => markRead(n.notification_id)}>
                Mark Read
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}
