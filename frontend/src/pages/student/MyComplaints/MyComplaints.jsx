import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { studentService } from "../../../services/portalServices";

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await studentService.listComplaints({ search: search || undefined, status });
      setComplaints(res.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">My Complaints</h3>
          <p className="sw-card-sub">All complaints you have raised at SVCE</p>
        </div>
      </div>

      <div className="sw-filter-bar">
        <div className="sw-search-wrap">
          <Search size={16} />
          <input
            className="sw-input"
            placeholder="Search by ticket number, title, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
        </div>
        <select className="sw-select" style={{ width: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="RECEIVED">Received</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ESCALATED">Escalated</option>
        </select>
        <button type="button" className="sw-btn sw-btn-teal" onClick={load}>Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState title="No matching complaints" description="Try clearing filters or raise a new complaint." />
      ) : (
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Ticket #</th>
                <th>Title</th>
                <th>Category</th>
                <th>Department</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.complaint_id}>
                  <td><span className="sw-ticket-code">{c.ticket_number}</span></td>
                  <td><strong>{c.title}</strong></td>
                  <td>{c.complaint_category}</td>
                  <td>{c.assigned_department_name}</td>
                  <td>{new Date(c.created_at).toLocaleDateString()}</td>
                  <td><StatusBadge status={c.ticket_status} /></td>
                  <td>
                    <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => setSelected(c)}>
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && <ComplaintDetailModal complaint={selected} mode="student" onClose={() => setSelected(null)} />}
    </div>
  );
}
