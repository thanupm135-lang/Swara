import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { staffService } from "../../../services/portalServices";
import StaffActionHandler from "../staffActions";

export default function StaffComplaintsTable({ historyOnly = false }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [urgency, setUrgency] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await staffService.listComplaints({
        history_only: historyOnly,
        status: historyOnly ? undefined : status,
        urgency,
        search: search || undefined,
      });
      setComplaints(res.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [status, urgency, historyOnly, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = StaffActionHandler(load, setSelected);

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">{historyOnly ? "Complaint History" : "Assigned Complaints"}</h3>
          <p className="sw-card-sub">
            {historyOnly ? "Resolved and rejected complaints handled by your department" : "Accept, update progress, add remarks, or resolve assigned tickets"}
          </p>
        </div>
      </div>

      <div className="sw-filter-bar">
        <div className="sw-search-wrap">
          <Search size={16} />
          <input
            className="sw-input"
            placeholder="Search ticket number, title, or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
        </div>
        {!historyOnly && (
          <select className="sw-select" style={{ width: 170 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ESCALATED">Escalated</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        )}
        <select className="sw-select" style={{ width: 150 }} value={urgency} onChange={(e) => setUrgency(e.target.value)}>
          <option value="ALL">All Urgency</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <button type="button" className="sw-btn sw-btn-teal" onClick={load}>Filter</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState title="No complaints found" description="Try adjusting your search or filter criteria." />
      ) : (
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Ticket #</th>
                <th>Title</th>
                <th>Student</th>
                <th>Language</th>
                <th>Urgency</th>
                <th>Sentiment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.complaint_id}>
                  <td><span className="sw-ticket-code">{c.ticket_number}</span></td>
                  <td><strong>{c.title}</strong></td>
                  <td>{c.student?.full_name}</td>
                  <td>{c.original_language}</td>
                  <td><UrgencyBadge urgency={c.urgency} /></td>
                  <td>{c.sentiment}</td>
                  <td><StatusBadge status={c.ticket_status} /></td>
                  <td>
                    <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => setSelected(c)}>
                      Open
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
          mode="staff"
          onClose={() => setSelected(null)}
          onStaffAction={handleAction}
        />
      )}
    </div>
  );
}
