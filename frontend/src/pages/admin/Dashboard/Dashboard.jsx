import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, FileText, GitBranch, ShieldCheck, UserCheck } from "lucide-react";
import StatCard from "../../../components/StatCard";
import ComplaintChart from "../../../components/ComplaintChart";
import { extractErrorMessage } from "../../../services/api";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import { DepartmentDrilldownChart, OverviewDoughnutChart } from "../../../components/DepartmentChart";
import ComplaintDetailModal from "../../../components/ComplaintDetailModal";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";

export default function AdminHome() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    return Promise.all([
        adminService.dashboard(),
        adminService.listDepartments(),
      ]).then(([dash, deptRes]) => {
      setData(dash);
      setDepts(deptRes.departments || []);
      setError("");
    }).catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading Admin dashboard..." />;
  if (error && !data) return <div role="alert" className="sw-alert sw-alert-error">{error} <button className="sw-btn sw-btn-outline" onClick={load}>Retry</button></div>;

  const s = data?.stats || {};

  const handleQuickApprove = async (userId) => {
    await adminService.approveStaff(userId);
    setMsg("Staff account approved!");
    load();
  };

  const handleReassign = async (complaintId, payload) => {
    const res = await adminService.reassignComplaint(complaintId, payload);
    setSelected(res.complaint);
    load();
  };

  return (
    <div>
      {msg && <div className="sw-alert sw-alert-success">{msg}</div>}

      <div className="sw-stats-grid">
        <StatCard label="Total Complaints" value={s.total || 0} icon={FileText} accent="#087F8C" bg="#E6FAF8" />
        <StatCard label="Resolved" value={s.resolved || 0} icon={CheckCircle2} accent="#047857" bg="#d1fae5" />
        <StatCard label="Pending" value={s.pending || 0} icon={Clock} accent="#0e7490" bg="#cffafe" />
        <StatCard label="In-Progress" value={s.in_progress || 0} icon={AlertTriangle} accent="#b45309" bg="#fef3c7" />
        <StatCard label="Escalated" value={s.escalated || 0} icon={ShieldCheck} accent="#be123c" bg="#ffe4e6" />
      </div>

      {/* Charts */}
      <div className="sw-grid-2">
        <OverviewDoughnutChart data={data?.overview_chart || []} />
        <DepartmentDrilldownChart
          primary={data?.department_chart?.primary || []}
          academicBreakdown={data?.department_chart?.academic_breakdown || []}
        />
      </div>
      {data && <div className="sw-grid-2">
        <ComplaintChart title="Complaint Status Overview" subtitle="Current status across SVCE" data={data.status_chart} type="bar" />
        <ComplaintChart title="Monthly Complaint Trend" subtitle="Complaints submitted by month" data={data.submission_trend} />
      </div>}

      {/* Quick Actions */}
      <div className="sw-card" style={{ marginBottom: 22 }}>
        <div className="sw-card-header" style={{ marginBottom: 10 }}>
          <h3 className="sw-card-title">Quick Actions</h3>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="sw-btn sw-btn-primary sw-btn-sm" onClick={() => navigate("/admin/staff-approvals")}>
            Pending Staff Approvals ({s.pending_staff_approvals || 0})
          </button>
          <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => navigate("/admin/routing")}>
            Review Uncertain Routing ({s.awaiting_review || 0})
          </button>
          <button type="button" className="sw-btn sw-btn-outline sw-btn-sm" onClick={() => navigate("/admin/departments")}>
            Manage Departments
          </button>
          <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => navigate("/admin/reports")}>
            View Analytics Reports
          </button>
        </div>
      </div>

      <div className="sw-grid-2">
        {/* Pending Staff Approvals */}
        <div className="sw-card">
          <div className="sw-card-header">
            <h3 className="sw-card-title">Pending Staff Approvals</h3>
            <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => navigate("/admin/staff-approvals")}>
              View All
            </button>
          </div>
          {(data?.pending_staff || []).length === 0 ? (
            <EmptyState icon={UserCheck} title="No pending approvals" description="All staff requests have been reviewed." />
          ) : (
            data.pending_staff.map((u) => (
              <div key={u.user_id} className="sw-notif-item">
                <div>
                  <strong>{u.full_name}</strong>
                  <div style={{ fontSize: "0.78rem", color: "#5a7276" }}>
                    {u.emp_id} • {u.department} • {u.email}
                  </div>
                </div>
                <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={() => handleQuickApprove(u.user_id)}>
                  Approve
                </button>
              </div>
            ))
          )}
        </div>

        {/* Complaints Awaiting Admin Review */}
        <div className="sw-card">
          <div className="sw-card-header">
            <h3 className="sw-card-title">Awaiting Admin Routing Review</h3>
            <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => navigate("/admin/routing")}>
              Open Queue
            </button>
          </div>
          {(data?.review_queue || []).length === 0 ? (
            <EmptyState icon={GitBranch} title="Queue is clear" description="All complaints are confidently routed to departments." />
          ) : (
            data.review_queue.map((c) => (
              <div key={c.complaint_id} className="sw-notif-item">
                <div>
                  <span className="sw-ticket-code">{c.ticket_number}</span>
                  <div style={{ fontWeight: 700, fontSize: "0.86rem", marginTop: 4 }}>{c.title}</div>
                  <div style={{ fontSize: "0.76rem", color: "#5a7276" }}>
                    AI Suggested: {c.suggested_department_name} ({Math.round((c.ai_confidence || 0) * 100)}%)
                  </div>
                </div>
                <button type="button" className="sw-btn sw-btn-primary sw-btn-sm" onClick={() => setSelected(c)}>
                  Review
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="sw-card">
        <div className="sw-card-header">
          <h3 className="sw-card-title">Recent Complaints</h3>
          <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => navigate("/admin/complaints")}>
            View All
          </button>
        </div>
        {(data?.recent_complaints || []).length === 0 ? (
          <EmptyState title="No complaints yet" description="Complaints submitted by students will appear here." />
        ) : (
          <div className="sw-table-wrap">
            <table className="sw-table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Title</th>
                  <th>Student</th>
                  <th>Assigned Dept</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_complaints.map((c) => (
                  <tr key={c.complaint_id}>
                    <td><span className="sw-ticket-code">{c.ticket_number}</span></td>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.student?.full_name}</td>
                    <td>{c.assigned_department_name}</td>
                    <td><UrgencyBadge urgency={c.urgency} /></td>
                    <td><StatusBadge status={c.ticket_status} /></td>
                    <td>
                      <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => setSelected(c)}>
                        View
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
          mode="admin"
          departments={depts}
          onClose={() => setSelected(null)}
          onAdminReassign={handleReassign}
        />
      )}
    </div>
  );
}
