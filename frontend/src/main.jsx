import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { WorkloadProvider } from "./hooks/useWorkload";
import { ToastProvider } from "./components/common/ToastContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <WorkloadProvider>
          <App />
        </WorkloadProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
