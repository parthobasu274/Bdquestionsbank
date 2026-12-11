import React, { useState } from 'react';
import { CheckCircle2, LogIn, LogOut, Mail, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthMode = 'signin' | 'signup' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const {
    user,
    profile,
    role,
    isAdmin,
    isEmailVerified,
    authBusy,
    authError,
    clearAuthError,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  if (!open) return null;

  const switchMode = (nextMode: AuthMode) => {
    clearAuthError();
    setInfoNotice('');
    setMode(nextMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoNotice('');
    clearAuthError();

    if (mode === 'signin') {
      const ok = await signInWithEmail(email, password);
      if (ok) onClose();
    } else if (mode === 'signup') {
      const ok = await signUpWithEmail(displayName, email, password);
      if (ok) {
        setInfoNotice('অ্যাকাউন্ট তৈরি হয়েছে। আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে।');
      }
    } else {
      const ok = await sendPasswordReset(email);
      if (ok) {
        setInfoNotice('পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স/স্প্যাম ফোল্ডার দেখুন।');
      }
    }
  };

  const handleGoogleLogin = async () => {
    setInfoNotice('');
    clearAuthError();
    const ok = await signInWithGoogle();
    if (ok) onClose();
  };

  const handleResendVerify = async () => {
    setInfoNotice('');
    const ok = await resendVerificationEmail();
    if (ok) {
      setInfoNotice('ভেরিফিকেশন ইমেইল পুনরায় পাঠানো হয়েছে।');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <h2
            id="auth-modal-title"
            className="font-display text-lg font-bold text-neutral-900 dark:text-white"
          >
            {user ? 'অ্যাকাউন্ট ও প্রোফাইল' : 'প্রস্তুতি কোষ অ্যাকাউন্ট'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {authError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200">
              {authError}
            </div>
          )}

          {infoNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
              {infoNotice}
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-base text-neutral-900 dark:text-white">
                    {profile?.displayName || user.displayName || 'শিক্ষার্থী'}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                    <span>{role === 'admin' ? 'অ্যাডমিন' : 'শিক্ষার্থী'}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 break-all">
                  {user.email}
                </p>
                <div className="pt-1 flex items-center gap-2 text-xs">
                  {isEmailVerified ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>ইমেইল যাচাইকৃত</span>
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-amber-700 dark:text-amber-300">
                      <span>ইমেইল এখনো যাচাই করা হয়নি</span>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={handleResendVerify}
                        className="underline font-semibold cursor-pointer"
                      >
                        লিংক পাঠান
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    onClose();
                  }}
                  className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-red-700 hover:bg-red-800 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>সাইন আউট</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Google Sign-In */}
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleLogin}
                className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0F1714] hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-900 dark:text-white flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>গুগল (Google) দিয়ে প্রবেশ করুন</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
                <span className="px-3 text-xs text-neutral-400">অথবা ইমেইল ব্যবহার করুন</span>
                <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      আপনার নাম
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="যেমন: তানভীর আহমেদ"
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    ইমেইল ঠিকানা
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={200}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      পাসওয়ার্ড
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {mode === 'reset' ? <Mail className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                  <span>
                    {mode === 'signin'
                      ? 'সাইন ইন করুন'
                      : mode === 'signup'
                        ? 'নতুন অ্যাকাউন্ট খুলুন'
                        : 'রিসেট লিংক পাঠান'}
                  </span>
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-neutral-600 dark:text-neutral-400">
                {mode === 'signin' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-emerald-800 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                    >
                      নতুন অ্যাকাউন্ট তৈরি করুন
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="hover:underline cursor-pointer"
                    >
                      পাসওয়ার্ড ভুলে গেছেন?
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-emerald-800 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                  >
                    ইতিমধ্যে অ্যাকাউন্ট আছে? সাইন ইন করুন
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
