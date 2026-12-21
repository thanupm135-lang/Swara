import { Navigate, Route, Routes } from "react-router-dom";
import StudentLayout from "../../layouts/StudentLayout";
import NotificationList from "../../components/NotificationList";
import ProfileView from "../../components/ProfileView";
import StudentHome from "./Dashboard/Dashboard";
import RaiseComplaintPage from "./RaiseComplaint/RaiseComplaint";
import MyComplaintsPage from "./MyComplaints/MyComplaints";
import TrackStatusPage from "./TrackStatus/TrackStatus";

export default function StudentPortal() {
  return (
    <StudentLayout>
      <Routes>
        <Route path="dashboard" element={<StudentHome />} />
        <Route path="raise" element={<RaiseComplaintPage />} />
        <Route path="complaints" element={<MyComplaintsPage />} />
        <Route path="track" element={<TrackStatusPage />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="profile" element={<ProfileView />} />
        <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
      </Routes>
    </StudentLayout>
  );
}
