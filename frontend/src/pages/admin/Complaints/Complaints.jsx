import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";

export default function AdminComplaintsPage({ reviewOnly = false }) {
  const [complaints, setComplaints] = useState([]);
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [urgency, setUrgency] = useState("ALL");
  const [deptId, setDeptId] = useState("");
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const [res, deptRes] = await Promise.all([
        adminService.listComplaints({
          search: search || undefined,
          status,
          urgency,
          department_id: deptId || undefined,
          review_required: reviewOnly ? true : undefined,
        }),
        adminService.listDepartments(),
      ]);
      setComplaints(res.complaints || []);
      setDepts(deptRes.departments || []);
    } finally {
      setLoading(false);
    }
  }, [search, status, urgency, deptId, reviewOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReassign = async (complaintId, payload) => {
    const res = await adminService.reassignComplaint(complaintId, payload);
    setSelected(res.complaint);
    load();
  };

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">
            {reviewOnly ? "Complaint Routing & Review Queue" : "All SVCE Complaints"}
          </h3>
          <p className="sw-card-sub">
            {reviewOnly
              ? "Low-confidence, sensitive, or staff-rejected complaints awaiting Admin routing verification"
              : "Search, filter, inspect audio/translation, and reassign complaints across departments"}
          </p>
        </div>
      </div>

      <div className="sw-filter-bar">
        <div className="sw-search-wrap">
          <Search size={16} />
          <input
            className="sw-input"
            placeholder="Search ticket, title, text, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
        </div>
        <select className="sw-select" style={{ width: 170 }} value={deptId} onChange={(e) => setDeptId(e.target.value)}>
          <option value="">All Departments</option>
          {depts.map((d) => (
            <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
          ))}
        </select>
        <select className="sw-select" style={{ width: 155 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="RECEIVED">Received</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ESCALATED">Escalated</option>
        </select>
        <select className="sw-select" style={{ width: 140 }} value={urgency} onChange={(e) => setUrgency(e.target.value)}>
          <option value="ALL">All Urgency</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <button type="button" className="sw-btn sw-btn-teal" onClick={load}>Apply</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState title="No complaints found" description="Try modifying your filters or check back later." />
      ) : (
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Ticket #</th>
                <th>Title</th>
                <th>Language</th>
                <th>AI Suggested</th>
                <th>Assigned Dept</th>
                <th>Confidence</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.complaint_id}>
                  <td><span className="sw-ticket-code">{c.ticket_number}</span></td>
                  <td><strong>{c.title}</strong></td>
                  <td>{c.original_language}</td>
                  <td>{c.suggested_department_name}</td>
                  <td>{c.assigned_department_name}</td>
                  <td>{Math.round((c.ai_confidence || 0) * 100)}%</td>
                  <td><UrgencyBadge urgency={c.urgency} /></td>
                  <td><StatusBadge status={c.ticket_status} /></td>
                  <td>
                    <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => setSelected(c)}>
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <ComplaintDetailModal
          complaint={selected}
          mode="admin"
          departments={depts}
          onClose={() => setSelected(null)}
          onAdminReassign={handleReassign}
        />
      )}
    </div>
  );
}
