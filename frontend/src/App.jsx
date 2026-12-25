import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/layout/Layout.jsx";
import QuizWizard from "./components/Quiz/QuizWizard.jsx";
import ErrorBoundary from "./components/shared/ErrorBoundary.jsx";
import Apply from "./pages/Apply.jsx";
import Ask from "./pages/Ask.jsx";
import Documents from "./pages/Documents.jsx";
import Home from "./pages/Home.jsx";
import Income from "./pages/Income.jsx";
import Matches from "./pages/Matches.jsx";
import NotFound from "./pages/NotFound.jsx";
import Tracker from "./pages/Tracker.jsx";

export default function App() {
  return (
    <Layout>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quiz" element={<QuizWizard />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/results" element={<Navigate to="/matches" replace />} />
          <Route path="/income" element={<Income />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/tracker" element={<Tracker />} />
          {/* Civis has no accounts. Old sign in links go to the tracker, which is what they led to. */}
          <Route path="/signin" element={<Navigate to="/tracker" replace />} />
          <Route path="/signup" element={<Navigate to="/tracker" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ErrorBoundary>
    </Layout>
  );
}
