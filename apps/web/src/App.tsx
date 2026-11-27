import { Navigate, Route, Routes } from "react-router-dom";

import { AskDbPage } from "./pages/AskDbPage";

export function App() {
  return (
    <Routes>
      <Route path="/app" element={<AskDbPage />} />
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}
