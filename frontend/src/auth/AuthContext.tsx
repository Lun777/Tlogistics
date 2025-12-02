import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { message } from "antd";

import { fetchMe, login as apiLogin } from "../api/auth";
import { setAuthToken } from "../api/client";
import { Role, User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const bootstrap = async () => {
      if (token) {
        setAuthToken(token);
        try {
          const me = await fetchMe();
          setUser(me);
        } catch (error) {
          console.error("Failed to fetch current user", error);
          setUser(null);
          setToken(null);
          localStorage.removeItem("token");
          setAuthToken(null);
        }
      }
      setLoading(false);
    };
    void bootstrap();
  }, [token]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const accessToken = await apiLogin(email, password);
      localStorage.setItem("token", accessToken);
      setToken(accessToken);
      const me = await fetchMe();
      setUser(me);
      return me;
    } catch (error) {
      console.error(error);
      message.error("Не удалось выполнить вход");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
    setAuthToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};

export const roleHome = (role: Role | null): string => {
  switch (role) {
    case "customer":
      return "/customer";
    case "manager":
      return "/manager";
    case "dispatcher":
      return "/dispatcher";
    case "driver":
      return "/driver";
    case "admin":
      return "/admin";
    case "accountant":
      return "/accountant";
    default:
      return "/auth";
  }
};
