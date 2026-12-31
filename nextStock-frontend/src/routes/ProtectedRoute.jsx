import { Navigate, Outlet } from "react-router-dom";
import { getDefaultRouteForRole, getStoredUser } from "../utils/auth";

export default function ProtectedRoute({ allowedRoles }) {
  const token = localStorage.getItem("token");
  const user = getStoredUser();

  if (!token || !user || !user.role) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
