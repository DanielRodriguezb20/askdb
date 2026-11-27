import { Navigate, Route, Routes } from "react-router-dom";

import { AskDbPage } from "./pages/AskDbPage";
import { LandingPage } from "./pages/LandingPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/app" element={<AskDbPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
