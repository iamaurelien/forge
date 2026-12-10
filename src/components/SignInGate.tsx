'use client';

import { Lock } from 'lucide-react';
import { useState } from 'react';

interface SignInGateProps {
  appName: string;
  onAuthenticated: () => void;
}

export function SignInGate({ appName, onAuthenticated }: SignInGateProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!passcode.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { error?: string; authenticated?: boolean };
      if (!res.ok || !data.authenticated) {
        setError(data.error || 'Could not sign in. Check your passcode and try again.');
        return;
      }
      setPasscode('');
      onAuthenticated();
    } catch {
      setError('Network error while signing in. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center px-5 py-10">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
            <Lock className="h-5 w-5 text-[var(--accent-forge)]" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]">{appName}</h1>
            <p className="text-sm text-[var(--ink-muted)]">Enter your passcode to unlock your log.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="passcode"
              className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
            >
              Passcode
            </label>
            <input
              id="passcode"
              type="password"
              autoComplete="current-password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter app passcode"
              className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || passcode.length === 0}
            className="h-12 w-full rounded-xl bg-[var(--accent-forge)] font-semibold text-[var(--accent-forge-ink)] transition-colors hover:bg-[var(--accent-forge-hover)] disabled:opacity-50"
          >
            {submitting ? 'Unlocking...' : 'Unlock'}
          </button>
        </form>
      </div>
    </main>
  );
}
