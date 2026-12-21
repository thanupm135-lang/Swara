import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import NotificationList from "../../components/NotificationList";
import AdminHome from "./Dashboard/Dashboard";
import AdminComplaintsPage from "./Complaints/Complaints";
import StaffApprovalsPage from "./StaffApprovals/StaffApprovals";
import ManageUsersPage from "./ManageUsers/ManageUsers";
import DepartmentsPage from "./Departments/Departments";
import ReportsPage from "./Reports/Reports";
import AdminSettingsPage from "./Settings/Settings";

export default function AdminPortal() {
  return (
    <AdminLayout>
      <Routes>
        <Route path="dashboard" element={<AdminHome />} />
        <Route path="complaints" element={<AdminComplaintsPage reviewOnly={false} />} />
        <Route path="staff-approvals" element={<StaffApprovalsPage />} />
        <Route path="staff" element={<ManageUsersPage role="DEPARTMENT_STAFF" />} />
        <Route path="students" element={<ManageUsersPage role="STUDENT" />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="routing" element={<AdminComplaintsPage reviewOnly={true} />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
}
