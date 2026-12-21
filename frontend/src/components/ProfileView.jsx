import { useState } from "react";
import { UserCheck, Save } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { AccountStatusBadge } from "./StatusBadge";

export default function ProfileView() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      await authService.updateProfile({ full_name: fullName.trim(), email: email.trim() });
      await refreshUser();
      setMsg({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setMsg({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sw-card" style={{ maxWidth: 680 }}>
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">
            <UserCheck size={18} color="#087F8C" /> My Profile
          </h3>
          <p className="sw-card-sub">View and update your SVCE account information</p>
        </div>
        <AccountStatusBadge status={user?.account_status} />
      </div>

      {msg.text && <div className={`sw-alert sw-alert-${msg.type}`}>{msg.text}</div>}

      <div className="sw-ai-kv" style={{ marginBottom: 20 }}>
        <div className="sw-ai-chip">
          <span>Role</span>
          <strong>{user?.role?.replace(/_/g, " ")}</strong>
        </div>
        <div className="sw-ai-chip">
          <span>{user?.role === "STUDENT" ? "USN" : "Employee ID"}</span>
          <strong>{user?.college_id}</strong>
        </div>
        <div className="sw-ai-chip">
          <span>Department</span>
          <strong>{user?.department}</strong>
        </div>
        <div className="sw-ai-chip">
          <span>Account Created</span>
          <strong>{user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}</strong>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="sw-field">
          <label className="sw-label">Full Name</label>
          <input className="sw-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
        <div className="sw-field">
          <label className="sw-label">College Email</label>
          <input className="sw-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <button type="submit" className="sw-btn sw-btn-primary" disabled={saving}>
          <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
