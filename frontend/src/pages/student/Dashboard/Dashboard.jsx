import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, FilePlus2, FileText, AlertTriangle } from "lucide-react";
import StatCard from "../../../components/StatCard";
import ComplaintChart from "../../../components/ComplaintChart";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { studentService } from "../../../services/portalServices";
import { extractErrorMessage } from "../../../services/api";

export default function StudentHome() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    studentService
      .dashboard()
      .then(setData)
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const stats = data?.stats || { total: 0, pending: 0, in_progress: 0, resolved: 0 };
  const recent = data?.recent_complaints || [];

  return (
    <div>
      {error && <div className="sw-alert sw-alert-error">{error}</div>}
      <div className="sw-stats-grid">
        <StatCard label="Total Complaints" value={stats.total} icon={FileText} accent="#087F8C" bg="#E6FAF8" />
        <StatCard label="Pending Complaints" value={stats.pending} icon={Clock} accent="#0e7490" bg="#cffafe" />
        <StatCard label="In-Progress" value={stats.in_progress} icon={AlertTriangle} accent="#b45309" bg="#fef3c7" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} accent="#047857" bg="#d1fae5" />
      </div>

      {data && <div className="sw-grid-2">
        <ComplaintChart title="My Complaint Status" subtitle="Current status of your tickets" data={data.status_chart} type="doughnut" />
        <ComplaintChart title="My Complaint History" subtitle="Submissions by month" data={data.submission_trend} />
      </div>}

      <div className="sw-card">
        <div className="sw-card-header">
          <div>
            <h3 className="sw-card-title">Recent Complaints</h3>
            <p className="sw-card-sub">Track your latest submissions across SVCE departments</p>
          </div>
          <button type="button" className="sw-btn sw-btn-primary sw-btn-sm" onClick={() => navigate("/student/raise")}>
            <FilePlus2 size={15} /> Raise New Complaint
          </button>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            icon={FilePlus2}
            title="No complaints submitted yet"
            description="Speak or write in Kannada, Hindi, Tamil, Telugu, or English to raise your first complaint."
            action={
              <button type="button" className="sw-btn sw-btn-primary" onClick={() => navigate("/student/raise")}>
                Raise Your First Complaint
              </button>
            }
          />
        ) : (
          <div className="sw-table-wrap">
            <table className="sw-table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Title</th>
                  <th>Language</th>
                  <th>Assigned Dept</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c.complaint_id}>
                    <td><span className="sw-ticket-code">{c.ticket_number}</span></td>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.original_language}</td>
                    <td>{c.assigned_department_name}</td>
                    <td><UrgencyBadge urgency={c.urgency} /></td>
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
      </div>

      {selected && <ComplaintDetailModal complaint={selected} mode="student" onClose={() => setSelected(null)} />}
    </div>
  );
}
