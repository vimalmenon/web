import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SignInPage() {
  const { status, error, signInWithGoogle, retry } = useAuth();
  const configured = status !== 'unconfigured';
  const loading = status === 'loading';

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <section className="w-full max-w-sm rounded-card border border-border bg-surface p-8 shadow-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
            CA
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Admin</p>
            <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-6 text-muted">
          Continue with your authorized Google account to open the dashboard.
        </p>

        {status === 'unconfigured' && (
          <p
            className="mb-4 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-foreground"
            role="status"
          >
            Cognito is not configured. Set the VITE_COGNITO values in apps/admin/.env.local to
            enable sign-in.
          </p>
        )}

        {error && (
          <p
            className="mb-4 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!configured || loading}
          onClick={() => void signInWithGoogle()}
          type="button"
        >
          <LogIn aria-hidden className="h-4 w-4" />
          {loading ? 'Checking session…' : 'Continue with Google'}
        </button>

        {status === 'error' && (
          <button
            className="mt-3 w-full rounded-lg px-4 py-2 text-sm font-medium text-muted hover:bg-surface-muted hover:text-foreground"
            onClick={() => void retry()}
            type="button"
          >
            Try again
          </button>
        )}
      </section>
    </main>
  );
}
