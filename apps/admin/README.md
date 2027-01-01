# Admin App

CompleteAutomate Admin Dashboard - A comprehensive management interface for projects, stories, epics, agents, and team workflows.

## Overview

The Admin app is a React-based single-page application that provides a unified interface for managing software development workflows, team productivity, AI agents, and infrastructure.

## Pages & Features

### Dashboard & Core

| Page          | Route            | Description                                            |
| ------------- | ---------------- | ------------------------------------------------------ |
| Dashboard     | `/`              | Main dashboard with overview metrics and quick actions |
| About         | `/about`         | Application information and version details            |
| Notifications | `/notifications` | System and user notifications                          |

### Work & Project Management

| Page              | Route                                  | Description                              |
| ----------------- | -------------------------------------- | ---------------------------------------- |
| Backlog           | `/stories/backlog`                     | Story backlog management with board view |
| Create Story      | `/stories/create`                      | Interface for creating new stories       |
| Story Detail      | `/work/stories/epics/:identifier`      | Detailed view of individual stories      |
| Work Stories      | `/work/stories`                        | List of work stories with filtering      |
| Work Story Detail | `/work/epics/:epicId/stories/:storyId` | Detailed work story view                 |
| Stories Grooming  | `/stories/grooming`                    | Story grooming and refinement interface  |
| QA Review Queue   | `/stories/qa-review`                   | Queue for QA review of stories           |
| Readiness         | `/stories/readiness`                   | Story readiness assessment and tracking  |
| Retro             | `/stories/retro`                       | Sprint retrospectives and feedback       |
| Burndown          | `/work/stories/burndown`               | Sprint burndown charts and metrics       |

### Epics Management

| Page                | Route                       | Description                     |
| ------------------- | --------------------------- | ------------------------------- |
| Epics               | `/work/stories/epics`       | Epic list and management        |
| Epic Detail         | `/work/epics/:epicId`       | Detailed epic view with stories |
| Work Epics          | `/work/epics`               | Work-focused epic management    |
| Product Owner Epics | `/team/product-owner/epics` | PO-specific epic view           |

### Product Owner

| Page        | Route                          | Description                       |
| ----------- | ------------------------------ | --------------------------------- |
| PO Overview | `/team/product-owner/overview` | Product owner dashboard           |
| Portfolio   | `/portfolio`                   | Portfolio management and planning |

### Agents & AI

| Page             | Route                        | Description                              |
| ---------------- | ---------------------------- | ---------------------------------------- |
| Agents           | `/agents`                    | AI agents registry and management        |
| Agent Detail     | `/agents/:id`                | Individual agent configuration and stats |
| Oracle           | `/team/oracle`               | Oracle agent interface                   |
| Code Analyst     | `/team/code-analyst`         | Code analysis agent                      |
| Quality Analyst  | `/team/quality-analyst`      | QA agent interface                       |
| QA Gap Register  | `/team/quality-analyst/gaps` | QA gaps tracking                         |
| UX Designer      | `/ux-designer`               | UX design agent                          |
| Apollo           | `/team/apollo`               | Apollo agent (content/story generation)  |
| Sophia QA        | `/sophia-qa`                 | Sophia QA agent interface                |
| SEO Agent        | `/team/seo-agent`            | SEO optimization agent                   |
| Content Strategy | `/content-strategy`          | Content strategy agent                   |

### Infrastructure & System

| Page                    | Route                          | Description                       |
| ----------------------- | ------------------------------ | --------------------------------- |
| System Architecture     | `/system`                      | System architecture documentation |
| Infrastructure Services | `/infrastructure/services`     | Infrastructure service management |
| Architecture Services   | `/infrastructure/architecture` | Architecture service overview     |
| Features                | `/features`                    | Feature flags and management      |
| LLM Config              | `/work/llm-config`             | LLM configuration settings        |

### Observability & Monitoring

| Page              | Route            | Description                        |
| ----------------- | ---------------- | ---------------------------------- |
| Observability Hub | `/observability` | Central observability dashboard    |
| Metrics Dashboard | `/metrics`       | Performance metrics and dashboards |
| Log Explorer      | `/logs`          | Log search and analysis            |
| Alerts            | `/alerts`        | Alert management and history       |
| Anomalies         | `/anomalies`     | Anomaly detection results          |
| User Activity     | `/activity`      | User activity tracking             |
| Screenshots       | `/screenshots`   | Visual regression screenshots      |

### Analytics & Insights

| Page               | Route                            | Description                    |
| ------------------ | -------------------------------- | ------------------------------ |
| Analytics          | `/analytics`                     | Business analytics and reports |
| Marketing          | `/work/marketing`                | Marketing analytics            |
| Improvements       | `/work/stories/improvements`     | Process improvements tracking  |
| Improvement Detail | `/work/stories/improvements/:id` | Individual improvement view    |
| Improvements List  | `/work/improvements`             | List of all improvements       |

### Content & Knowledge

| Page             | Route                    | Description                     |
| ---------------- | ------------------------ | ------------------------------- |
| Wiki             | `/wiki`                  | Internal wiki and documentation |
| Knowledge Hub    | `/knowledge-hub`         | Knowledge base and resources    |
| Blog Script      | `/work/blog-script`      | Blog script generation          |
| YouTube Script   | `/work/youtube-script`   | YouTube video script generation |
| Page Enhancement | `/work/page-enhancement` | Page content enhancement        |
| Marketing        | `/work/marketing`        | Marketing content management    |

### Team & Communication

| Page           | Route                       | Description                  |
| -------------- | --------------------------- | ---------------------------- |
| Team           | `/team`                     | Team management and overview |
| Chat           | `/chat`                     | Internal chat interface      |
| Messages       | `/work/messages`            | Message inbox                |
| Message Detail | `/work/messages/:messageId` | Individual message view      |
| Leads          | `/leads`                    | Lead management              |
| Lead Detail    | `/leads/:leadId`            | Individual lead view         |
| Schedules      | `/work/schedules`           | Team schedules and calendars |

### Releases & Documentation

| Page          | Route            | Description                  |
| ------------- | ---------------- | ---------------------------- |
| Release Notes | `/release-notes` | Release notes and changelogs |
| Backups       | `/backups/*`     | Backup management            |
| Secrets       | `/secrets/*`     | Secrets management           |

## Library Features (`src/lib/`)

The `/lib/` directory contains 110+ utility modules:

### Core APIs

- `api.ts` - Main API client
- `helios.ts` - Helios integration
- `oracle.ts` - Oracle agent API
- `agents.ts` - Agent management API

### Data Management

- `stories.ts` - Story data operations
- `epics.ts` - Epic data operations
- `backlogInsights.ts` - Backlog analytics
- `agentRegistry.ts` - Agent registry

### Utilities

- `activeProfile.tsx` - Profile management
- `agentSelfImprovement.ts` - Agent self-improvement tracking
- `agentSkills.ts` - Agent skills management
- `telemetry.ts` - Analytics telemetry
- `featureProgress.ts` - Feature progress tracking
- `formatDuration.ts` - Duration formatting
- `storyGaps.ts` - Story gap analysis
- `storyStates.ts` - Story state management

## Components (`src/components/`)

### UI Components (`src/components/ui/`)

- `Button.tsx` - Button primitives
- `Card.tsx` - Card containers
- `Badge.tsx` - Status badges
- `Skeleton.tsx` - Loading skeletons
- `Avatar.tsx` - User avatars
- `Tabs.tsx` - Tab navigation
- `Breadcrumb.tsx` - Breadcrumb navigation
- `PageHeader.tsx` - Page headers
- `PONav.tsx` - Product Owner navigation
- `StorySpecs.tsx` - Story specification display
- `LiveRegion.tsx` - Accessibility live regions
- `DismissibleActivable.tsx` - Interactive dismissible elements

### Feature Components

- `AppShell.tsx` - Main application shell
- `AgentDetailSelfImprovement.tsx` - Agent improvement UI
- `AgentSkillsPanel.tsx` - Agent skills display
- `BacklogReadinessView.tsx` - Backlog readiness visualization
- `ContentPipelinePage.tsx` - Content pipeline management
- `ConversationDisplay.tsx` - Chat conversation display
- `QaGapRegister.tsx` - QA gaps registration
- `ScopeAllocationEditor.tsx` - Scope allocation editing
- `ScopeDecisionTimeline.tsx` - Scope decision history

## Context Providers (`src/context/`)

- `AuthContext.tsx` - Authentication state
- `HeliosDataContext.tsx` - Helios data management
- `ProductOwnerDataContext.tsx` - Product Owner data
- `BreadcrumbContext.tsx` - Breadcrumb navigation state

## Testing

- Unit tests: `*.test.tsx` alongside components
- Visual regression: `tests/admin-visual/`
- E2E tests: `tests/e2e/`
- Compliance tests: `src/compliance-tests/`

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI primitives
- **Testing**: Vitest + React Testing Library + Playwright
- **Build**: Vite

## Environment Variables

- `VITE_USE_MOCK_API` - Use mock API for testing
- `VITE_API_BASE_URL` - Backend API base URL
- `VITE_HELIOS_URL` - Helios service URL
