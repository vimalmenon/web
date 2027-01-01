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
import { ROUTES } from './routes';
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
            <Route path={ROUTES.HOME} element={<DashboardPage />} />
            <Route path={ROUTES.CHAT} element={<ChatPage />} />
            <Route path="/work/messages" element={<MessagesPage />} />
            <Route path="/work/messages/:messageId" element={<MessageDetailPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/leads/:leadId" element={<LeadDetailPage />} />
            {buildRedirectRoutes()}
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path={ROUTES.INFRASTRUCTURE.ARCHITECTURE} element={<ServicesOverviewPage />} />
            <Route path={ROUTES.INFRASTRUCTURE.SERVICES} element={<InfrastructureServicesPage />} />
            <Route path="/system" element={<SystemArchitecturePage />} />
            <Route path={ROUTES.OBSERVABILITY.HUB} element={<ObservabilityHubPage />} />
            <Route path={ROUTES.DOCS.FEATURES} element={<FeaturesPage />} />
            <Route path={ROUTES.SOPHIA_QA} element={<SophiaQAPage />} />
            <Route path={ROUTES.AGENTS} element={<Agents />} />
            <Route path="/agents/:id" element={<AgentDetail />} />
            <Route path="/team/product-owner/overview" element={<PoOverviewPage />} />
            <Route path="/team/product-owner/epics" element={<EpicsPage />} />
            <Route path={ROUTES.STORIES.BACKLOG} element={<BacklogPage />} />
            <Route path="/stories/create" element={<CreateStoryPage />} />
            <Route path="/stories/qa-review" element={<StoryQaReviewQueuePage />} />
            <Route path="/work/stories/epics" element={<Epics />} />
            <Route path={ROUTES.WORK.STORIES} element={<WorkStoriesPage />} />
            <Route path={ROUTES.WORK.BURNDOWN} element={<BurndownPage />} />
            <Route path="/work/stories/improvements" element={<ImprovementsPage />} />
            <Route path="/work/stories/improvements/:id" element={<ImprovementDetailPage />} />
            <Route path={ROUTES.WORK.EPICS} element={<WorkPage />} />
            <Route path="/work/epics/:epicId" element={<EpicDetailPage />} />
            <Route path="/work/epics/:epicId/stories/:storyId" element={<WorkStoryDetailPage />} />
            <Route path={ROUTES.WORK.IMPROVEMENTS} element={<ImprovementsListPage />} />
            <Route path={ROUTES.WORK.LLM_CONFIG} element={<LLMConfigPage />} />
            <Route path="/stories/readiness" element={<ReadinessPage />} />
            <Route path="/stories/retro" element={<RetroPage />} />
            <Route path="/stories/grooming" element={<StoriesGroomingPage />} />
            <Route path="/work/stories/epics/:identifier" element={<StoryDetailPage />} />
            <Route path={ROUTES.OBSERVABILITY.ANOMALIES} element={<AnomaliesPage />} />
            <Route path="/release-notes" element={<ReleaseNotesPage />} />
            <Route path={ROUTES.OBSERVABILITY.LOGS} element={<LogExplorerPage />} />
            <Route path="/activity" element={<UserActivityPage />} />
            <Route path={ROUTES.OBSERVABILITY.METRICS} element={<MetricsDashboardPage />} />
            <Route path={ROUTES.OBSERVABILITY.ALERTS} element={<AlertsPage />} />
            <Route path="/work/schedules" element={<SchedulesPage />} />
            <Route path={ROUTES.WORK.YOUTUBE_SCRIPT} element={<YouTubeScriptPage />} />
            <Route path={ROUTES.WORK.PAGE_ENHANCEMENT} element={<PageEnhancementPage />} />
            <Route path={ROUTES.WORK.BLOG_SCRIPT} element={<BlogScriptPage />} />
            <Route path={ROUTES.WORK.MARKETING} element={<MarketingPage />} />
            <Route path="/ux-designer" element={<UxDesignerPage />} />
            <Route path="/screenshots" element={<ScreenshotsPage />} />
            <Route path={ROUTES.TEAM.OVERVIEW} element={<TeamPage />} />
            <Route path="/team/oracle" element={<OraclePage />} />
            <Route path="/team/product-owner/overview" element={<PoOverviewPage />} />
            <Route path="/team/code-analyst" element={<CodeAnalystPage />} />
            <Route path="/team/seo-agent" element={<SiteSuggestionsPage key="seo" agent="seo" />} />
            <Route path={ROUTES.TEAM.QUALITY_ANALYST} element={<QualityAnalystPage />} />
            <Route path={ROUTES.TEAM.QA_GAP_REGISTER} element={<QaGapRegisterPage />} />
            <Route path={ROUTES.TEAM.APOLLO} element={<ApolloPage />} />
            <Route
              path="/content-strategy"
              element={<SiteSuggestionsPage key="content-strategist" agent="content-strategist" />}
            />
            <Route path={ROUTES.DOCS.WIKI} element={<WikiPage />} />
            <Route path={ROUTES.DOCS.KNOWLEDGE_HUB} element={<KnowledgeHubPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BreadcrumbProvider>
    </ActiveProfileProvider>
  );
}
