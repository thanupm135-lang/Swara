import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Clock, AlertTriangle } from "lucide-react";
import StatCard from "../../../components/StatCard";
import ComplaintChart from "../../../components/ComplaintChart";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { staffService } from "../../../services/portalServices";
import { extractErrorMessage } from "../../../services/api";
import StaffActionHandler from "../staffActions";

export default function StaffHome() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    staffService
      .dashboard()
      .then(setData)
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading department dashboard..." />;

  const stats = data?.stats || { total: 0, pending: 0, in_progress: 0, resolved: 0 };
  const recent = data?.recent_complaints || [];
  const handleAction = StaffActionHandler(load, setSelected);

  return (
    <div>
      {error && <div className="sw-alert sw-alert-error">{error}</div>}
      <div className="sw-stats-grid">
        <StatCard label="Assigned Complaints" value={stats.total} icon={ClipboardList} accent="#087F8C" bg="#E6FAF8" subtitle={data?.department} />
        <StatCard label="Pending" value={stats.pending} icon={Clock} accent="#0e7490" bg="#cffafe" />
        <StatCard label="In-Progress" value={stats.in_progress} icon={AlertTriangle} accent="#b45309" bg="#fef3c7" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} accent="#047857" bg="#d1fae5" />
      </div>

      {data && <div className="sw-grid-2">
        <ComplaintChart title="Assigned Complaint Status" subtitle="Current department ticket status" data={data.status_chart} type="doughnut" />
        <ComplaintChart title="Complaint Resolution Trend" subtitle="Tickets first resolved by month" data={data.resolution_trend} />
      </div>}

      <div className="sw-card">
        <div className="sw-card-header">
          <div>
            <h3 className="sw-card-title">Recent Department Complaints</h3>
            <p className="sw-card-sub">
              Showing complaints strictly assigned to <strong>{data?.department}</strong> (sensitive tickets are restricted to Admin)
            </p>
          </div>
        </div>

        {recent.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No complaints assigned yet" description="New student complaints routed to your department will appear here automatically." />
        ) : (
          <div className="sw-table-wrap">
            <table className="sw-table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Title</th>
                  <th>Language</th>
                  <th>Category</th>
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
                    <td>{c.complaint_category}</td>
                    <td><UrgencyBadge urgency={c.urgency} /></td>
                    <td><StatusBadge status={c.ticket_status} /></td>
                    <td>
                      <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => setSelected(c)}>
                        Process
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
