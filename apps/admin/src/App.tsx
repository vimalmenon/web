import { useEffect } from 'react';
import { Navigate, Route, Routes, useMatch } from 'react-router-dom';

import SignInPage from './components/SignInPage';
import AccessDeniedPage from './components/AccessDeniedPage';
import { useAuth } from './context/AuthContext';
import { HeliosDataProvider } from './context/HeliosDataContext';
import { ProductOwnerDataProvider } from './context/ProductOwnerDataContext';
import { useHeliosData } from './context/HeliosDataContext';
import { trackEvent } from './lib/telemetry';
import { DashboardPage } from './pages/DashboardPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { LeadsPage } from './pages/LeadsPage';
import { MessageDetailPage } from './pages/MessageDetailPage';
import { MessagesPage } from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import ServicesOverviewPage from './pages/ServicesOverviewPage';
import AskPage from './pages/AskPage';
import Agents from './pages/Agents';
import FeaturesPage from './pages/FeaturesPage';
import CreateStoryPage from './pages/CreateStoryPage';
import PoOverviewPage from './pages/PoOverviewPage';
import RoadmapPage from './pages/RoadmapPage';
import TraceabilityPage from './pages/TraceabilityPage';
import BacklogPage from './pages/BacklogPage';
import ReadinessPage from './pages/ReadinessPage';
import CoverageGapsPage from './pages/CoverageGapsPage';
import ProductOwnerFocusPage from './pages/ProductOwnerFocusPage';
import ScriptWriterPage from './pages/ScriptWriterPage';
import BlogWriterPage from './pages/BlogWriterPage';
import AnomaliesPage from './pages/AnomaliesPage';
import ReleaseNotesPage from './pages/ReleaseNotesPage';
import LogExplorerPage from './pages/LogExplorerPage';
import UserActivityPage from './pages/UserActivityPage';
import MetricsDashboardPage from './pages/MetricsDashboardPage';
import AlertsPage from './pages/AlertsPage';
import SchedulesPage from './pages/SchedulesPage';
import ObservabilityHubPage from './pages/ObservabilityHubPage';
import ScreenshotsPage from './pages/ScreenshotsPage';
import OraclePage from './pages/OraclePage';
import QAPage from './pages/QAPage';
import CodeAnalystPage from './pages/CodeAnalystPage';
import WikiPage from './pages/WikiPage';

import AppShell from './components/AppShell';

export default function App() {
  const { status, isAdmin } = useAuth();

  if (status !== 'authenticated') return <SignInPage />;
  if (!isAdmin) return <AccessDeniedPage />;

  return (
    <HeliosDataProvider>
      <ProductOwnerDataProvider>
        <AuthenticatedApp />
      </ProductOwnerDataProvider>
    </HeliosDataProvider>
  );
}

function AuthenticatedApp() {
  const { fetchLeadDetail } = useHeliosData();
  const leadDetailMatch = useMatch('/leads/:leadId');

  useEffect(() => {
    void trackEvent('session_start');
  }, []);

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
        <Route path="/observability" element={<ObservabilityHubPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/ask" element={<AskPage />} />
        <Route path="/agents" element={<Agents />} />
        <Route path="/agents/org-chart" element={<Navigate to="/agents?tab=org-chart" replace />} />
        <Route path="/product-owner" element={<Navigate to="/product-owner/overview" replace />} />
        <Route path="/product-owner/overview" element={<PoOverviewPage />} />
        <Route path="/product-owner/create" element={<CreateStoryPage />} />
        <Route path="/product-owner/roadmap" element={<RoadmapPage />} />
        <Route path="/product-owner/traceability" element={<TraceabilityPage />} />
        <Route path="/product-owner/backlog" element={<BacklogPage />} />
        <Route path="/product-owner/readiness" element={<ReadinessPage />} />
        <Route path="/product-owner/coverage" element={<CoverageGapsPage />} />
        <Route path="/product-owner/focus" element={<ProductOwnerFocusPage />} />
        <Route path="/youtube-script" element={<ScriptWriterPage />} />
        <Route path="/blog-writer" element={<BlogWriterPage />} />
        <Route path="/anomalies" element={<AnomaliesPage />} />
        <Route path="/release-notes" element={<ReleaseNotesPage />} />
        <Route path="/logs" element={<LogExplorerPage />} />
        <Route path="/activity" element={<UserActivityPage />} />
        <Route path="/metrics" element={<MetricsDashboardPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/schedules" element={<SchedulesPage />} />
        <Route path="/screenshots" element={<ScreenshotsPage />} />
        <Route path="/oracle" element={<OraclePage />} />
        <Route path="/qa" element={<QAPage />} />
        <Route path="/code-analyst" element={<CodeAnalystPage />} />
        <Route path="/wiki" element={<WikiPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
