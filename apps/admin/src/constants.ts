export const CHECK_SERVICE_INTERVAL = 10000; // 10 seconds

/**
 * The admin allowlist. A signed-in user only sees the dashboard if their
 * Cognito email (from the ID token) matches an entry here. This is the
 * single source of truth for who can access admin.completeautomate.com.
 * Keep it lowercase and compare case-insensitively.
 */
export const ADMIN_EMAILS: string[] = ['vimal.webs@gmail.com'];

/**
 * The AI team name shown as the nav group label. This is the interim
 * single-source constant for the nav; the canonical source of truth is the
 * `ai-team` wiki article (editable without a code change). TODO: read this
 * value from the wiki article at runtime instead of hardcoding the literal.
 */
export const AI_TEAM_NAME = 'AI Team';
