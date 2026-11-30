import { ConfigProvider } from "antd";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TriagePage } from "../pages/triage";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

createRoot(root).render(
  <StrictMode>
    <ConfigProvider theme={{
      token: { colorPrimary: "#047857", colorTextPlaceholder: "#64748b", borderRadius: 10 },
      components: { Button: { primaryShadow: "none" } },
    }}>
      <TriagePage />
    </ConfigProvider>
  </StrictMode>,
);
