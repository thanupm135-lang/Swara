import DashboardLayout from "./DashboardLayout";
import { Bell, ClipboardList, History, LayoutDashboard, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const STAFF_NAV = [
  { to: "/staff/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/staff/assigned", label: "Assigned Complaints", icon: ClipboardList },
  { to: "/staff/history", label: "Complaint History", icon: History },
  { to: "/staff/notifications", label: "Notifications", icon: Bell },
  { to: "/staff/profile", label: "My Profile", icon: User },
];

export default function StaffLayout({ children }) {
  const { user } = useAuth();
  return (
    <DashboardLayout
      title={`${user?.department || "Department"} Staff Portal`}
      subtitle="Unified department-scoped complaint resolution desk"
      navItems={STAFF_NAV}
      notificationsPath="/staff/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
