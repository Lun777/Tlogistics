import { Navigate } from "react-router-dom";
import { Spin } from "antd";

import { roleHome, useAuth } from "./AuthContext";

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return children;
};

export const redirectToRoleHome = () => {
  const { user } = useAuth();
  return <Navigate to={roleHome(user?.role ?? null)} replace />;
};

export default ProtectedRoute;
