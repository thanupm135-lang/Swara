import { Navigate, Route, Routes } from "react-router-dom";
import StaffLayout from "../../layouts/StaffLayout";
import NotificationList from "../../components/NotificationList";
import ProfileView from "../../components/ProfileView";
import StaffHome from "./Dashboard/Dashboard";
import StaffComplaintsTable from "./AssignedComplaints/AssignedComplaints";

export default function StaffPortal() {
  return (
    <StaffLayout>
      <Routes>
        <Route path="dashboard" element={<StaffHome />} />
        <Route path="assigned" element={<StaffComplaintsTable historyOnly={false} />} />
        <Route path="history" element={<StaffComplaintsTable historyOnly={true} />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="profile" element={<ProfileView />} />
        <Route path="*" element={<Navigate to="/staff/dashboard" replace />} />
      </Routes>
    </StaffLayout>
  );
}
