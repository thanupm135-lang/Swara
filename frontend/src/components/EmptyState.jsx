import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title = "No records yet", description = "", action = null }) {
  return (
    <div className="sw-empty">
      <div className="sw-empty-icon">
        <Icon size={26} />
      </div>
      <h3 style={{ margin: "0 0 6px", color: "#0f2930", fontSize: "1rem" }}>{title}</h3>
      {description && <p style={{ margin: "0 0 14px", fontSize: "0.86rem" }}>{description}</p>}
      {action}
    </div>
  );
}
