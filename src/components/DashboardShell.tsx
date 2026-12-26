import { useState, type ReactNode } from 'react';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { Link, useRouter } from './RouterLink.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { LANGUAGE_LABELS } from '../i18n/translations.ts';
import { BrandLogo } from './Layout.tsx';
import { getRoleLabel, pickText } from '../lib/i18nHelpers.ts';
import type { LanguageCode } from '../types/hackarena.ts';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon?: ReactNode;
}

interface DashboardShellProps {
  workspaceTitle: string;
  breadcrumb: string;
  navItems: SidebarNavItem[];
  headerActions?: ReactNode;
  children: ReactNode;
}

const LANGS: LanguageCode[] = ['ru', 'uz', 'en'];

export function DashboardShell({
  workspaceTitle,
  breadcrumb,
  navItems,
  headerActions,
  children,
}: DashboardShellProps) {
  const { path, navigate } = useRouter();
  const { t, lang, setLang } = useI18n();
  const { firebaseUser, profile, workspaces, signOutUser } = useAuth();
  const { notifications } = useData();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unreadCount = firebaseUser
    ? notifications.filter((n) => n.userId === firebaseUser.uid && !n.read).length
    : 0;

  const switcherLinks = [
    { to: '/dashboard', label: t.nav.dashboard },
    { to: '/organizer', label: t.nav.organizerPortal },
    { to: '/judge', label: t.nav.judgePortal },
    { to: '/admin', label: t.nav.adminPanel },
  ].filter((link) => workspaces.includes(link.to));

  const switcher =
    switcherLinks.length > 1 ? (
      <div className="px-4 py-3.5 border-b border-[#8B5CF6]/20 space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#B9B5CC]">
          {pickText(lang, { ru: 'Кабинеты', en: 'Workspaces', uz: 'Kabinetlar' })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {switcherLinks.map((sw) => {
            const active = path === sw.to || path.startsWith(`${sw.to}/`);
            return (
              <Link
                key={sw.to}
                to={sw.to}
                onClick={() => setSidebarOpen(false)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                  active
                    ? 'bg-[#FF008C]/20 text-white border border-[#FF008C]/55'
                    : 'text-[#B9B5CC] hover:text-white bg-[#121020] border border-white/5'
                }`}
              >
                {sw.label}
              </Link>
            );
          })}
        </div>
      </div>
    ) : null;

  const userCard = (
    <div className="p-4 border-t border-[#8B5CF6]/20 space-y-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {profile?.photoURL ? (
          <img src={profile.photoURL} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
        ) : (
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF008C] to-[#8B5CF6] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {(profile?.displayName || firebaseUser?.email || 'U').slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-white truncate">
            {profile?.displayName || firebaseUser?.email || '—'}
          </div>
          <div className="text-[10px] font-mono text-[#00F0FF] truncate">
            {getRoleLabel(profile?.role, lang)}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={async () => {
          setSidebarOpen(false);
          await signOutUser();
          navigate('/');
        }}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#FF416C] bg-[#FF416C]/10 hover:bg-[#FF416C]/20 border border-[#FF416C]/35 rounded-lg transition-colors cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
        {t.nav.signOut}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07050F] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#0D0918] border-r border-[#8B5CF6]/20 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-[#8B5CF6]/20">
          <BrandLogo />
        </div>

        {switcher}

        <nav aria-label={`${workspaceTitle} navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap truncate ${
                  active
                    ? 'bg-gradient-to-r from-[#FF008C]/20 to-[#8B5CF6]/15 text-white border-l-2 border-[#FF008C]'
                    : 'text-[#B9B5CC] hover:text-white hover:bg-white/5 border-l-2 border-transparent'
                }`}
              >
                {item.icon && <span className={active ? 'text-[#00F0FF]' : 'text-[#B9B5CC]/80'}>{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {userCard}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] bg-[#0D0918] border-r border-[#8B5CF6]/30 flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#8B5CF6]/20">
              <BrandLogo onClick={() => setSidebarOpen(false)} />
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-[#B9B5CC] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {switcher}
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const active = path === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-[#FF008C]/20 text-white border-l-2 border-[#FF008C]'
                        : 'text-[#B9B5CC] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {item.icon && <span className={active ? 'text-[#00F0FF]' : 'text-[#B9B5CC]/80'}>{item.icon}</span>}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="px-4 py-2 border-t border-[#8B5CF6]/15 flex items-center gap-1">
              {LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    lang === code ? 'bg-[#FF008C] text-white' : 'text-[#B9B5CC] bg-[#121020]'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
            {userCard}
          </div>
          <button
            type="button"
            aria-label="Close sidebar backdrop"
            className="flex-1 bg-[#07050F]/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-[#8B5CF6]/20 bg-[#07050F]/85 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#B9B5CC] hover:text-white bg-[#121020] border border-[#8B5CF6]/30 rounded-lg cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm font-medium text-[#B9B5CC] truncate">
              <span>{workspaceTitle}</span>
              <span className="mx-2 text-[#8B5CF6]/60">/</span>
              <span className="text-white font-semibold">{breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}
            <Link
              to="/dashboard/notifications"
              aria-label={t.dashboard.notifications}
              className="relative p-2 rounded-lg bg-[#0D0918] border border-[#8B5CF6]/25 hover:border-[#00F0FF]/60 text-[#B9B5CC] hover:text-white transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF008C] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="hidden sm:flex items-center bg-[#0D0918] border border-[#8B5CF6]/25 rounded-lg p-0.5">
              {LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                    lang === code ? 'bg-[#FF008C] text-white' : 'text-[#B9B5CC] hover:text-white'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
