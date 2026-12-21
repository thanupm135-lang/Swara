import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { staffService } from "../../../services/portalServices";
import StaffActionHandler from "../staffActions";
import { extractErrorMessage } from "../../../services/api";
import "./AssignedComplaints.css";

export default function StaffComplaintsTable({ historyOnly = false }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [urgency, setUrgency] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [actionId, setActionId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [resolutionId, setResolutionId] = useState(null);
  const [resolutionText, setResolutionText] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await staffService.listComplaints({
        history_only: historyOnly,
        status: historyOnly ? undefined : status,
        urgency,
        search: search || undefined,
      });
      setComplaints(res.complaints || []);
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [status, urgency, historyOnly, search]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) void load(); });
    return () => { active = false; };
  }, [load]);

  const handleAction = StaffActionHandler(load, setSelected);

  const markInProgress = async (complaint) => {
    setActionId(complaint.complaint_id);
    setFeedback(null);
    try {
      const res = await staffService.accept(complaint.complaint_id, { remarks: "Work has started on this complaint." });
      if (res.complaint) {
        setComplaints((current) => current.map((item) => item.complaint_id === complaint.complaint_id ? res.complaint : item));
      }
      setFeedback({ type: "success", text: `${complaint.ticket_number} marked In Progress.` });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setActionId(null);
    }
  };

  const resolveComplaint = async (complaint) => {
    const message = resolutionText.trim();
    if (message.length < 2) {
      setFeedback({ type: "error", text: "Enter a resolution message before resolving the complaint." });
      return;
    }
    setActionId(complaint.complaint_id);
    setFeedback(null);
    try {
      const res = await staffService.resolve(complaint.complaint_id, { remarks: message, resolution_details: message });
      if (res.complaint) {
        setComplaints((current) => current.map((item) => item.complaint_id === complaint.complaint_id ? res.complaint : item));
      }
      setResolutionId(null);
      setResolutionText("");
      setFeedback({ type: "success", text: `${complaint.ticket_number} resolved. The student has been notified.` });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setActionId(null);
    }
  };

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

      {feedback && <div role="status" className={`sw-alert sw-alert-${feedback.type}`}>{feedback.text}</div>}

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
        <div className="staff-complaint-list">
          {complaints.map((c) => (
            <article key={c.complaint_id} className="staff-complaint-item">
              <div className="staff-complaint-heading">
                <span className="sw-ticket-code">{c.ticket_number}</span>
                <StatusBadge status={c.ticket_status} />
              </div>
              <button type="button" className="staff-complaint-title" onClick={() => setSelected(c)}>{c.title}</button>
              <div className="staff-complaint-meta">
                <span>Student · {c.student?.full_name || "—"}</span>
                <span>Language · {c.original_language}</span>
                <span>Urgency · <UrgencyBadge urgency={c.urgency} /></span>
                <span>Sentiment · {c.sentiment}</span>
              </div>
              <div className="staff-complaint-actions">
                {!historyOnly && ["SUBMITTED", "RECEIVED", "ASSIGNED", "ESCALATED"].includes(c.ticket_status) && (
                  <button type="button" className="sw-btn sw-btn-teal" disabled={actionId === c.complaint_id}
                    onClick={() => markInProgress(c)}>
                    {actionId === c.complaint_id ? "Updating..." : "Mark In Progress"}
                  </button>
                )}
                {!historyOnly && c.ticket_status === "IN_PROGRESS" && (
                  <button type="button" className="sw-btn sw-btn-primary" onClick={() => {
                    setResolutionId(c.complaint_id);
                    setResolutionText("");
                    setFeedback(null);
                  }}>
                    Add Resolution &amp; Resolve
                  </button>
                )}
                <button type="button" className="sw-btn sw-btn-outline" onClick={() => setSelected(c)}>View Details</button>
              </div>
              {!historyOnly && c.ticket_status === "IN_PROGRESS" && resolutionId === c.complaint_id && (
                <div className="staff-resolution-form">
                  <label className="sw-label" htmlFor={`resolution-${c.complaint_id}`}>Resolution Message</label>
                  <textarea id={`resolution-${c.complaint_id}`} className="sw-textarea" rows={4} maxLength={2000}
                    autoFocus value={resolutionText} onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Describe how you fixed the issue for the student..." />
                  <div className="staff-complaint-actions">
                    <button type="button" className="sw-btn sw-btn-primary" disabled={actionId === c.complaint_id || resolutionText.trim().length < 2}
                      onClick={() => resolveComplaint(c)}>{actionId === c.complaint_id ? "Saving..." : "Save & Mark Resolved"}</button>
                    <button type="button" className="sw-btn sw-btn-outline" onClick={() => setResolutionId(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </article>
          ))}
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
