import { FormEvent, useState } from 'react';
import { Lock, Mail, Shield, Sparkles, Ticket, User as UserIcon } from 'lucide-react';
import { apiClient } from '../api/client';
import { AuthResponse } from '../types/api';

interface AuthPageProps {
  onAuthSuccess: (auth: AuthResponse) => void;
}

export function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registerAsAdmin, setRegisterAsAdmin] = useState(false);
  const [adminInviteCode, setAdminInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result =
        mode === 'login'
          ? await apiClient.login({ email, password })
          : await apiClient.register({
              name,
              email,
              password,
              role: registerAsAdmin ? 'admin' : 'user',
              adminInviteCode: registerAsAdmin ? adminInviteCode : undefined,
            });
      onAuthSuccess(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoRole: 'user' | 'admin') => {
    setMode('login');
    setError(null);
    if (demoRole === 'admin') {
      setEmail('admin@eventbook.com');
      setPassword('Admin@123');
    } else {
      setEmail('user@eventbook.com');
      setPassword('User@123');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-mist bg-surface shadow-xl md:grid-cols-5">
        <div className="flex flex-col justify-between bg-gradient-to-br from-brand to-brand-hover p-8 text-white md:col-span-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-mint/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white ring-1 ring-mint/40">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>Instant Seat Booking</span>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-brand shadow">
                <Ticket className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">EventBook</h1>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/80">
              Discover concerts, tech conferences, championship sports, and live theatre. Reserve
              your seats in real time with guaranteed price snapshots and instant cancellation
              support.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
              Quick Demo Accounts
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => fillDemo('user')}
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-xs font-medium text-white transition hover:bg-white/20"
              >
                <span className="block font-semibold">Standard User</span>
                <span className="text-white/75">user@eventbook.com / User@123</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-xs font-medium text-white transition hover:bg-white/20"
              >
                <span className="block font-semibold">Admin Account</span>
                <span className="text-white/75">admin@eventbook.com / Admin@123</span>
              </button>
            </div>
          </div>
        </div>

        <div className="bg-surface p-8 sm:p-10 md:col-span-3">
          <div className="flex rounded-xl border border-mist bg-canvas p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-surface text-brand shadow-sm' : 'text-cool-grey'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-surface text-brand shadow-sm' : 'text-cool-grey'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="mt-6 text-2xl font-bold text-obsidian">
            {mode === 'login' ? 'Welcome back' : 'Create your EventBook account'}
          </h2>
          <p className="mt-1 text-sm text-cool-grey">
            {mode === 'login'
              ? 'Sign in to browse upcoming events and manage your bookings.'
              : 'Register to start booking tickets for upcoming live events.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-ruby/30 bg-ruby/10 px-4 py-3 text-sm font-medium text-ruby"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-obsidian">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <UserIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cool-grey" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-mist bg-surface py-2.5 pl-10 pr-3 text-sm text-obsidian placeholder:text-cool-grey/70 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-obsidian">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cool-grey" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-mist bg-surface py-2.5 pl-10 pr-3 text-sm text-obsidian placeholder:text-cool-grey/70 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-obsidian">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cool-grey" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-mist bg-surface py-2.5 pl-10 pr-3 text-sm text-obsidian placeholder:text-cool-grey/70 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="rounded-xl border border-mist bg-canvas p-3.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-obsidian">
                  <input
                    type="checkbox"
                    checked={registerAsAdmin}
                    onChange={(e) => setRegisterAsAdmin(e.target.checked)}
                    className="h-4 w-4 rounded border-mist text-brand focus:ring-brand"
                  />
                  <Shield className="h-4 w-4 text-brand" />
                  <span>Register as Administrator (requires invite code)</span>
                </label>

                {registerAsAdmin && (
                  <input
                    type="text"
                    required
                    value={adminInviteCode}
                    onChange={(e) => setAdminInviteCode(e.target.value)}
                    placeholder="Enter admin invite code"
                    aria-label="Admin Invite Code"
                    className="mt-3 w-full rounded-lg border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
