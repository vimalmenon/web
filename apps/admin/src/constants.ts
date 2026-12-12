export const CHECK_SERVICE_INTERVAL = 10000; // 10 seconds

/**
 * The admin allowlist. A signed-in user only sees the dashboard if their
 * Cognito email (from the ID token) matches an entry here. This is the
 * single source of truth for who can access admin.completeautomate.com.
 * Keep it lowercase and compare case-insensitively.
 */
export const ADMIN_EMAILS: string[] = ['vimal.webs@gmail.com'];

/**
 * Fallback AI team name for the nav group label. The canonical source of truth
 * is the `ai-team` wiki article — AppShell reads the article title at runtime
 * (see getWikiArticle('ai-team')) and uses this constant only as the fallback
 * when the wiki is unavailable.
 */
export const AI_TEAM_NAME = 'AI Team';
