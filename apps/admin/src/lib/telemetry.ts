import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import { API_BASE, apiHeaders } from './helios';

export async function trackEvent(event: string, meta?: Record<string, unknown>): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/v1/telemetry`, {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify({ event, meta }),
    });
  } catch {
    // Telemetry is best-effort; never surface errors to the user.
  }
}

export type ActivityEventType =
  | 'auth_login'
  | 'auth_logout'
  | 'page_view'
  | 'interaction'
  | 'error'
  | 'session_end'
  | 'session_close';

export interface ActivityUser {
  id?: string;
  email?: string;
  username?: string;
}

export interface ActivityEvent {
  type: ActivityEventType;
  outcome?: string | null;
  user?: ActivityUser | null;
  session?: string | null;
  page?: string | null;
  referrer?: string | null;
  element?: string | null;
  message?: string | null;
  stack?: string | null;
  timestamp?: string | null;
}

const MAX_BATCH_SIZE = 50;
const FLUSH_DELAY = 10_000;

const activityQueue: ActivityEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let sessionId: string | null = null;
let userContextPromise: Promise<ActivityUser | null> | null = null;
let flushPromise: Promise<void> | null = null;
let flushedOnUnload = false;
let errorTrackingInitialized = false;
let pageViewTrackingInitialized = false;
let previousPath: string | null = null;

function getSessionId(): string {
  if (sessionId) return sessionId;

  try {
    sessionId = globalThis.crypto?.randomUUID?.();
  } catch {
    sessionId = null;
  }

  return sessionId ?? `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function getUserContext(): Promise<ActivityUser | null> {
  if (!userContextPromise) {
    userContextPromise = (async () => {
      try {
        const session = await fetchAuthSession();
        if (!session?.tokens?.idToken) return null;

        const user = await getCurrentUser();
        const payload = session.tokens.idToken.payload as Record<string, unknown>;
        const email = payload.email;
        return {
          id: user.userId,
          username: user.username,
          ...(typeof email === 'string' ? { email } : {}),
        };
      } catch {
        return null;
      }
    })();
  }

  return userContextPromise;
}

function scheduleActivityFlush(): void {
  if (flushTimer) return;

  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushActivityEvents();
  }, FLUSH_DELAY);
}

async function sendActivityEvents(keepalive: boolean): Promise<void> {
  const events = activityQueue.splice(0, activityQueue.length);
  if (!events.length) return;

  try {
    const response = await fetch(`${API_BASE}/api/v1/events`, {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify({ events }),
      ...(keepalive ? { keepalive: true } : {}),
    });

    if (!response.ok) {
      activityQueue.unshift(...events);
    }
  } catch {
    activityQueue.unshift(...events);
  }
}

export async function trackActivity(
  type: ActivityEventType,
  data: Partial<Omit<ActivityEvent, 'type'>> = {}
): Promise<void> {
  try {
    const user = await getUserContext();
    activityQueue.push({
      ...data,
      type,
      user: data.user ?? user,
      session: data.session ?? getSessionId(),
      timestamp: data.timestamp ?? new Date().toISOString(),
    });

    if (activityQueue.length >= MAX_BATCH_SIZE) {
      await flushActivityEvents();
    } else {
      scheduleActivityFlush();
    }
  } catch {
    // Activity telemetry is best-effort; never surface errors to the user.
  }
}

export async function flushActivityEvents(options: { keepalive?: boolean } = {}): Promise<void> {
  if (flushPromise) return flushPromise;

  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  flushPromise = sendActivityEvents(options.keepalive === true).finally(() => {
    flushPromise = null;
  });
  return flushPromise;
}

export function initErrorTracking(): void {
  if (errorTrackingInitialized || typeof window === 'undefined') return;
  errorTrackingInitialized = true;

  window.addEventListener('error', (event: ErrorEvent) => {
    void trackActivity('error', {
      message: event.message || 'Unknown error',
      stack: event.error?.stack ?? null,
      page: window.location.pathname,
    }).catch(() => undefined);
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : String(reason ?? 'Unhandled promise rejection');
    const stack = reason instanceof Error ? (reason.stack ?? null) : null;

    void trackActivity('error', {
      message,
      stack,
      page: window.location.pathname,
    }).catch(() => undefined);
  });
}

export function initPageViewTracking(): void {
  if (pageViewTrackingInitialized || typeof window === 'undefined') return;
  pageViewTrackingInitialized = true;

  const emit = (): void => {
    void trackActivity('page_view', {
      page: window.location.pathname,
      referrer: previousPath ?? (document.referrer || null),
    }).catch(() => undefined);
    previousPath = window.location.pathname;
  };

  emit();
  window.addEventListener('popstate', emit);

  const originalPushState = history.pushState.bind(history);
  const originalReplaceState = history.replaceState.bind(history);
  history.pushState = (...args) => {
    originalPushState(...args);
    emit();
  };
  history.replaceState = (...args) => {
    originalReplaceState(...args);
    emit();
  };
}

if (typeof window !== 'undefined') {
  const handleUnload = async (): Promise<void> => {
    if (flushedOnUnload) return;
    flushedOnUnload = true;
    await trackActivity('session_end');
    await flushActivityEvents({ keepalive: true });
  };

  window.addEventListener('pagehide', () => {
    void handleUnload();
  });
  window.addEventListener('beforeunload', () => {
    void handleUnload();
  });
}
