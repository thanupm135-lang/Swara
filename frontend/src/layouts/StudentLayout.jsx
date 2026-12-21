import DashboardLayout from "./DashboardLayout";
import { Bell, FilePlus2, FileText, LayoutDashboard, MapPin, User } from "lucide-react";

const STUDENT_NAV = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/raise", label: "Raise Complaint", icon: FilePlus2 },
  { to: "/student/complaints", label: "My Complaints", icon: FileText },
  { to: "/student/track", label: "Track Status", icon: MapPin },
  { to: "/student/notifications", label: "Notifications", icon: Bell },
  { to: "/student/profile", label: "My Profile", icon: User },
];

export default function StudentLayout({ children }) {
  return (
    <DashboardLayout
      title="Student Portal"
      subtitle="Sri Venkateshwara College of Engineering"
      navItems={STUDENT_NAV}
      notificationsPath="/student/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
