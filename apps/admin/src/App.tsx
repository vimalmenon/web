import { useEffect } from 'react';
import { Navigate, Route, Routes, useMatch } from 'react-router-dom';

import SignInPage from './components/SignInPage';
import AccessDeniedPage from './components/AccessDeniedPage';
import { useAuth } from './context/AuthContext';
import { HeliosDataProvider } from './context/HeliosDataContext';
import { useHeliosData } from './context/HeliosDataContext';
import { DashboardPage } from './pages/DashboardPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { LeadsPage } from './pages/LeadsPage';
import { MessageDetailPage } from './pages/MessageDetailPage';
import { MessagesPage } from './pages/MessagesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import ServicesOverviewPage from './pages/ServicesOverviewPage';
import AskPage from './pages/AskPage';
import ProductOwnerPage from './pages/ProductOwnerPage';
import ScriptWriterPage from './pages/ScriptWriterPage';
import BlogWriterPage from './pages/BlogWriterPage';
import AnomaliesPage from './pages/AnomaliesPage';
import ReleaseNotesPage from './pages/ReleaseNotesPage';
import LogExplorerPage from './pages/LogExplorerPage';
import MetricsDashboardPage from './pages/MetricsDashboardPage';
import AlertsPage from './pages/AlertsPage';
import ScreenshotsPage from './pages/ScreenshotsPage';

import AppShell from './components/AppShell';

/**
 * Routing is declarative now, and that fixes two real pages.
 *
 * The previous version hand-matched paths with `useMatch` and rendered
 * `<LeadDetailPage />` directly. `useParams()` only reads the match created by a
 * `<Route>`, so both detail pages received an empty id and always fell through to
 * their "not found" state — /leads/:id and /messages/:id were unreachable, which
 * was true long before any of this styling work.
 *
 * Rendering the detail pages through a `Route` gives them their params. The
 * `useMatch` call stays, because the lead detail has to be prefetched into the
 * shared context before the page mounts.
 */
export default function App() {
  const { status, isAdmin } = useAuth();

  if (status !== 'authenticated') return <SignInPage />;
  if (!isAdmin) return <AccessDeniedPage />;

  return (
    <HeliosDataProvider>
      <AuthenticatedApp />
    </HeliosDataProvider>
  );
}

function AuthenticatedApp() {
  const { fetchLeadDetail } = useHeliosData();
  const leadDetailMatch = useMatch('/leads/:leadId');

  useEffect(() => {
    const leadId = leadDetailMatch?.params.leadId;
    if (leadId) {
      fetchLeadDetail(leadId);
    }
  }, [fetchLeadDetail, leadDetailMatch]);

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/messages/:messageId" element={<MessageDetailPage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/leads/:leadId" element={<LeadDetailPage />} />
        <Route path="/services" element={<Navigate to="/architecture" replace />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/architecture" element={<ServicesOverviewPage />} />
        <Route path="/ask" element={<AskPage />} />
        <Route path="/product-owner" element={<ProductOwnerPage />} />
        <Route path="/youtube-script" element={<ScriptWriterPage />} />
        <Route path="/blog-writer" element={<BlogWriterPage />} />
        <Route path="/anomalies" element={<AnomaliesPage />} />
        <Route path="/release-notes" element={<ReleaseNotesPage />} />
        <Route path="/logs" element={<LogExplorerPage />} />
        <Route path="/metrics" element={<MetricsDashboardPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/screenshots" element={<ScreenshotsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
