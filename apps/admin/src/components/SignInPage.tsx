import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui';

export default function SignInPage() {
  const { status, error, signInWithGoogle, retry } = useAuth();
  const configured = status !== 'unconfigured';
  const loading = status === 'loading';

  return (
    <main className="grid min-h-screen place-items-center bg-background px-3 py-6 sm:px-4 sm:py-10 md:px-6 md:py-12">
      <section className="w-full max-w-sm rounded-card border border-border bg-surface p-5 shadow-sm sm:p-8 lg:p-10">
        <div className="mb-6 flex items-center gap-3 sm:mb-8">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground sm:h-12 sm:w-12">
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
            className="mb-4 rounded-lg border border-warning bg-warning/5 p-3 text-sm text-foreground"
            role="status"
          >
            Cognito is not configured. Set the VITE_COGNITO values in apps/admin/.env.local to
            enable sign-in.
          </p>
        )}

        {error && (
          <p
            className="mb-4 rounded-lg border border-danger bg-danger/5 p-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <Button
          variant="primary"
          fullWidth
          className="w-full sm:px-4"
          disabled={!configured || loading}
          onClick={() => void signInWithGoogle()}
        >
          <LogIn aria-hidden className="h-4 w-4" />
          {loading ? 'Checking session…' : 'Continue with Google'}
        </Button>

        {status === 'error' && (
          <Button variant="ghost" fullWidth className="mt-3 w-full" onClick={() => void retry()}>
            Try again
          </Button>
        )}
      </section>
    </main>
  );
}
