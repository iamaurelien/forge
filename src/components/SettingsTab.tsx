'use client';

import { LogOut, Minus, Plus, ShieldCheck } from 'lucide-react';
import type { PublicAppConfig, UserPreferences, WeightUnit } from '@/lib/types';

interface SettingsTabProps {
  config: PublicAppConfig;
  preferences: UserPreferences;
  mode: 'neon' | 'demo';
  authRequired: boolean;
  onUpdatePreferences: (next: UserPreferences) => void;
  onSignOut: () => Promise<void>;
}

export function SettingsTab({
  config,
  preferences,
  mode,
  authRequired,
  onUpdatePreferences,
  onSignOut,
}: SettingsTabProps) {
  function setUnit(unit: WeightUnit) {
    onUpdatePreferences({ ...preferences, unit });
  }

  function stepGoal(delta: number) {
    const nextGoal = Math.min(7, Math.max(1, preferences.weeklyGoal + delta));
    onUpdatePreferences({ ...preferences, weeklyGoal: nextGoal });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-5">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">Preferences</h2>

        {/* Units */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink-primary)]">Weight unit</p>
            <p className="text-xs text-[var(--ink-muted)]">Stored in kg; converted on display.</p>
          </div>
          <div className="flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`h-9 min-w-[48px] rounded-lg px-3 text-sm font-semibold transition-colors ${
                  preferences.unit === u
                    ? 'bg-[var(--accent-forge)] text-[var(--accent-forge-ink)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Weekly goal */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink-primary)]">Weekly session target</p>
            <p className="text-xs text-[var(--ink-muted)]">Shown on your weekly progress bar and chart.</p>
          </div>
          <div className="flex h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
            <button
              type="button"
              aria-label="Decrease weekly goal"
              onClick={() => stepGoal(-1)}
              className="flex h-full w-10 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
              {preferences.weeklyGoal}
            </span>
            <button
              type="button"
              aria-label="Increase weekly goal"
              onClick={() => stepGoal(1)}
              className="flex h-full w-10 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Instance info */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--accent-forge)]" />
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">Instance</h2>
        </div>

        <dl className="divide-y divide-[var(--border-subtle)] text-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--ink-muted)]">Storage</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              {mode === 'demo' ? 'Demo mode (synthetic data)' : 'Neon Postgres'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--ink-muted)]">Access protection</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              {authRequired ? 'Passcode enabled' : 'Open (no passcode set)'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--ink-muted)]">Locale</dt>
            <dd className="font-medium text-[var(--ink-secondary)]">{config.locale}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--ink-muted)]">Time zone</dt>
            <dd className="font-medium text-[var(--ink-secondary)]">{config.timeZone}</dd>
          </div>
        </dl>

        {authRequired && (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        )}
      </section>

      <footer className="px-1 text-center text-xs text-[var(--ink-muted)]">
        {config.appName} v{config.version} · Source-available under PolyForm Noncommercial 1.0.0
      </footer>
    </div>
  );
}
