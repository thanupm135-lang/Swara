import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LandingPage from "./pages/Landing/LandingPage";
import LoginPage from "./pages/Authentication/Login/LoginPage";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import ProtectedRoute from "./routes/ProtectedRoute";
import { getDashboardPathForRole } from "./routes/roleRoutes";
import LoadingSpinner from "./components/LoadingSpinner";
import "./styles/dashboard.css";

const StudentPortal = lazy(() => import("./pages/student/StudentPortal"));
const StaffPortal = lazy(() => import("./pages/staff/StaffPortal"));
const AdminPortal = lazy(() => import("./pages/admin/AdminPortal"));

function LandingRoute() {
  const navigate = useNavigate();
  return (
    <LandingPage
      onGetStarted={() => navigate("/login")}
    />
  );
}

function LoginRoute() {
  const navigate = useNavigate();
  const { persistLogin } = useAuth();

  return (
    <LoginPage
      onNavigateHome={() => navigate("/")}
      onLoginSuccess={(user, accessToken, rememberMe) => {
        if (accessToken) {
          persistLogin(accessToken, user, rememberMe);
        }
        navigate(getDashboardPathForRole(user?.role), { replace: true });
      }}
    />
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingSpinner label="Loading portal..." />}>
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/login" element={<LoginRoute />} />

          <Route
            path="/student/*"
            element={
              <ProtectedRoute allowedRoles={["STUDENT"]}>
                <StudentPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/*"
            element={
              <ProtectedRoute allowedRoles={["DEPARTMENT_STAFF"]}>
                <StaffPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminPortal />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
