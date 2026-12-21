import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { AccountStatusBadge } from "../../../components/StatusBadge";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";

export default function ManageUsersPage({ role }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const isStaff = role === "DEPARTMENT_STAFF";

  const load = useCallback(async () => {
    try {
      const res = await adminService.listUsers({ role, search: search || undefined });
      setUsers(res.users || []);
    } finally {
      setLoading(false);
    }
  }, [role, search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (u) => {
    const next = u.account_status === "BLOCKED" ? "ACTIVE" : "BLOCKED";
    await adminService.updateUserStatus(u.user_id, { account_status: next });
    setMsg(`${u.full_name} is now ${next}.`);
    load();
  };

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">{isStaff ? "Manage Department Staff" : "Manage Students"}</h3>
          <p className="sw-card-sub">Search accounts and block or reactivate authorized users</p>
        </div>
      </div>

      {msg && <div className="sw-alert sw-alert-success">{msg}</div>}

      <div className="sw-filter-bar">
        <div className="sw-search-wrap">
          <Search size={16} />
          <input
            className="sw-input"
            placeholder="Search by name, email, USN, or Employee ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
        </div>
        <button type="button" className="sw-btn sw-btn-teal" onClick={load}>Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>{isStaff ? "Employee ID" : "USN"}</th>
                <th>Email</th>
                <th>Department</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td><strong>{u.full_name}</strong></td>
                  <td><span className="sw-ticket-code">{u.college_id}</span></td>
                  <td>{u.email}</td>
                  <td>{u.department}</td>
                  <td><AccountStatusBadge status={u.account_status} /></td>
                  <td>
                    <button
                      type="button"
                      className={`sw-btn sw-btn-sm ${u.account_status === "BLOCKED" ? "sw-btn-teal" : "sw-btn-danger"}`}
                      onClick={() => toggleStatus(u)}
                    >
                      {u.account_status === "BLOCKED" ? "Activate" : "Block"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
