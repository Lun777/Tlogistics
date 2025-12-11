import { Layout, Menu, Space, Typography, Button } from "antd";
import { Content } from "antd/es/layout/layout";
import {
  UserOutlined,
  FormOutlined,
  CarOutlined,
  FileTextOutlined,
  AimOutlined,
  TeamOutlined,
  LogoutOutlined,
  FileDoneOutlined,
} from "@ant-design/icons";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import CustomerDashboard from "../pages/CustomerDashboard";
import ManagerRequests from "../pages/ManagerRequests";
import DispatcherMap from "../pages/DispatcherMap";
import DriverTasks from "../pages/DriverTasks";
import AuthPage from "../pages/AuthPage";
import AdminPage from "../pages/AdminPage";
import RequestDetails from "../pages/RequestDetails";
import AccountantReports from "../pages/AccountantReports";
import ProtectedRoute, { redirectToRoleHome } from "../auth/ProtectedRoute";
import { roleHome, useAuth } from "../auth/AuthContext";

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const roleTitles: Record<string, string> = {
    admin: "Администратор",
    customer: "Клиент",
    manager: "Менеджер",
    dispatcher: "Диспетчер",
    accountant: "Бухгалтер",
    driver: "Водитель",
  };

  const navItems = [
    ...(user
      ? [
          ...((user.role === "customer" || user.role === "admin"
            ? [{ key: "customer", icon: <FormOutlined />, label: <Link to="/customer">Клиент</Link> }]
            : [])),
          ...((user.role === "manager" || user.role === "admin"
            ? [{ key: "manager", icon: <FileTextOutlined />, label: <Link to="/manager">Менеджер</Link> }]
            : [])),
          ...((user.role === "dispatcher" || user.role === "manager" || user.role === "admin"
            ? [{ key: "dispatcher", icon: <AimOutlined />, label: <Link to="/dispatcher">Диспетчер</Link> }]
            : [])),
          ...((user.role === "accountant" || user.role === "admin"
            ? [{ key: "accountant", icon: <FileDoneOutlined />, label: <Link to="/accountant">Бухгалтер</Link> }]
            : [])),
          ...((user.role === "driver" || user.role === "admin"
            ? [{ key: "driver", icon: <CarOutlined />, label: <Link to="/driver">Водитель</Link> }]
            : [])),
          ...(user.role === "admin"
            ? [{ key: "admin", icon: <TeamOutlined />, label: <Link to="/admin">Администрирование</Link> }]
            : []),
        ]
      : [{ key: "auth", icon: <UserOutlined />, label: <Link to="/auth">Войти</Link> }]),
  ];

  const activeKey = navItems.find((item) => location.pathname.startsWith(`/${item.key}`))?.key ?? "";

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Layout.Sider width={240} theme="dark" style={{ background: "#12162a" }}>
        <div style={{ padding: "20px 16px" }}>
          <Typography.Title level={4} style={{ color: "#fff", margin: 0 }}>
            Логистический портал
          </Typography.Title>
          {user && (
            <Typography.Text style={{ color: "#c7d6ff" }}>
              {user.email} · {roleTitles[user.role] ?? user.role}
            </Typography.Text>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[activeKey]}
          items={navItems}
          style={{ background: "#12162a", borderRight: 0 }}
        />
        {user && (
          <div style={{ padding: "12px 16px" }}>
            <Button icon={<LogoutOutlined />} block onClick={handleLogout}>
              Выйти
            </Button>
          </div>
        )}
      </Layout.Sider>
      <Layout>
        <Content style={{ padding: "24px 32px" }}>
          <Space direction="vertical" style={{ width: "100%" }} size="large">
            <Routes>
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/customer"
                element={
                  <ProtectedRoute>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/manager"
                element={
                  <ProtectedRoute>
                    <ManagerRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dispatcher"
                element={
                  <ProtectedRoute>
                    <DispatcherMap />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/accountant"
                element={
                  <ProtectedRoute>
                    <AccountantReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/driver"
                element={
                  <ProtectedRoute>
                    <DriverTasks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={user ? <Navigate to={roleHome(user.role)} /> : <Navigate to="/auth" />} />
              <Route
                path="/requests/:id"
                element={
                  <ProtectedRoute>
                    <RequestDetails />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to={user ? roleHome(user.role) : "/auth"} />} />
            </Routes>
          </Space>
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
