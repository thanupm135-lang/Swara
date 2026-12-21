export function getDashboardPathForRole(role) {
  const normalized = (role || "").toUpperCase();
  if (normalized === "ADMIN") return "/admin/dashboard";
  if (normalized === "DEPARTMENT_STAFF" || normalized === "STAFF") return "/staff/dashboard";
  return "/student/dashboard";
}
