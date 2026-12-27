import { useState, type ReactNode } from 'react';
import { Bell, ChevronDown, LogOut, Menu, Shield, Trophy, User, X } from 'lucide-react';
import { Link, useRouter } from './RouterLink.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { LANGUAGE_LABELS } from '../i18n/translations.ts';
import { Dropdown } from './ui/index.tsx';
import { pickText } from '../lib/i18nHelpers.ts';
import type { LanguageCode } from '../types/hackarena.ts';

const LANGS: LanguageCode[] = ['ru', 'uz', 'en'];

export function BrandLogo({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className="neon-logo text-lg sm:text-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] rounded"
    >
      <span className="neon-logo-bars" aria-hidden="true">
        <i />
        <i />
      </span>
      <span>HackArena</span>
    </Link>
  );
}

export function AppHeader() {
  const { t, lang, setLang } = useI18n();
  const { firebaseUser, profile, workspaces, signOutUser } = useAuth();
  const { notifications, markNotificationRead } = useData();
  const { path, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: pickText(lang, { ru: 'Главная', en: 'Home', uz: 'Bosh sahifa' }) },
    { to: '/hackathons', label: t.nav.hackathons },
    { to: '/volunteering', label: pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' }) },
    { to: '/categories', label: t.nav.categories },
    { to: '/teams', label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }) },
    { to: '/leaderboard', label: t.nav.leaderboard },
    { to: '/organizers', label: t.nav.organizers },
    { to: '/pricing', label: t.nav.pricing },
  ];

  const myNotifications = firebaseUser
    ? notifications.filter((n) => n.userId === firebaseUser.uid).slice(0, 6)
    : [];
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const initials = (profile?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'U')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full bg-[#07050F]/82 backdrop-blur-md border-b border-[#8B5CF6]/20">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <BrandLogo />

        {/* Center Navigation (desktop) */}
        <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-5">
          {navItems.map((item) => {
            const active =
              item.to === '/'
                ? path === '/'
                : path === item.to || path.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors relative py-1 ${
                  active ? 'text-white' : 'text-[#B9B5CC] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#00F0FF] to-[#FF008C]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center bg-[#0D0918] border border-[#8B5CF6]/25 rounded-lg p-0.5"
          >
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === code
                    ? 'bg-[#FF008C] text-white'
                    : 'text-[#B9B5CC] hover:text-white'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>

          {firebaseUser ? (
            <>
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label={t.dashboard.notifications}
                    className="relative p-2 rounded-lg bg-[#0D0918] border border-[#8B5CF6]/25 hover:border-[#00F0FF]/60 text-[#B9B5CC] hover:text-white transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF008C] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                }
              >
                {(close) => (
                  <div className="w-72 sm:w-80 p-2 space-y-1">
                    <div className="px-2.5 py-1.5 text-xs font-semibold text-white border-b border-white/10">
                      {t.dashboard.notifications}
                    </div>
                    {myNotifications.length === 0 ? (
                      <p className="px-2.5 py-4 text-xs text-[#B9B5CC] text-center">
                        {pickText(lang, {
                          ru: 'Новых уведомлений нет',
                          en: 'No notifications yet',
                          uz: 'Yangi bildirishnomalar yo‘q',
                        })}
                      </p>
                    ) : (
                      myNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.read) void markNotificationRead(n.id);
                            close();
                            navigate('/dashboard/notifications');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/5 transition-colors space-y-0.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-medium truncate ${n.read ? 'text-[#B9B5CC]' : 'text-white'}`}>
                              {n.title}
                            </span>
                            {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[#B9B5CC]/80 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </Dropdown>

              <Dropdown
                trigger={
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-lg bg-[#0D0918] border border-[#8B5CF6]/30 hover:border-[#00F0FF]/60 transition-colors cursor-pointer"
                  >
                    {profile?.photoURL ? (
                      <img
                        src={profile.photoURL}
                        alt=""
                        className="w-7 h-7 rounded-md object-cover"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#FF008C] to-[#8B5CF6] text-white text-[11px] font-bold flex items-center justify-center">
                        {initials}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-white max-w-[110px] truncate">
                      {profile?.displayName || t.nav.dashboard}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#B9B5CC]" />
                  </button>
                }
              >
                {(close) => (
                  <div className="p-1.5 space-y-0.5 text-xs">
                    {workspaces.includes('/dashboard') && (
                      <Link
                        to="/dashboard"
                        onClick={close}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#B9B5CC] hover:text-white hover:bg-white/5"
                      >
                        <User className="w-3.5 h-3.5 text-[#00F0FF]" />
                        {t.nav.dashboard}
                      </Link>
                    )}
                    {workspaces.includes('/organizer') && (
                      <Link
                        to="/organizer"
                        onClick={close}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#B9B5CC] hover:text-white hover:bg-white/5"
                      >
                        <Trophy className="w-3.5 h-3.5 text-[#FF008C]" />
                        {t.nav.organizerPortal}
                      </Link>
                    )}
                    {workspaces.includes('/judge') && (
                      <Link
                        to="/judge"
                        onClick={close}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#B9B5CC] hover:text-white hover:bg-white/5"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#8B5CF6]" />
                        {t.nav.judgePortal}
                      </Link>
                    )}
                    {workspaces.includes('/admin') && (
                      <Link
                        to="/admin"
                        onClick={close}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#B9B5CC] hover:text-white hover:bg-white/5"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#00F0FF]" />
                        {t.nav.adminPanel}
                      </Link>
                    )}
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={async () => {
                        close();
                        await signOutUser();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#FF416C] hover:bg-[#FF416C]/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {t.nav.signOut}
                    </button>
                  </div>
                )}
              </Dropdown>
            </>
          ) : (
            <Link
              to="/login"
              className="neon-btn-primary px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
            >
              {t.nav.signIn}
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="xl:hidden p-2 text-[#B9B5CC] hover:text-white rounded-lg border border-[#8B5CF6]/30 bg-[#0D0918] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#8B5CF6]/20 bg-[#0D0918]/98 backdrop-blur-lg px-4 py-4 space-y-4">
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {navItems.map((item) => {
              const active =
                item.to === '/'
                  ? path === '/'
                  : path === item.to || path.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 text-sm font-medium rounded-lg ${
                    active
                      ? 'bg-[#FF008C]/15 text-white border border-[#FF008C]/40'
                      : 'text-[#B9B5CC] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {firebaseUser && (
            <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
              {workspaces.includes('/dashboard') && (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#121020] border border-[#00F0FF]/40 text-[#00F0FF]"
                >
                  {t.nav.dashboard}
                </Link>
              )}
              {workspaces.includes('/organizer') && (
                <Link
                  to="/organizer"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#121020] border border-[#FF008C]/40 text-[#FF008C]"
                >
                  {t.nav.organizerPortal}
                </Link>
              )}
              {workspaces.includes('/judge') && (
                <Link
                  to="/judge"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#121020] border border-[#8B5CF6]/40 text-[#C4B5FD]"
                >
                  {t.nav.judgePortal}
                </Link>
              )}
              {workspaces.includes('/admin') && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#121020] border border-[#00E5A0]/40 text-[#00E5A0]"
                >
                  {t.nav.adminPanel}
                </Link>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-1 bg-[#121020] border border-[#8B5CF6]/25 rounded-lg p-0.5">
              {LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    lang === code ? 'bg-[#FF008C] text-white' : 'text-[#B9B5CC]'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
            {firebaseUser ? (
              <button
                type="button"
                onClick={async () => {
                  setMobileOpen(false);
                  await signOutUser();
                  navigate('/');
                }}
                className="px-4 py-2 text-xs font-semibold text-[#FF416C] bg-[#FF416C]/10 border border-[#FF416C]/35 rounded-lg cursor-pointer"
              >
                {t.nav.signOut}
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="neon-btn-primary px-4 py-2 text-xs font-semibold rounded-lg"
              >
                {t.nav.signIn}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function AppFooter() {
  const { workspaces } = useAuth();
  const { t, lang } = useI18n();
  return (
    <footer className="border-t border-[#8B5CF6]/20 bg-[#07050F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-sm text-[#B9B5CC] max-w-xs leading-relaxed">
              {pickText(lang, {
                ru: 'Международная платформа хакатонов для разработчиков, команд, жюри и организаторов.',
                en: 'International hackathon platform for developers, teams, judges, and organizers.',
                uz: 'Dasturchilar, jamoalar, hakamlar va tashkilotchilar uchun xalqaro xakaton platformasi.',
              })}
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              {pickText(lang, { ru: 'Платформа', en: 'Platform', uz: 'Platforma' })}
            </h3>
            <div className="flex flex-col space-y-2 text-sm text-[#B9B5CC]">
              <Link to="/hackathons" className="hover:text-[#00F0FF] transition-colors">
                {t.nav.hackathons}
              </Link>
              <Link to="/volunteering" className="hover:text-[#00E5A0] transition-colors">
                {pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' })}
              </Link>
              <Link to="/categories" className="hover:text-[#00F0FF] transition-colors">
                {t.nav.categories}
              </Link>
              <Link to="/teams" className="hover:text-[#00F0FF] transition-colors">
                {pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' })}
              </Link>
              <Link to="/leaderboard" className="hover:text-[#00F0FF] transition-colors">
                {t.nav.leaderboard}
              </Link>
              <Link to="/pricing" className="hover:text-[#00F0FF] transition-colors">
                {t.nav.pricing}
              </Link>
              <Link to="/verify" className="hover:text-[#00F0FF] transition-colors">
                {pickText(lang, {
                  ru: 'Проверить сертификат',
                  en: 'Verify Certificate',
                  uz: 'Sertifikatni tekshirish',
                })}
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              {pickText(lang, { ru: 'Кабинет', en: 'Workspace', uz: 'Kabinet' })}
            </h3>
            <div className="flex flex-col space-y-2 text-sm text-[#B9B5CC]">
              {!workspaces.length && (
                <>
                  <Link to="/login" className="hover:text-[#00F0FF] transition-colors">
                    {t.nav.signIn}
                  </Link>
                  <Link to="/register" className="hover:text-[#00F0FF] transition-colors">
                    {t.auth.submitRegister}
                  </Link>
                </>
              )}
              {workspaces.includes('/dashboard') && (
                <Link to="/dashboard" className="hover:text-[#00F0FF] transition-colors">
                  {t.nav.dashboard}
                </Link>
              )}
              {workspaces.includes('/organizer') && (
                <Link to="/organizer" className="hover:text-[#00F0FF] transition-colors">
                  {t.nav.organizerPortal}
                </Link>
              )}
              {workspaces.includes('/judge') && (
                <Link to="/judge" className="hover:text-[#00F0FF] transition-colors">
                  {t.nav.judgePortal}
                </Link>
              )}
              {workspaces.includes('/admin') && (
                <Link to="/admin" className="hover:text-[#00F0FF] transition-colors">
                  {t.nav.adminPanel}
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              {pickText(lang, { ru: 'Документы', en: 'Legal', uz: 'Hujjatlar' })}
            </h3>
            <div className="flex flex-col space-y-2 text-sm text-[#B9B5CC]">
              <Link to="/about" className="hover:text-[#00F0FF] transition-colors">
                {t.nav.about}
              </Link>
              <Link to="/terms" className="hover:text-[#00F0FF] transition-colors">
                {t.common.terms}
              </Link>
              <Link to="/privacy" className="hover:text-[#00F0FF] transition-colors">
                {t.common.privacy}
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B9B5CC]/70">
          <span>
            © {new Date().getUTCFullYear()} {t.common.copyright}
          </span>
          <span className="font-mono">UZS · USD · EUR · RU / UZ / EN</span>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#07050F] text-white">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <AppFooter />
    </div>
  );
}
