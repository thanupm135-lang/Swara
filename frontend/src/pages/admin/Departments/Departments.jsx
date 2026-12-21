import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AccountStatusBadge } from "../../../components/StatusBadge";
import EmptyState from "../../../components/EmptyState";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";
import { extractErrorMessage } from "../../../services/api";

export default function DepartmentsPage() {
  const [depts, setDepts] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ department_name: "", department_code: "", is_academic: false, description: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [selectedDeptStaff, setSelectedDeptStaff] = useState(null);

  const load = async () => {
    try {
      const [deptRes, staffRes] = await Promise.all([
        adminService.listDepartments(),
        adminService.listUsers({ role: "DEPARTMENT_STAFF", account_status: "ACTIVE" }),
      ]);
      setDepts(deptRes.departments || []);
      setStaffUsers(staffRes.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      await adminService.createDepartment(form);
      setForm({ department_name: "", department_code: "", is_academic: false, description: "" });
      setMsg({ type: "success", text: "Department added successfully." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: extractErrorMessage(err) });
    }
  };

  const assignHod = async (deptId, hodId) => {
    await adminService.updateDepartment(deptId, { hod_id: Number(hodId) || 0 });
    setMsg({ type: "success", text: "HOD updated successfully." });
    load();
  };

  const viewStaff = async (dept) => {
    const res = await adminService.getDepartmentStaff(dept.department_id);
    setSelectedDeptStaff({ dept, staff: res.staff || [] });
  };

  return (
    <div>
      {msg.text && <div className={`sw-alert sw-alert-${msg.type}`}>{msg.text}</div>}

      <div className="sw-card" style={{ marginBottom: 20 }}>
        <h3 className="sw-card-title" style={{ marginBottom: 14 }}>
          <Plus size={18} color="#087F8C" /> Add New Department
        </h3>
        <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, alignItems: "end" }}>
          <div>
            <label className="sw-label">Department Name</label>
            <input className="sw-input" value={form.department_name} onChange={(e) => setForm({ ...form, department_name: e.target.value })} placeholder="e.g., Sports" required />
          </div>
          <div>
            <label className="sw-label">Code</label>
            <input className="sw-input" value={form.department_code} onChange={(e) => setForm({ ...form, department_code: e.target.value })} placeholder="e.g., SPT" required />
          </div>
          <div>
            <label className="sw-label">Description</label>
            <input className="sw-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.86rem", fontWeight: 600, paddingBottom: 10 }}>
            <input type="checkbox" checked={form.is_academic} onChange={(e) => setForm({ ...form, is_academic: e.target.checked })} />
            Academic Dept
          </label>
          <button type="submit" className="sw-btn sw-btn-primary">Add Department</button>
        </form>
      </div>

      <div className="sw-card">
        <h3 className="sw-card-title" style={{ marginBottom: 14 }}>SVCE Departments</h3>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="sw-table-wrap">
            <table className="sw-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Code</th>
                  <th>Type</th>
                  <th>Staff</th>
                  <th>Complaints</th>
                  <th>Assign HOD</th>
                  <th>View</th>
                </tr>
              </thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d.department_id}>
                    <td><strong>{d.department_name}</strong></td>
                    <td><span className="sw-ticket-code">{d.department_code}</span></td>
                    <td>{d.is_academic ? "Academic" : "Administrative"}</td>
                    <td>{d.staff_count}</td>
                    <td>{d.complaint_count}</td>
                    <td>
                      <select
                        className="sw-select"
                        style={{ minWidth: 160, padding: "6px 10px" }}
                        value={d.hod_id || 0}
                        onChange={(e) => assignHod(d.department_id, e.target.value)}
                      >
                        <option value={0}>Unassigned</option>
                        {staffUsers.map((s) => (
                          <option key={s.user_id} value={s.user_id}>
                            {s.full_name} ({s.emp_id})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={() => viewStaff(d)}>
                        Staff List
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedDeptStaff && (
        <div className="sw-modal-overlay" onClick={(e) => e.target === e.currentTarget && setSelectedDeptStaff(null)}>
          <div className="sw-modal" style={{ maxWidth: 520 }}>
            <div className="sw-modal-header">
              <h3 style={{ margin: 0 }}>{selectedDeptStaff.dept.department_name} Staff</h3>
              <button type="button" className="sw-modal-close" onClick={() => setSelectedDeptStaff(null)}>✕</button>
            </div>
            {selectedDeptStaff.staff.length === 0 ? (
              <EmptyState title="No staff registered in this department" />
            ) : (
              selectedDeptStaff.staff.map((s) => (
                <div key={s.user_id} className="sw-notif-item">
                  <div>
                    <strong>{s.full_name}</strong>
                    <div style={{ fontSize: "0.78rem", color: "#5a7276" }}>{s.emp_id} • {s.email}</div>
                  </div>
                  <AccountStatusBadge status={s.account_status} />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
