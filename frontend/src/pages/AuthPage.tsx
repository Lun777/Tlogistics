import { Button, Card, Form, Input, Typography, Alert, Tabs, TabsProps } from "antd";
import { LockOutlined, MailOutlined, PhoneOutlined, UserOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

import { useAuth, roleHome } from "../auth/AuthContext";
import { registerCustomer } from "../api/auth";

const AuthPage = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signInForm] = Form.useForm();
  const [signUpForm] = Form.useForm();

  const onSignIn = async (values: any) => {
    setLoading(true);
    setError(null);
    try {
      const me = await login(values.email, values.password);
      navigate(roleHome(me?.role ?? user?.role ?? null));
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? "Неверные учетные данные");
    } finally {
      setLoading(false);
    }
  };

  const onSignUp = async (values: any) => {
    setLoading(true);
    setError(null);
    try {
      await registerCustomer({
        email: values.email,
        password: values.password,
        full_name: values.full_name,
        phone: values.phone,
      });
      const me = await login(values.email, values.password);
      navigate(roleHome(me?.role ?? null));
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? "Не удалось зарегистрироваться");
    } finally {
      setLoading(false);
    }
  };

  const tabItems: TabsProps["items"] = [
    {
      key: "signin",
      label: "Вход",
      children: (
        <Form form={signInForm} layout="vertical" onFinish={onSignIn}>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: "email" }]}>
            <Input prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>
          <Form.Item
            label="Пароль"
            name="password"
            rules={[{ required: true, message: "Введите пароль" }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="••••••••" />
          </Form.Item>
          <Button type="primary" block htmlType="submit" loading={loading}>
            Войти
          </Button>
        </Form>
      ),
    },
    {
      key: "signup",
      label: "Регистрация",
      children: (
        <Form form={signUpForm} layout="vertical" onFinish={onSignUp}>
          <Form.Item
            label="ФИО"
            name="full_name"
            rules={[{ required: true, message: "Укажите ФИО" }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Иван Иванов" />
          </Form.Item>
          <Form.Item
            label="Телефон"
            name="phone"
            rules={[{ required: true, message: "Укажите телефон" }]}
          >
            <Input prefix={<PhoneOutlined />} placeholder="+7 999 123-45-67" />
          </Form.Item>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: "email" }]}>
            <Input prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>
          <Form.Item
            label="Пароль"
            name="password"
            rules={[
              { required: true, message: "Введите пароль" },
              { min: 6, message: "Пароль должен быть не короче 6 символов" },
            ]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="••••••••" />
          </Form.Item>
          <Form.Item
            label="Подтвердите пароль"
            name="confirmPassword"
            dependencies={["password"]}
            rules={[
              { required: true, message: "Повторите пароль" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("Пароли не совпадают"));
                },
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="••••••••" />
          </Form.Item>
          <Button type="primary" block htmlType="submit" loading={loading}>
            Создать аккаунт
          </Button>
        </Form>
      ),
    },
  ];

  return (
    <div style={{ display: "flex", justifyContent: "center", marginTop: 80 }}>
      <Card
        title="Доступ в рабочий кабинет"
        style={{ maxWidth: 420, background: "rgba(255,255,255,0.04)", border: "1px solid #1f2640" }}
        headStyle={{ color: "#fff" }}
      >
        <Typography.Paragraph style={{ color: "#c9d1ff" }}>
          Выберите вход или регистрацию, чтобы продолжить.
        </Typography.Paragraph>
        {error && (
          <Alert
            message={error}
            type="error"
            style={{ marginBottom: 12 }}
            showIcon
          />
        )}
        <Tabs defaultActiveKey="signin" items={tabItems} />
      </Card>
    </div>
  );
};

export default AuthPage;
