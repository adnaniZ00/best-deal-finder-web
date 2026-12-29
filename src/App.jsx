import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { LogOut, ShieldCheck, User, Loader2, Tag, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Detect if this tab was opened from the email confirmation link (/confirmed)
  const [isConfirmationTab] = useState(() => {
    return window.location.pathname.replace(/\/+$/, '') === '/confirmed';
  });

  // 1. Handle email confirmation callback + listen for login/logout events
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const authCode = urlParams.get('code');

      if (authCode) {
        await supabase.auth.exchangeCodeForSession(authCode);
      }

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();

      // If this is the confirmation-only tab, sign out locally so this device
      // stays on the confirmation screen without affecting the original device
      if (isConfirmationTab && currentSession) {
        await supabase.auth.signOut({ scope: 'local' });
        if (isMounted) {
          setSession(null);
          setLoading(false);
        }
        return;
      }

      if (isMounted) {
        setSession(currentSession);
        setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!isMounted || isConfirmationTab) return;
      setSession(newSession);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [isConfirmationTab]);

  // 2. Whenever the logged-in user changes, fetch their role from public.profiles
  useEffect(() => {
    if (!session?.user || isConfirmationTab) {
      setProfile(null);
      return;
    }

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('email, role')
        .eq('id', session.user.id)
        .single();

      if (!error && data) {
        setProfile(data);
      }
    };

    fetchProfile();
  }, [session, isConfirmationTab]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // Confirmation-only screen (shown on the device/tab where the email link was tapped)
  if (isConfirmationTab) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Email Confirmed!</h1>
          <p className="text-sm text-slate-400">
            Your account is verified. You can close this tab now—your original device will
            automatically open your dashboard in a moment.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
        <span>Loading session...</span>
      </div>
    );
  }

  // Not logged in -> show Login / Signup screen
  if (!session) {
    return <Auth />;
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-blue-600/20 border border-blue-500/30 rounded-lg">
              <Tag className="w-4 h-4 text-blue-400" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">Best Deal Finder</h1>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
                isAdmin
                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
              {isAdmin ? 'Admin (Unlimited)' : 'Free Tier (Max 2)'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400 hidden sm:inline">
              {profile?.email || session.user.email}
            </span>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Dashboard session={session} profile={profile} />
      </main>
    </div>
  );
}