import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccessDeniedPage() {
  const { signOut } = useAuth();

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <section className="w-full max-w-sm rounded-card border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-danger/15 text-sm font-bold text-danger">
            !
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-danger">Admin</p>
            <h1 className="text-xl font-semibold tracking-tight">Access denied</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-6 text-muted">
          You&apos;re signed in, but this account isn&apos;t authorized for the admin dashboard.
          Sign out and try with an authorized account.
        </p>

        <button
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-dark"
          onClick={() => void signOut()}
          type="button"
        >
          <LogOut aria-hidden className="h-4 w-4" />
          Sign out
        </button>
      </section>
    </main>
  );
}
