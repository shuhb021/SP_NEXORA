import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { UploadPage } from "./pages/UploadPage";
import { DocumentReviewPage } from "./pages/DocumentReviewPage";
import { ActionPlanPage } from "./pages/ActionPlanPage";
import { DocumentListPage } from "./pages/DocumentListPage";
import { ScopePage } from "./pages/ScopePage";

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/documents" element={<DocumentListPage />} />
          <Route path="/documents/:id" element={<DocumentReviewPage />} />
          <Route path="/documents/:id/plan" element={<ActionPlanPage />} />
          <Route path="/scope" element={<ScopePage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
