import { useCallback, useEffect, useState } from "react";
import { UserCheck, UserX } from "lucide-react";
import { AccountStatusBadge } from "../../../components/StatusBadge";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";

export default function StaffApprovalsPage() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await adminService.listStaffRequests(filter);
      setRequests(res.requests || []);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, action) => {
    if (action === "approve") {
      await adminService.approveStaff(id);
      setMsg("Staff account approved and notified.");
    } else {
      await adminService.rejectStaff(id);
      setMsg("Staff registration rejected.");
    }
    load();
  };

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">Staff Approval Requests</h3>
          <p className="sw-card-sub">Verify official Employee ID and Department before granting dashboard access</p>
        </div>
        <select className="sw-select" style={{ width: 170 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="PENDING">Pending Requests</option>
          <option value="ACTIVE">Approved Staff</option>
          <option value="REJECTED">Rejected</option>
          <option value="ALL">All</option>
        </select>
      </div>

      {msg && <div className="sw-alert sw-alert-success">{msg}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <EmptyState icon={UserCheck} title={`No ${filter.toLowerCase()} staff requests`} />
      ) : (
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Employee ID</th>
                <th>Email</th>
                <th>Department</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((u) => (
                <tr key={u.user_id}>
                  <td><strong>{u.full_name}</strong></td>
                  <td><span className="sw-ticket-code">{u.emp_id}</span></td>
                  <td>{u.email}</td>
                  <td>{u.department}</td>
                  <td><AccountStatusBadge status={u.account_status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {u.account_status !== "ACTIVE" && (
                        <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => act(u.user_id, "approve")}>
                          <UserCheck size={14} /> Approve
                        </button>
                      )}
                      {u.account_status === "PENDING" && (
                        <button type="button" className="sw-btn sw-btn-danger sw-btn-sm" onClick={() => act(u.user_id, "reject")}>
                          <UserX size={14} /> Reject
                        </button>
                      )}
                    </div>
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
