import { useEffect, useState } from 'react';
import { Eye, EyeOff, MailCheck, ShieldCheck } from 'lucide-react';
import { Link, useRouter } from './RouterLink.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { Button, Input, useToast } from './ui/index.tsx';
import { getFriendlyAuthError, pickText } from '../lib/i18nHelpers.ts';
import { getPasswordStrength } from '../lib/workspaces.ts';

type Mode = 'login' | 'register' | 'forgot' | 'verify';

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage({ mode }: { mode: Mode }) {
  const { t, lang } = useI18n();
  const { showToast } = useToast();
  const {
    signInGoogle,
    signInEmail,
    registerEmail,
    resetPassword,
    resendVerification,
    refreshProfile,
    firebaseUser,
    authReady,
    defaultWorkspace,
  } = useAuth();
  const { navigate } = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingRedirect, setPendingRedirect] = useState(false);

  // Redirect once AuthContext resolves the user's real role/workspace
  useEffect(() => {
    if (pendingRedirect && authReady && firebaseUser) {
      setPendingRedirect(false);
      navigate(defaultWorkspace);
    }
  }, [pendingRedirect, authReady, firebaseUser, defaultWorkspace, navigate]);

  // Also redirect already signed-in users away from /login or /register
  useEffect(() => {
    if ((mode === 'login' || mode === 'register') && authReady && firebaseUser && !busy && !pendingRedirect) {
      navigate(defaultWorkspace);
    }
  }, [mode, authReady, firebaseUser, busy, pendingRedirect, defaultWorkspace, navigate]);

  const strength = getPasswordStrength(password);
  const strengthLabels = {
    weak: pickText(lang, { ru: 'Слабый', en: 'Weak', uz: 'Zaif' }),
    fair: pickText(lang, { ru: 'Средний', en: 'Fair', uz: "O‘rtacha" }),
    good: pickText(lang, { ru: 'Хороший', en: 'Good', uz: 'Yaxshi' }),
    strong: pickText(lang, { ru: 'Надёжный', en: 'Strong', uz: 'Kuchli' }),
  };
  const strengthColors = [
    'bg-[#FF416C]',
    'bg-[#FF416C]',
    'bg-amber-400',
    'bg-[#00F0FF]',
    'bg-[#00E5A0]',
  ];

  const handleAuthError = (err: unknown) => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (code) {
      // Safe developer diagnostic (code only, never passwords or tokens)
      console.warn('Auth operation failed with code:', code);
    }
    setError(getFriendlyAuthError(code, lang));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'register' && name.trim().length < 2) {
      setError(
        pickText(lang, {
          ru: 'Введите имя (минимум 2 символа).',
          en: 'Please enter your name (at least 2 characters).',
          uz: 'Ismingizni kiriting (kamida 2 ta belgi).',
        }),
      );
      return;
    }

    if ((mode === 'login' || mode === 'register' || mode === 'forgot') && !email.includes('@')) {
      setError(
        pickText(lang, {
          ru: 'Введите корректный адрес электронной почты.',
          en: 'Please enter a valid email address.',
          uz: 'To‘g‘ri email manzilini kiriting.',
        }),
      );
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
        setPendingRedirect(true);
      } else if (mode === 'register') {
        await registerEmail(name, email, password, lang);
        showToast(
          pickText(lang, {
            ru: 'Аккаунт создан! Письмо для подтверждения отправлено.',
            en: 'Account created! Verification email sent.',
            uz: 'Hisob yaratildi! Tasdiqlash xati yuborildi.',
          }),
          'success',
        );
        setPendingRedirect(true);
      } else if (mode === 'forgot') {
        await resetPassword(email);
        setNotice(
          pickText(lang, {
            ru: 'Если аккаунт существует, ссылка для восстановления пароля отправлена на почту.',
            en: 'If the account exists, a password recovery link has been sent.',
            uz: 'Agar hisob mavjud bo‘lsa, parolni tiklash havolasi emailga yuborildi.',
          }),
        );
      } else if (mode === 'verify') {
        if (!firebaseUser) {
          setError(
            pickText(lang, {
              ru: 'Сначала войдите в аккаунт, чтобы отправить письмо повторно.',
              en: 'Please sign in first to request a verification email.',
              uz: 'Xatni qayta yuborish uchun avval tizimga kiring.',
            }),
          );
          return;
        }
        await resendVerification();
        setNotice(
          pickText(lang, {
            ru: 'Письмо с подтверждением отправлено. Проверьте «Входящие» и «Спам».',
            en: 'Verification email sent. Check your inbox and spam folder.',
            uz: 'Tasdiqlash xati yuborildi. Pochta va Spam papkasini tekshiring.',
          }),
        );
      }
    } catch (err) {
      handleAuthError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInGoogle();
      setPendingRedirect(true);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === 'login'
      ? t.auth.loginTitle
      : mode === 'register'
        ? t.auth.registerTitle
        : mode === 'forgot'
          ? t.auth.forgotTitle
          : t.auth.verifyTitle;

  const subtitle =
    mode === 'login'
      ? t.auth.loginSubtitle
      : mode === 'register'
        ? t.auth.registerSubtitle
        : mode === 'forgot'
          ? t.auth.forgotSubtitle
          : t.auth.verifySubtitle;

  return (
    <div className="min-h-[calc(100vh-11rem)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-1/4 w-72 h-72 rounded-full bg-[#FF008C]/10 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 w-72 h-72 rounded-full bg-[#00F0FF]/10 blur-[110px]"
      />

      <div className="relative z-10 w-full max-w-md neon-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF008C]" aria-hidden="true" />
            HackArena Auth
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-[#B9B5CC] leading-relaxed">{subtitle}</p>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <>
            <button
              type="button"
              disabled={busy || pendingRedirect}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#121020] hover:bg-[#1C1830] border border-[#8B5CF6]/35 hover:border-[#00F0FF]/60 rounded-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <GoogleLogo />
              <span>{t.auth.continueGoogle}</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-[#B9B5CC]/70">
              <div className="flex-1 h-px bg-white/10" />
              <span>{pickText(lang, { ru: 'или', en: 'or', uz: 'yoki' })}</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <Input
              label={t.auth.fullName}
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={pickText(lang, {
                ru: 'Азиз Каримов',
                en: 'Aziz Karimov',
                uz: 'Aziz Karimov',
              })}
            />
          )}

          {mode !== 'verify' && (
            <Input
              label={t.auth.email}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          )}

          {(mode === 'login' || mode === 'register') && (
            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#B9B5CC]">{t.auth.password}</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#0D0918] border border-[#8B5CF6]/25 focus:border-[#00F0FF]/70 rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35 transition-colors"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? pickText(lang, { ru: 'Скрыть пароль', en: 'Hide password', uz: 'Parolni yashirish' })
                        : pickText(lang, { ru: 'Показать пароль', en: 'Show password', uz: 'Parolni ko‘rsatish' })
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#B9B5CC] hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {mode === 'register' && password.length > 0 && (
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className={`h-1 rounded-full transition-colors ${
                          idx < strength.score ? strengthColors[strength.score] : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-[#B9B5CC] flex justify-between">
                    <span>
                      {pickText(lang, {
                        ru: 'Надёжность пароля',
                        en: 'Password strength',
                        uz: 'Parol murakkabligi',
                      })}
                    </span>
                    <span className="font-medium text-white">{strengthLabels[strength.labelKey]}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'verify' && (
            <div className="rounded-xl bg-[#0D0918] border border-[#00F0FF]/30 p-4 space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-[#00F0FF]">
                <MailCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[#B9B5CC] leading-relaxed">
                  {firebaseUser ? (
                    <>
                      {pickText(lang, {
                        ru: 'Текущий аккаунт:',
                        en: 'Signed in as:',
                        uz: 'Joriy hisob:',
                      })}{' '}
                      <span className="text-white font-medium">{firebaseUser.email}</span> (
                      <span className={firebaseUser.emailVerified ? 'text-[#00E5A0]' : 'text-[#FF008C]'}>
                        {firebaseUser.emailVerified
                          ? pickText(lang, { ru: 'подтверждён', en: 'verified', uz: 'tasdiqlangan' })
                          : pickText(lang, {
                              ru: 'ожидает подтверждения',
                              en: 'pending verification',
                              uz: 'tasdiqlash kutilmoqda',
                            })}
                      </span>
                      )
                    </>
                  ) : (
                    pickText(lang, {
                      ru: 'Войдите в аккаунт, чтобы запросить повторное письмо подтверждения.',
                      en: 'Sign in first to request a verification email.',
                      uz: 'Tasdiqlash xatini olish uchun avval tizimga kiring.',
                    })
                  )}
                </div>
              </div>
              {firebaseUser && !firebaseUser.emailVerified && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await refreshProfile();
                    showToast(
                      pickText(lang, {
                        ru: 'Статус подтверждения обновлён.',
                        en: 'Verification status refreshed.',
                        uz: 'Tasdiqlash holati yangilandi.',
                      }),
                      'info',
                    );
                  }}
                >
                  {pickText(lang, {
                    ru: 'Я подтвердил(а) почту — обновить',
                    en: 'I verified — refresh status',
                    uz: 'Tasdiqladim — yangilash',
                  })}
                </Button>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="text-xs text-[#FF416C] bg-[#FF416C]/10 border border-[#FF416C]/35 rounded-lg px-3.5 py-2.5 leading-relaxed"
            >
              {error}
            </div>
          )}
          {notice && (
            <div className="text-xs text-[#00E5A0] bg-[#00E5A0]/10 border border-[#00E5A0]/35 rounded-lg px-3.5 py-2.5 leading-relaxed">
              {notice}
            </div>
          )}

          <Button type="submit" loading={busy || pendingRedirect} className="w-full" size="md">
            {mode === 'login'
              ? t.auth.submitLogin
              : mode === 'register'
                ? t.auth.submitRegister
                : mode === 'forgot'
                  ? t.auth.submitReset
                  : t.auth.resendVerification}
          </Button>
        </form>

        <div className="pt-3 border-t border-white/10 text-xs text-[#B9B5CC] flex items-center justify-between gap-2 flex-wrap">
          {mode === 'login' && (
            <>
              <Link to="/forgot-password" className="hover:text-white transition-colors">
                {t.auth.forgotLink}
              </Link>
              <Link to="/register" className="text-[#00F0FF] hover:underline font-medium">
                {t.auth.noAccount}
              </Link>
            </>
          )}
          {mode === 'register' && (
            <Link to="/login" className="text-[#00F0FF] hover:underline font-medium">
              {t.auth.hasAccount}
            </Link>
          )}
          {(mode === 'forgot' || mode === 'verify') && (
            <Link to="/login" className="text-[#00F0FF] hover:underline font-medium">
              {t.auth.submitLogin}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
