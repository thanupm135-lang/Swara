import DashboardLayout from "./DashboardLayout";
import { BarChart3, Bell, Building2, FileText, GitBranch, GraduationCap, LayoutDashboard, Settings, UserCheck, Users } from "lucide-react";

const ADMIN_NAV = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/complaints", label: "Complaints", icon: FileText },
  { to: "/admin/staff-approvals", label: "Staff Approval Requests", icon: UserCheck },
  { to: "/admin/staff", label: "Manage Staff", icon: Users },
  { to: "/admin/students", label: "Manage Students", icon: GraduationCap },
  { to: "/admin/departments", label: "Departments", icon: Building2 },
  { to: "/admin/routing", label: "Complaint Routing", icon: GitBranch },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }) {
  return (
    <DashboardLayout
      title="Admin Control Center"
      subtitle="SVCE Smart Multilingual Complaint Management System"
      navItems={ADMIN_NAV}
      notificationsPath="/admin/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
