import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  Tag,
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [waitingForConfirmation, setWaitingForConfirmation] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Show any auth error returned by Supabase in the URL hash or query string
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const queryParams = new URLSearchParams(window.location.search);

    const errorDescription =
      hashParams.get('error_description') || queryParams.get('error_description');

    if (errorDescription) {
      setError(decodeURIComponent(errorDescription.replace(/\+/g, ' ')));
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Poll Supabase every 3 seconds while waiting for email confirmation on another device
  useEffect(() => {
    if (!waitingForConfirmation || !email || !password) return;

    const intervalId = setInterval(async () => {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      // Once confirmed on any device, signInWithPassword succeeds and App.jsx
      // automatically switches to the Dashboard via onAuthStateChange
      if (!signInError && data?.session) {
        clearInterval(intervalId);
      }
    }, 3000);

    // Cleanup timer if the user leaves this screen or logs in
    return () => clearInterval(intervalId);
  }, [waitingForConfirmation, email, password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // Send the email link to a confirmation-only screen
            emailRedirectTo: `${window.location.origin}/?confirmed=true`,
          },
        });
        if (signUpError) throw signUpError;

        if (data?.session) {
          // If email confirmation is disabled in Supabase, user is already signed in
          setMessage('Account created! Redirecting to your dashboard...');
        } else {
          // Switch this page to the waiting screen that polls for confirmation
          setWaitingForConfirmation(true);
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Waiting Screen (shown on the original device after signing up)
  if (waitingForConfirmation) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Mail className="w-6 h-6 text-blue-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">Check your email</h1>
            <p className="text-sm text-slate-400">
              We sent a confirmation link to{' '}
              <span className="text-white font-medium">{email}</span>.
            </p>
            <p className="text-xs text-slate-500">
              Tap the link from any device—this page will automatically redirect you to your
              dashboard as soon as it&apos;s confirmed.
            </p>
          </div>

          <div className="py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 inline-flex items-center gap-2.5 text-sm text-blue-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Waiting for email confirmation...</span>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setWaitingForConfirmation(false);
                setError('');
                setMessage('');
              }}
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-blue-600/20 border border-blue-500/30 rounded-xl">
            <Tag className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Best Deal Finder</h1>
            <p className="text-sm text-slate-400">
              {isSignUp
                ? 'Create a free account (track up to 2 products)'
                : 'Sign in to your price tracker'}
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Message */}
        {message && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSignUp ? 'Create Free Account' : 'Sign In'}
          </button>
        </form>

        {/* Toggle Sign In / Sign Up */}
        <div className="mt-6 text-center text-sm text-slate-400">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
              setMessage('');
            }}
            className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
          >
            {isSignUp ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}