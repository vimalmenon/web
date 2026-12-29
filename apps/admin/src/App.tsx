import { useEffect } from 'react';
import { Navigate, Route, Routes, useMatch } from 'react-router-dom';

import SignInPage from './components/SignInPage';
import AccessDeniedPage from './components/AccessDeniedPage';
import { useAuth } from './context/AuthContext';
import { HeliosDataProvider } from './context/HeliosDataContext';
import { ProductOwnerDataProvider } from './context/ProductOwnerDataContext';
import { useHeliosData } from './context/HeliosDataContext';
import { trackEvent } from './lib/telemetry';
import { buildRedirectRoutes } from './routes/redirects';
import AboutPage from './pages/AboutPage';
import Analytics from './pages/Analytics';
import { DashboardPage } from './pages/DashboardPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { LeadsPage } from './pages/LeadsPage';
import { MessageDetailPage } from './pages/MessageDetailPage';
import { MessagesPage } from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import ServicesOverviewPage from './pages/ServicesOverviewPage';
import SophiaQAPage from './pages/SophiaQAPage';
import SystemArchitecturePage from './pages/SystemArchitecturePage';
import AgentDetail from './pages/AgentDetail';
import Agents from './pages/Agents';
import FeaturesPage from './pages/FeaturesPage';
import CreateStoryPage from './pages/CreateStoryPage';
import PoOverviewPage from './pages/PoOverviewPage';
import BacklogPage from './pages/BacklogPage';
import ReadinessPage from './pages/ReadinessPage';
import RetroPage from './pages/RetroPage';
import Epics from './pages/Epics';
import EpicsPage from './pages/product-owner/EpicsPage';
import StoriesGroomingPage from './pages/StoriesGroomingPage';
import StoryDetailPage from './pages/StoryDetailPage';
import StoryQaReviewQueuePage from './pages/StoryQaReviewQueuePage';
import AnomaliesPage from './pages/AnomaliesPage';
import ReleaseNotesPage from './pages/ReleaseNotesPage';
import LogExplorerPage from './pages/LogExplorerPage';
import UserActivityPage from './pages/UserActivityPage';
import MetricsDashboardPage from './pages/MetricsDashboardPage';
import AlertsPage from './pages/AlertsPage';
import SchedulesPage from './pages/SchedulesPage';
import ObservabilityHubPage from './pages/ObservabilityHubPage';
import UxDesignerPage from './pages/UxDesignerPage';
import ScreenshotsPage from './pages/ScreenshotsPage';
import OraclePage from './pages/OraclePage';
import CodeAnalystPage from './pages/CodeAnalystPage';
import SiteSuggestionsPage from './pages/SiteSuggestionsPage';
import QaGapRegisterPage from './pages/QaGapRegisterPage';
import WikiPage from './pages/WikiPage';
import KnowledgeHubPage from './pages/KnowledgeHubPage';
import ChatPage from './pages/ChatPage';
import InfrastructureServicesPage from './pages/InfrastructureServicesPage';
import TeamPage from './pages/TeamPage';
import QualityAnalystPage from './pages/QualityAnalystPage';
import PageEnhancementPage from './pages/PageEnhancementPage';
import BlogScriptPage from './pages/BlogScriptPage';
import MarketingPage from './pages/MarketingPage';
import ApolloPage from './pages/ApolloPage';
import WorkStoriesPage from './pages/WorkStoriesPage';
import BurndownPage from './pages/BurndownPage';
import ImprovementsPage from './pages/ImprovementsPage';
import ImprovementDetailPage from './pages/ImprovementDetailPage';
import LLMConfigPage from './pages/LLMConfigPage';
import ImprovementsListPage from './pages/ImprovementsListPage';
import YouTubeScriptPage from './pages/YouTubeScriptPage';
import WorkPage from './pages/WorkPage';
import EpicDetailPage from './pages/EpicDetailPage';
import WorkStoryDetailPage from './pages/WorkStoryDetailPage';

import AppShell from './components/AppShell';
import { ActiveProfileProvider } from './lib/activeProfile';
import { BreadcrumbProvider } from './context/BreadcrumbContext';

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
    <ActiveProfileProvider>
      <BreadcrumbProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/work/messages" element={<MessagesPage />} />
            <Route path="/work/messages/:messageId" element={<MessageDetailPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/leads/:leadId" element={<LeadDetailPage />} />
            <Route path="/analytics" element={<Analytics />} />
            {buildRedirectRoutes()}
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/infrastructure/architecture" element={<ServicesOverviewPage />} />
            <Route path="/infrastructure/services" element={<InfrastructureServicesPage />} />
            <Route path="/system" element={<SystemArchitecturePage />} />
            <Route path="/observability" element={<ObservabilityHubPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/sophia-qa" element={<SophiaQAPage />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/agents/:id" element={<AgentDetail />} />
            <Route path="/team/product-owner/overview" element={<PoOverviewPage />} />
            <Route path="/team/product-owner/epics" element={<EpicsPage />} />
            <Route path="/stories/backlog" element={<BacklogPage />} />
            <Route path="/stories/create" element={<CreateStoryPage />} />
            <Route path="/stories/qa-review" element={<StoryQaReviewQueuePage />} />
            <Route path="/work/stories/epics" element={<Epics />} />
            <Route path="/work/stories" element={<WorkStoriesPage />} />
            <Route path="/work/stories/burndown" element={<BurndownPage />} />
            <Route path="/work/stories/improvements" element={<ImprovementsPage />} />
            <Route path="/work/stories/improvements/:id" element={<ImprovementDetailPage />} />
            <Route path="/work/epics" element={<WorkPage />} />
            <Route path="/work/epics/:epicId" element={<EpicDetailPage />} />
            <Route path="/work/epics/:epicId/stories/:storyId" element={<WorkStoryDetailPage />} />
            <Route path="/work/improvements" element={<ImprovementsListPage />} />
            <Route path="/work/llm-config" element={<LLMConfigPage />} />
            <Route path="/stories/readiness" element={<ReadinessPage />} />
            <Route path="/stories/retro" element={<RetroPage />} />
            <Route path="/stories/grooming" element={<StoriesGroomingPage />} />
            <Route path="/work/stories/epics/:identifier" element={<StoryDetailPage />} />
            <Route path="/anomalies" element={<AnomaliesPage />} />
            <Route path="/release-notes" element={<ReleaseNotesPage />} />
            <Route path="/logs" element={<LogExplorerPage />} />
            <Route path="/activity" element={<UserActivityPage />} />
            <Route path="/metrics" element={<MetricsDashboardPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/work/schedules" element={<SchedulesPage />} />
            <Route path="/work/youtube-script" element={<YouTubeScriptPage />} />
            <Route path="/work/page-enhancement" element={<PageEnhancementPage />} />
            <Route path="/work/blog-script" element={<BlogScriptPage />} />
            <Route path="/work/marketing" element={<MarketingPage />} />
            <Route path="/ux-designer" element={<UxDesignerPage />} />
            <Route path="/screenshots" element={<ScreenshotsPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/team/oracle" element={<OraclePage />} />
            <Route path="/team/product-owner/overview" element={<PoOverviewPage />} />
            <Route path="/team/code-analyst" element={<CodeAnalystPage />} />
            <Route path="/team/seo-agent" element={<SiteSuggestionsPage key="seo" agent="seo" />} />
            <Route path="/team/quality-analyst" element={<QualityAnalystPage />} />
            <Route path="/team/quality-analyst/gaps" element={<QaGapRegisterPage />} />
            <Route path="/team/apollo" element={<ApolloPage />} />
            <Route
              path="/content-strategy"
              element={<SiteSuggestionsPage key="content-strategist" agent="content-strategist" />}
            />
            <Route path="/wiki" element={<WikiPage />} />
            <Route path="/knowledge-hub" element={<KnowledgeHubPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BreadcrumbProvider>
    </ActiveProfileProvider>
  );
}
