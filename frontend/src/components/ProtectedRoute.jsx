import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore.js";

export default function ProtectedRoute({ children, roles }) {
  const { user, accessToken, hydrated } = useAuthStore();
  const location = useLocation();

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!accessToken || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && roles.length && !roles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md text-center p-8 border rounded-lg bg-card">
          <h1 className="text-xl font-semibold mb-2">Access denied</h1>
          <p className="text-muted-foreground">
            Your role ({user.role}) cannot access this page.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
