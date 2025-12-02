import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider, theme } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuthProvider } from "./auth/AuthContext";
import AppLayout from "./layouts/AppLayout";
import "./styles.css";

const logViteEnv = () => {
  const viteEnvEntries = Object.entries(import.meta.env).filter(([key]) => key.startsWith("VITE_"));

  if (viteEnvEntries.length === 0) {
    console.info("Vite env variables: none set");
    return;
  }

  console.info("Vite env variables:", Object.fromEntries(viteEnvEntries));
};

const queryClient = new QueryClient();

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);

logViteEnv();

root.render(
  <React.StrictMode>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#2f54eb",
          colorBgLayout: "#0f1221",
          fontFamily: "Manrope, 'Segoe UI', sans-serif",
        },
        algorithm: theme.defaultAlgorithm,
      }}
    >
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <AppLayout />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ConfigProvider>
  </React.StrictMode>,
);
