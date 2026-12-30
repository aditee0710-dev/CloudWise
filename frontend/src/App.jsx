import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { LandingPage } from "./pages/LandingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { WorkloadConfigPage } from "./pages/WorkloadConfigPage";
import { RecommendationPage } from "./pages/RecommendationPage";
import { CostComparisonPage } from "./pages/CostComparisonPage";
import { ElasticitySimulatorPage } from "./pages/ElasticitySimulatorPage";
import { SavedScenariosPage } from "./pages/SavedScenariosPage";
import { ScenarioDetailsPage } from "./pages/ScenarioDetailsPage";
import { ScenarioComparePage } from "./pages/ScenarioComparePage";
import { HowWeDecidePage } from "./pages/HowWeDecidePage";

function Shell({ children }) {
  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<Shell><DashboardPage /></Shell>} />
      <Route path="/configure" element={<Shell><WorkloadConfigPage /></Shell>} />
      <Route path="/recommendation" element={<Shell><RecommendationPage /></Shell>} />
      <Route path="/costs" element={<Shell><CostComparisonPage /></Shell>} />
      <Route path="/simulator" element={<Shell><ElasticitySimulatorPage /></Shell>} />
      <Route path="/scenarios" element={<Shell><SavedScenariosPage /></Shell>} />
      <Route path="/scenario/:id" element={<Shell><ScenarioDetailsPage /></Shell>} />
      <Route path="/compare" element={<Shell><ScenarioComparePage /></Shell>} />
      <Route path="/how-we-decide" element={<Shell><HowWeDecidePage /></Shell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
