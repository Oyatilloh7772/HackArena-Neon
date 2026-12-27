import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  FolderGit2,
  Heart,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Send,
  Settings,
  Trash2,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from './DashboardShell.tsx';
import { UserCertificatesSection } from './UserCertificatesSection.tsx';
import { Link } from './RouterLink.tsx';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Input,
  Select,
  Textarea,
  useToast,
} from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { formatMoney } from '../lib/pricing.ts';
import { isValidHttpUrl } from '../lib/workspaces.ts';
import {
  formatShortDate,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  getRoleLabel,
  getSubmissionStatusLabel,
  pickText,
} from '../lib/i18nHelpers.ts';
import { computeVerifiedVolunteerTotals } from '../lib/volunteering.ts';
import type { LanguageCode, PublicProfileSettings, SubmissionRecord, TeamRecord } from '../types/hackarena.ts';

export function UserDashboard({ subPath }: { subPath: string }) {
  const { t, lang, setLang } = useI18n();
  const {
    firebaseUser,
    profile,
    profileError,
    updateUserProfile,
    resendVerification,
    refreshProfile,
  } = useAuth();
  const {
    hackathons,
    registrations: allRegistrations,
    payments: allPayments,
    teams: allTeams,
    submissions: allSubmissions,
    notifications: allNotifications,
    waitlists: allWaitlists,
    favorites,
    toggleFavorite,
    markNotificationRead,
    createTeam,
    joinTeamByCode,
    leaveTeam,
    removeTeamMember,
    transferTeamLeadership,
    getTeamMessages,
    sendTeamMessage,
    createSubmission,
    updateSubmission,
  } = useData();
  const { showToast } = useToast();

  const uid = firebaseUser?.uid || '';
  const registrations = useMemo(
    () => allRegistrations.filter((r) => r.userId === uid),
    [allRegistrations, uid],
  );
  const payments = useMemo(
    () => allPayments.filter((p) => p.userId === uid),
    [allPayments, uid],
  );
  const teams = useMemo(
    () => allTeams.filter((team) => team.memberIds.includes(uid)),
    [allTeams, uid],
  );
  const mySubmissions = useMemo(
    () =>
      allSubmissions.filter(
        (s) => s.authorId === uid || teams.some((team) => team.id === s.teamId),
      ),
    [allSubmissions, uid, teams],
  );
  const notifications = useMemo(
    () => allNotifications.filter((n) => n.userId === uid || n.userId === 'all'),
    [allNotifications, uid],
  );
  const myWaitlists = useMemo(
    () => allWaitlists.filter((w) => w.userId === uid && (w.status === 'WAITING' || w.status === 'NOTIFIED')),
    [allWaitlists, uid],
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  const favoriteHackathons = useMemo(
    () => hackathons.filter((h) => favorites.includes(h.id)),
    [hackathons, favorites],
  );
  const upcomingHackathons = useMemo(
    () =>
      hackathons
        .filter((h) => h.status === 'REGISTRATION_OPEN' || h.status === 'PUBLISHED')
        .slice(0, 3),
    [hackathons],
  );
  const leaderboard = useMemo(
    () =>
      [...allSubmissions]
        .filter((s) => s.averageScore > 0)
        .sort((a, b) => b.averageScore - a.averageScore)
        .slice(0, 20),
    [allSubmissions],
  );

  // Real participation chart computed strictly from user's own registrations
  const activityChartData = useMemo(() => {
    const counts = new Map<string, number>();
    registrations.forEach((r) => {
      const dateStr = r.createdAt || '';
      const ts = Date.parse(dateStr);
      if (Number.isNaN(ts)) return;
      const d = new Date(ts);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));
  }, [registrations]);

  const section = subPath || 'overview';

  const navItems: SidebarNavItem[] = [
    { to: '/dashboard', label: pickText(lang, { ru: 'Обзор', en: 'Overview', uz: 'Umumiy' }), icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/dashboard/profile', label: pickText(lang, { ru: 'Мой профиль', en: 'My Profile', uz: 'Profilim' }), icon: <User className="w-4 h-4" /> },
    { to: '/dashboard/hackathons', label: pickText(lang, { ru: 'Мои хакатоны', en: 'My Hackathons', uz: 'Xakatonlarim' }), icon: <Calendar className="w-4 h-4" /> },
    { to: '/dashboard/volunteering', label: pickText(lang, { ru: 'Моё волонтёрство', en: 'My Volunteering', uz: 'Volontyorligim' }), icon: <HeartHandshake className="w-4 h-4" /> },
    { to: '/dashboard/certificates', label: pickText(lang, { ru: 'Мои сертификаты', en: 'My Certificates', uz: 'Sertifikatlarim' }), icon: <Award className="w-4 h-4" /> },
    { to: '/dashboard/teams', label: pickText(lang, { ru: 'Мои команды', en: 'My Teams', uz: 'Jamoalarim' }), icon: <Users className="w-4 h-4" /> },
    { to: '/dashboard/projects', label: pickText(lang, { ru: 'Мои проекты', en: 'My Projects', uz: 'Loyihalarim' }), icon: <FolderGit2 className="w-4 h-4" /> },
    { to: '/dashboard/favorites', label: pickText(lang, { ru: 'Избранное', en: 'Favorites', uz: 'Sevimlilar' }), icon: <Heart className="w-4 h-4" /> },
    { to: '/dashboard/achievements', label: pickText(lang, { ru: 'Достижения', en: 'Achievements', uz: 'Yutuqlar' }), icon: <Trophy className="w-4 h-4" /> },
    { to: '/dashboard/leaderboard', label: pickText(lang, { ru: 'Рейтинг', en: 'Leaderboard', uz: 'Reyting' }), icon: <Trophy className="w-4 h-4" /> },
    { to: '/dashboard/payments', label: pickText(lang, { ru: 'Платежи', en: 'Payments', uz: "To‘lovlar" }), icon: <CreditCard className="w-4 h-4" /> },
    { to: '/dashboard/invoices', label: pickText(lang, { ru: 'Счета', en: 'Invoices', uz: 'Hisob-fakturalar' }), icon: <FileText className="w-4 h-4" /> },
    { to: '/dashboard/notifications', label: pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' }), icon: <Bell className="w-4 h-4" /> },
    { to: '/dashboard/settings', label: pickText(lang, { ru: 'Настройки', en: 'Settings', uz: 'Sozlamalar' }), icon: <Settings className="w-4 h-4" /> },
  ];

  const volunteerRegs = useMemo(
    () =>
      registrations.filter((r) => {
        if (r.eventType === 'VOLUNTEERING') return true;
        return hackathons.find((h) => h.id === r.hackathonId)?.eventType === 'VOLUNTEERING';
      }),
    [registrations, hackathons],
  );
  const volunteerTotals = useMemo(
    () =>
      computeVerifiedVolunteerTotals(
        volunteerRegs.map((r) => ({ ...r, eventType: 'VOLUNTEERING' as const })),
      ),
    [volunteerRegs],
  );

  // --- Profile state ---
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [city, setCity] = useState(profile?.city || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [skillsInput, setSkillsInput] = useState((profile?.skills || []).join(', '));
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || '');
  const [telegram, setTelegram] = useState(profile?.telegram || '');
  const [linkedin, setLinkedin] = useState(profile?.linkedin || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [privacySettings, setPrivacySettings] = useState<PublicProfileSettings>({
    isPublic: true,
    showBio: true,
    showSkills: true,
    showLinks: true,
    showHackathons: true,
    showVolunteering: true,
    showHours: true,
    showCertificates: true,
    showProjects: true,
    showAchievements: true,
    ...(profile?.publicProfileSettings || {}),
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setPhotoURL(profile.photoURL || '');
    setUsername(profile.username || '');
    setCountry(profile.country || '');
    setCity(profile.city || '');
    setBio(profile.bio || '');
    setSkillsInput((profile.skills || []).join(', '));
    setGithubUrl(profile.githubUrl || '');
    setTelegram(profile.telegram || '');
    setLinkedin(profile.linkedin || '');
    setPortfolioUrl(profile.portfolioUrl || '');
    if (profile.publicProfileSettings) {
      setPrivacySettings((prev) => ({ ...prev, ...profile.publicProfileSettings }));
    }
  }, [profile]);

  // --- Team state ---
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [teamHackId, setTeamHackId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busyTeam, setBusyTeam] = useState(false);
  const [activeChatTeamId, setActiveChatTeamId] = useState('');
  const [chatText, setChatText] = useState('');
  const [leaveTarget, setLeaveTarget] = useState<TeamRecord | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{ team: TeamRecord; memberId: string } | null>(null);

  useEffect(() => {
    if (!teamHackId && hackathons[0]?.id) setTeamHackId(hackathons[0].id);
  }, [hackathons, teamHackId]);

  useEffect(() => {
    if (!activeChatTeamId && teams[0]?.id) setActiveChatTeamId(teams[0].id);
  }, [teams, activeChatTeamId]);

  // --- Submission state ---
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subSummary, setSubSummary] = useState('');
  const [subRepo, setSubRepo] = useState('');
  const [subDemo, setSubDemo] = useState('');
  const [subVideo, setSubVideo] = useState('');
  const [subDeck, setSubDeck] = useState('');
  const [subStack, setSubStack] = useState('TypeScript, React, Firebase');
  const [subHackId, setSubHackId] = useState('');
  const [subStatus, setSubStatus] = useState<'DRAFT' | 'SUBMITTED'>('SUBMITTED');
  const [savingSub, setSavingSub] = useState(false);

  useEffect(() => {
    if (!subHackId && hackathons[0]?.id) setSubHackId(hackathons[0].id);
  }, [hackathons, subHackId]);

  const resetSubmissionForm = () => {
    setEditingSubId(null);
    setSubTitle('');
    setSubSummary('');
    setSubRepo('');
    setSubDemo('');
    setSubVideo('');
    setSubDeck('');
    setSubStack('TypeScript, React, Firebase');
    setSubStatus('SUBMITTED');
  };

  const startEditSubmission = (s: SubmissionRecord) => {
    setEditingSubId(s.id);
    setSubTitle(s.title);
    setSubSummary(s.summary);
    setSubRepo(s.repoUrl || '');
    setSubDemo(s.demoUrl || '');
    setSubVideo(s.videoUrl || '');
    setSubDeck(s.deckUrl || '');
    setSubStack((s.techStack || []).join(', '));
    setSubHackId(s.hackathonId);
    setSubStatus(s.status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED');
  };

  // --- Settings verification state ---
  const [verifBusy, setVerifBusy] = useState(false);

  // Achievements computed strictly from real Firestore state
  const achievements = useMemo(
    () => [
      {
        id: 'ach-reg',
        title: pickText(lang, { ru: 'Первый шаг', en: 'First Step', uz: 'Birinchi qadam' }),
        desc: pickText(lang, { ru: 'Зарегистрируйтесь хотя бы на 1 хакатон', en: 'Register for at least 1 hackathon', uz: "Kamida 1 ta xakatonga ro‘yxatdan o‘ting" }),
        unlocked: registrations.length >= 1,
        progress: `${Math.min(registrations.length, 1)}/1`,
      },
      {
        id: 'ach-team',
        title: pickText(lang, { ru: 'Командный игрок', en: 'Team Player', uz: 'Jamoa o‘yinchisi' }),
        desc: pickText(lang, { ru: 'Создайте или вступите в команду', en: 'Create or join a team', uz: "Jamoa tuzing yoki jamoaga qo‘shiling" }),
        unlocked: teams.length >= 1,
        progress: `${Math.min(teams.length, 1)}/1`,
      },
      {
        id: 'ach-sub',
        title: pickText(lang, { ru: 'Создатель проектов', en: 'Project Builder', uz: 'Loyiha muallifi' }),
        desc: pickText(lang, { ru: 'Отправьте проект на проверку жюри', en: 'Submit a project for judging', uz: "Loyihani hakamlar baholashiga yuboring" }),
        unlocked: mySubmissions.some((s) => s.status !== 'DRAFT'),
        progress: `${Math.min(mySubmissions.filter((s) => s.status !== 'DRAFT').length, 1)}/1`,
      },
      {
        id: 'ach-profile',
        title: pickText(lang, { ru: 'Полный профиль', en: 'Complete Profile', uz: "To‘liq profil" }),
        desc: pickText(lang, { ru: 'Заполните имя, био, GitHub и навыки', en: 'Fill in name, bio, GitHub, and skills', uz: "Ism, bio, GitHub va ko‘nikmalarni to‘ldiring" }),
        unlocked: Boolean(profile?.displayName && profile?.bio && profile?.githubUrl && (profile?.skills?.length || 0) > 0),
        progress: `${[profile?.displayName, profile?.bio, profile?.githubUrl, (profile?.skills?.length || 0) > 0].filter(Boolean).length}/4`,
      },
      {
        id: 'ach-score',
        title: pickText(lang, { ru: 'Высокий балл', en: 'High Scorer', uz: 'Yuqori ball' }),
        desc: pickText(lang, { ru: 'Получите оценку 80+ за проект', en: 'Earn 80+ score on a submission', uz: "Loyiha uchun 80+ ball oling" }),
        unlocked: mySubmissions.some((s) => s.averageScore >= 80),
        progress: `${mySubmissions.some((s) => s.averageScore >= 80) ? 1 : 0}/1`,
      },
      {
        id: 'ach-vet',
        title: pickText(lang, { ru: 'Ветеран арены', en: 'Arena Veteran', uz: 'Arena faxriysi' }),
        desc: pickText(lang, { ru: 'Участвуйте в 3 и более хакатонах', en: 'Participate in 3 or more hackathons', uz: '3 yoki undan ortiq xakatonda qatnashing' }),
        unlocked: registrations.length >= 3,
        progress: `${Math.min(registrations.length, 3)}/3`,
      },
    ],
    [lang, registrations, teams, mySubmissions, profile],
  );

  const activeNav = navItems.find((n) => n.to === `/dashboard${subPath ? `/${subPath}` : ''}`);
  const activeTeam = teams.find((tm) => tm.id === activeChatTeamId) || teams[0];
  const chatMessages = activeTeam ? getTeamMessages(activeTeam.id) : [];

  return (
    <DashboardShell
      workspaceTitle={t.nav.dashboard}
      breadcrumb={activeNav?.label || pickText(lang, { ru: 'Обзор', en: 'Overview', uz: 'Umumiy' })}
      navItems={navItems}
      headerActions={
        <Link
          to="/hackathons"
          className="neon-btn-primary inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          {pickText(lang, { ru: 'Каталог', en: 'Browse', uz: 'Katalog' })}
        </Link>
      }
    >
      {profileError && (
        <div className="rounded-xl border border-[#FF416C]/45 bg-[#FF416C]/10 px-4 py-3 text-xs text-[#FF416C]">
          {pickText(lang, {
            ru: 'Не удалось синхронизировать профиль из базы данных. Попробуйте обновить страницу.',
            en: 'Could not sync your profile from Firestore. Please refresh the page.',
            uz: "Profilni Firestore bazasidan sinxronlab bo‘lmadi. Sahifani yangilang.",
          })}
        </div>
      )}

      {section === 'overview' && (
        <div className="space-y-6">
          <div className="neon-dashboard-banner rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#00F0FF]">
                /// {getRoleLabel(profile?.role, lang)}
              </div>
              <h1 className="font-display italic text-2xl sm:text-3xl font-extrabold text-white">
                {pickText(lang, { ru: 'Привет', en: 'Welcome back', uz: 'Salom' })},{' '}
                {profile?.displayName || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Hacker'}!
              </h1>
              <p className="text-sm text-[#B9B5CC]">
                {pickText(lang, {
                  ru: 'Управляйте регистрациями, командами и проектами в одном месте.',
                  en: 'Manage your registrations, teams, and submissions in one place.',
                  uz: 'Arizalar, jamoalar va loyihalaringizni bir joyda boshqaring.',
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                to="/hackathons"
                className="neon-btn-primary inline-flex items-center px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg"
              >
                {t.hero.primaryCta}
              </Link>
              <Link
                to="/dashboard/teams"
                className="neon-btn-secondary inline-flex items-center px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg"
              >
                {pickText(lang, { ru: 'Мои команды', en: 'My Teams', uz: 'Jamoalarim' })}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: pickText(lang, { ru: 'Регистрации', en: 'Registrations', uz: 'Arizalar' }), value: registrations.length, color: 'text-[#00F0FF]' },
              { label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }), value: teams.length, color: 'text-[#FF008C]' },
              { label: pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' }), value: mySubmissions.length, color: 'text-[#C4B5FD]' },
              { label: pickText(lang, { ru: 'Непрочитанные', en: 'Unread alerts', uz: "O‘qilmagan" }), value: unreadCount, color: 'text-[#00E5A0]' },
            ].map((kpi) => (
              <Card key={kpi.label} className="p-5">
                <div className="text-xs text-[#B9B5CC]">{kpi.label}</div>
                <div className={`font-mono text-2xl sm:text-3xl font-bold mt-1.5 tabular-nums ${kpi.color}`}>
                  {kpi.value}
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {pickText(lang, { ru: 'Активность участий', en: 'Participation Activity', uz: 'Ishtirok faolligi' })}
                </h2>
                <span className="text-xs font-mono text-[#B9B5CC]">
                  {registrations.length} {pickText(lang, { ru: 'записей', en: 'records', uz: 'yozuv' })}
                </span>
              </div>
              {activityChartData.length === 0 ? (
                <EmptyState
                  title={pickText(lang, { ru: 'Пока нет участий', en: 'No participation yet', uz: "Hali ishtirok yo‘q" })}
                  description={pickText(lang, {
                    ru: 'Здесь появится график ваших регистраций на хакатоны по месяцам.',
                    en: 'Your monthly hackathon registration chart will appear here.',
                    uz: 'Bu yerda oylik xakaton arizalaringiz grafigi chiqadi.',
                  })}
                  action={
                    <Link to="/hackathons" className="neon-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg">
                      {pickText(lang, { ru: 'Выбрать хакатон', en: 'Browse Hackathons', uz: 'Xakaton tanlash' })}
                    </Link>
                  }
                />
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.18)" vertical={false} />
                      <XAxis dataKey="month" stroke="#B9B5CC" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#B9B5CC" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D0918',
                          borderColor: 'rgba(139,92,246,0.45)',
                          color: '#FFFFFF',
                          borderRadius: '10px',
                        }}
                      />
                      <Bar dataKey="count" fill="#00F0FF" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' })}
                </h2>
                <Link to="/dashboard/notifications" className="text-xs text-[#00F0FF] hover:underline">
                  {pickText(lang, { ru: 'Все', en: 'View all', uz: 'Barchasi' })}
                </Link>
              </div>
              {notifications.length === 0 ? (
                <EmptyState
                  title={pickText(lang, { ru: 'Уведомлений нет', en: 'All caught up', uz: "Bildirishnoma yo‘q" })}
                />
              ) : (
                <div className="divide-y divide-white/5">
                  {notifications.slice(0, 4).map((n) => (
                    <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className={`text-sm font-medium ${n.read ? 'text-[#B9B5CC]' : 'text-white'}`}>
                          {n.title}
                        </div>
                        <p className="text-xs text-[#B9B5CC]/80 line-clamp-2">{n.message}</p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(n.id)}
                          className="text-[11px] font-semibold text-[#00F0FF] hover:underline shrink-0 cursor-pointer"
                        >
                          {pickText(lang, { ru: 'Прочитано', en: 'Mark read', uz: "O‘qildi" })}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Ближайшие хакатоны', en: 'Upcoming Hackathons', uz: 'Yaqin xakatonlar' })}
              </h2>
              {upcomingHackathons.length === 0 ? (
                <EmptyState
                  title={pickText(lang, { ru: 'Скоро появятся события', en: 'No upcoming events yet', uz: "Tez kunda tadbirlar qo‘shiladi" })}
                />
              ) : (
                <div className="space-y-3">
                  {upcomingHackathons.map((h) => (
                    <Link
                      key={h.id}
                      to={`/hackathons/${h.slug}`}
                      className="block rounded-xl border border-[#8B5CF6]/20 bg-[#0D0918] hover:border-[#00F0FF]/55 p-4 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{h.title}</div>
                          <div className="text-xs text-[#B9B5CC] mt-0.5">
                            {h.category} · {formatShortDate(h.startDate, lang)}
                          </div>
                        </div>
                        <Badge tone={getHackathonStatusTone(h.status)}>
                          {getHackathonStatusLabel(h.status, lang)}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Мои последние проекты', en: 'Recent Projects', uz: "So‘nggi loyihalar" })}
              </h2>
              {mySubmissions.length === 0 ? (
                <EmptyState
                  title={pickText(lang, { ru: 'Проектов пока нет', en: 'No projects submitted yet', uz: "Hali loyiha yuborilmagan" })}
                  action={
                    <Link to="/dashboard/projects" className="neon-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg">
                      {pickText(lang, { ru: 'Создать проект', en: 'Create Project', uz: 'Loyiha yaratish' })}
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {mySubmissions.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#8B5CF6]/20 bg-[#0D0918] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{s.title}</div>
                        <div className="text-xs text-[#B9B5CC] truncate">
                          {s.hackathonTitle} · {s.teamName}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <Badge tone="cyan">{getSubmissionStatusLabel(s.status, lang)}</Badge>
                        <div className="font-mono text-xs text-[#00F0FF] tabular-nums">
                          {s.averageScore.toFixed(1)} pts
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {section === 'profile' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              !isValidHttpUrl(photoURL) ||
              !isValidHttpUrl(githubUrl) ||
              !isValidHttpUrl(linkedin) ||
              !isValidHttpUrl(portfolioUrl)
            ) {
              showToast(
                pickText(lang, {
                  ru: 'Проверьте ссылки: поддерживаются только http:// и https:// URL.',
                  en: 'Invalid URL format: only http:// and https:// URLs are allowed.',
                  uz: "Havolalarni tekshiring: faqat http:// va https:// ruxsat etiladi.",
                }),
                'error',
              );
              return;
            }
            setSavingProfile(true);
            try {
              const res = await updateUserProfile({
                displayName: displayName.trim(),
                photoURL: photoURL.trim(),
                username: username.trim(),
                country: country.trim(),
                city: city.trim(),
                bio: bio.trim(),
                skills: skillsInput
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 15),
                githubUrl: githubUrl.trim(),
                telegram: telegram.trim(),
                linkedin: linkedin.trim(),
                portfolioUrl: portfolioUrl.trim(),
                publicProfileSettings: privacySettings,
                language: lang,
              });
              if (res.ok) {
                showToast(
                  pickText(lang, {
                    ru: 'Профиль успешно сохранён.',
                    en: 'Profile saved successfully.',
                    uz: 'Profil muvaffaqiyatli saqlandi.',
                  }),
                  'success',
                );
              }
            } catch {
              showToast(
                pickText(lang, {
                  ru: 'Не удалось сохранить профиль. Проверьте соединение и права доступа.',
                  en: 'Failed to save profile. Check connection and permissions.',
                  uz: "Profilni saqlab bo‘lmadi.",
                }),
                'error',
              );
            } finally {
              setSavingProfile(false);
            }
          }}
          className="max-w-3xl"
        >
          <Card className="p-6 space-y-5">
            <div className="flex items-center gap-4 border-b border-white/10 pb-4">
              {photoURL && isValidHttpUrl(photoURL) ? (
                <img
                  src={photoURL}
                  alt={displayName || 'Avatar'}
                  className="w-16 h-16 rounded-xl object-cover border border-[#00F0FF]/40"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#FF008C] to-[#8B5CF6] flex items-center justify-center font-display text-xl font-bold text-white">
                  {(displayName || firebaseUser?.email || 'U').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold text-white">
                  {pickText(lang, { ru: 'Мой профиль', en: 'My Profile', uz: 'Profilim' })}
                </h1>
                <p className="text-xs text-[#B9B5CC] truncate">
                  {firebaseUser?.email} · {getRoleLabel(profile?.role, lang)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={pickText(lang, { ru: 'Имя и фамилия', en: 'Full name', uz: "To‘liq ism" })}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="@developer"
              />
              <Input
                label={pickText(lang, { ru: 'Страна', en: 'Country', uz: 'Mamlakat' })}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Uzbekistan"
              />
              <Input
                label={pickText(lang, { ru: 'Город', en: 'City', uz: 'Shahar' })}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Tashkent"
              />
              <Input
                label={pickText(lang, { ru: 'Аватар (URL)', en: 'Avatar URL', uz: 'Avatar URL' })}
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://..."
              />
              <Input
                label="GitHub URL"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
              />
              <Input
                label="Telegram"
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="@username"
              />
              <Input
                label="LinkedIn URL"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <Input
              label={pickText(lang, { ru: 'Портфолио (URL)', en: 'Portfolio URL', uz: 'Portfolio URL' })}
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://..."
            />

            <Input
              label={pickText(lang, { ru: 'Навыки (через запятую)', en: 'Skills (comma separated)', uz: "Ko‘nikmalar (vergul bilan)" })}
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="React, TypeScript, Python, AI"
            />

            <Textarea
              label={pickText(lang, { ru: 'О себе', en: 'Bio', uz: "O‘zingiz haqingizda" })}
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={pickText(lang, {
                ru: 'Расскажите о вашем опыте и интересах...',
                en: 'Tell teams about your experience and stack...',
                uz: 'Tajribangiz va texnologiyalaringiz haqida yozing...',
              })}
            />

            <Select
              label={pickText(lang, { ru: 'Язык интерфейса', en: 'Interface language', uz: 'Interfeys tili' })}
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
            >
              <option value="ru">Русский (RU)</option>
              <option value="uz">O‘zbekcha (UZ)</option>
              <option value="en">English (EN)</option>
            </Select>

            <p className="text-[11px] text-[#B9B5CC]/80 leading-relaxed">
              {pickText(lang, {
                ru: 'Примечание: поля username, город, Telegram, LinkedIn и портфолио временно сохраняются локально в браузере, пока правила Firestore разрешают только базовые поля профиля.',
                en: 'Note: username, city, Telegram, LinkedIn, and portfolio are stored locally in this browser until Firestore security rules allow extended profile fields.',
                uz: "Eslatma: username, shahar, Telegram, LinkedIn va portfolio maydonlari Firestore qoidalari kengaytirilguncha brauzerda lokal saqlanadi.",
              })}
            </p>

            {/* Публичный профиль и настройки приватности */}
            <div className="rounded-xl border border-[#00E5A0]/30 bg-[#0D0918] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#00E5A0] uppercase tracking-wider">
                    {pickText(lang, { ru: 'Публичное портфолио', en: 'Public Portfolio', uz: 'Ochiq portfolio' })}
                  </h2>
                  <p className="text-xs text-[#B9B5CC] mt-0.5">
                    {pickText(lang, {
                      ru: 'Email, телефон и платёжные данные никогда не показываются на публичной странице.',
                      en: 'Email, phone, and payment details are never exposed publicly.',
                      uz: 'Email, telefon va to‘lov ma’lumotlari hech qachon ko‘rsatilmaydi.',
                    })}
                  </p>
                </div>
                {username.trim().replace(/^@/, '') && (
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/profile/${encodeURIComponent(username.trim().replace(/^@/, ''))}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#00E5A0]/40 bg-[#00E5A0]/10 text-[#00E5A0] text-xs font-semibold hover:bg-[#00E5A0]/20 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Открыть', en: 'Open', uz: 'Ochish' })}
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={async () => {
                        const url = `${window.location.origin}/profile/${encodeURIComponent(username.trim().replace(/^@/, ''))}`;
                        try {
                          await navigator.clipboard.writeText(url);
                          showToast(pickText(lang, { ru: 'Ссылка скопирована!', en: 'Link copied!', uz: 'Havola nusxalandi!' }), 'success');
                        } catch {
                          showToast(url, 'info');
                        }
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Поделиться', en: 'Share', uz: 'Ulashish' })}
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-white">
                {([
                  ['isPublic', pickText(lang, { ru: 'Профиль доступен по ссылке', en: 'Profile is public', uz: 'Profil ochiq' })],
                  ['showBio', pickText(lang, { ru: 'Показывать описание (био)', en: 'Show bio', uz: 'Bio ko‘rsatish' })],
                  ['showSkills', pickText(lang, { ru: 'Показывать навыки', en: 'Show skills', uz: 'Ko‘nikmalar' })],
                  ['showLinks', pickText(lang, { ru: 'Показывать ссылки', en: 'Show links', uz: 'Havolalar' })],
                  ['showHackathons', pickText(lang, { ru: 'Показывать хакатоны', en: 'Show hackathons', uz: 'Xakatonlar' })],
                  ['showVolunteering', pickText(lang, { ru: 'Показывать волонтёрство', en: 'Show volunteering', uz: 'Volontyorlik' })],
                  ['showHours', pickText(lang, { ru: 'Показывать часы волонтёрства', en: 'Show verified hours', uz: 'Soatlar' })],
                  ['showCertificates', pickText(lang, { ru: 'Показывать сертификаты', en: 'Show certificates', uz: 'Sertifikatlar' })],
                  ['showProjects', pickText(lang, { ru: 'Показывать проекты', en: 'Show projects', uz: 'Loyihalar' })],
                ] as const).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings[key] !== false}
                      onChange={(e) =>
                        setPrivacySettings((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="accent-[#00E5A0]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                {t.common.save}
              </Button>
            </div>
          </Card>
        </form>
      )}

      {section === 'hackathons' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Мои хакатоны', en: 'My Hackathons', uz: 'Xakatonlarim' })}
          </h1>
          <DataTable
            rows={registrations}
            emptyTitle={pickText(lang, { ru: 'Нет активных регистраций', en: 'No registrations yet', uz: "Hali ro‘yxatdan o‘tmagansiz" })}
            emptyDescription={pickText(lang, {
              ru: 'Выберите хакатон в каталоге и примите участие.',
              en: 'Choose a hackathon from the catalog to participate.',
              uz: 'Katalogdan xakaton tanlab ishtirok eting.',
            })}
            emptyAction={
              <Link to="/hackathons" className="neon-btn-primary px-4 py-2 text-xs font-semibold rounded-lg">
                {pickText(lang, { ru: 'Перейти в каталог', en: 'Explore Hackathons', uz: "Katalogga o‘tish" })}
              </Link>
            }
            columns={[
              {
                key: 'event',
                header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }),
                render: (r) => <span className="font-semibold text-white">{r.hackathonTitle}</span>,
              },
              {
                key: 'type',
                header: pickText(lang, { ru: 'Тип', en: 'Type', uz: 'Turi' }),
                render: (r) => <span className="text-[#B9B5CC]">{r.participationType}</span>,
              },
              {
                key: 'tier',
                header: pickText(lang, { ru: 'Тариф', en: 'Tier', uz: 'Tarif' }),
                render: (r) => <span className="text-[#B9B5CC]">{r.tier}</span>,
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (r) => (
                  <Badge tone={r.status === 'CONFIRMED' ? 'success' : r.status === 'REFUNDED' ? 'error' : 'cyan'}>
                    {r.status}
                  </Badge>
                ),
              },
              {
                key: 'amount',
                header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }),
                align: 'right',
                render: (r) => (
                  <span className="font-mono tabular-nums text-white">
                    {formatMoney(r.totalAmountMinor, r.currency)}
                  </span>
                ),
              },
            ]}
          />

          {myWaitlists.length > 0 && (
            <Card className="p-5 space-y-3 border-[#FF008C]/35">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Лист ожидания', en: 'Waitlist Queue', uz: 'Kutish navbati' })}
              </h2>
              <div className="divide-y divide-white/10">
                {myWaitlists.map((w) => (
                  <div key={w.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-semibold text-white">{w.hackathonTitle}</div>
                      <div className="text-xs font-mono text-[#B9B5CC]">
                        {pickText(lang, {
                          ru: `Позиция в очереди: #${w.position}`,
                          en: `Queue position: #${w.position}`,
                          uz: `Navbatdagi o‘rin: #${w.position}`,
                        })}
                      </div>
                    </div>
                    <Badge tone={w.status === 'NOTIFIED' ? 'success' : 'warning'}>
                      {w.status === 'NOTIFIED'
                        ? pickText(lang, { ru: 'Место освободилось!', en: 'Seat offered!', uz: "Joy bo‘shadi!" })
                        : pickText(lang, { ru: 'В очереди', en: 'Waiting', uz: 'Navbatda' })}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {section === 'volunteering' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                {pickText(lang, { ru: 'Моё волонтёрство', en: 'My Volunteering', uz: 'Volontyorligim' })}
              </h1>
              <p className="text-xs text-[#B9B5CC] mt-1">
                {pickText(lang, {
                  ru: 'Бесплатное участие (комиссия платформы 0%) с подтверждением часов и сертификатами.',
                  en: 'Free participation (0% platform fee) with verified hours and certificates.',
                  uz: '0% komissiya, tasdiqlangan soatlar va sertifikatlar.',
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/volunteering"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E5A0] text-[#070710] text-xs font-bold hover:brightness-110 transition"
              >
                <HeartHandshake className="w-4 h-4" />
                {pickText(lang, { ru: 'Каталог волонтёрства', en: 'Browse Volunteering', uz: 'Volontyorlik katalogi' })}
              </Link>
              <Link
                to="/dashboard/certificates"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/20 text-white text-xs font-semibold hover:border-[#00F0FF]/50 transition"
              >
                <Award className="w-4 h-4" />
                {pickText(lang, { ru: 'Сертификаты', en: 'Certificates', uz: 'Sertifikatlar' })}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 border-[#00E5A0]/30">
              <div className="text-xs text-[#B9B5CC]">
                {pickText(lang, { ru: 'Активных заявок', en: 'Active Applications', uz: 'Faol arizalar' })}
              </div>
              <div className="font-mono text-2xl font-bold text-[#00F0FF] mt-1.5 tabular-nums">
                {volunteerTotals.activeApplications}
              </div>
            </Card>
            <Card className="p-5 border-[#00E5A0]/30">
              <div className="text-xs text-[#B9B5CC]">
                {pickText(lang, { ru: 'Завершённых мероприятий', en: 'Completed Events', uz: 'Yakunlangan tadbirlar' })}
              </div>
              <div className="font-mono text-2xl font-bold text-[#FF008A] mt-1.5 tabular-nums">
                {volunteerTotals.completedEvents}
              </div>
            </Card>
            <Card className="p-5 border-[#00E5A0]/40 bg-[#00E5A0]/5">
              <div className="text-xs text-[#B9B5CC]">
                {pickText(lang, { ru: 'Подтверждённых часов', en: 'Verified Hours', uz: 'Tasdiqlangan soatlar' })}
              </div>
              <div className="font-mono text-2xl font-bold text-[#00E5A0] mt-1.5 tabular-nums">
                {volunteerTotals.totalHours} {pickText(lang, { ru: 'ч.', en: 'h', uz: 'soat' })}
              </div>
            </Card>
          </div>

          <DataTable
            rows={volunteerRegs}
            emptyTitle={pickText(lang, { ru: 'Вы ещё не участвовали в волонтёрских мероприятиях', en: 'No volunteering records yet', uz: "Hali volontyorlik yozuvlari yo‘q" })}
            emptyDescription={pickText(lang, {
              ru: 'Выберите акцию в разделе «Волонтёрство» и подайте заявку — команда и проект не требуются.',
              en: 'Join an event in the Volunteering catalog — no team or project needed.',
              uz: 'Volontyorlik katalogidan tadbir tanlang — jamoa shart emas.',
            })}
            emptyAction={
              <Link to="/volunteering" className="inline-flex items-center px-4 py-2 rounded-lg bg-[#00E5A0] text-[#070710] text-xs font-bold">
                {pickText(lang, { ru: 'Найти мероприятие', en: 'Find Event', uz: 'Tadbir topish' })}
              </Link>
            }
            columns={[
              {
                key: 'event',
                header: pickText(lang, { ru: 'Мероприятие', en: 'Event', uz: 'Tadbir' }),
                render: (r) => <span className="font-semibold text-white">{r.hackathonTitle}</span>,
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (r) => (
                  <Badge tone={r.status === 'CONFIRMED' ? 'success' : r.status === 'PENDING_APPROVAL' ? 'warning' : 'neutral'}>
                    {r.status}
                  </Badge>
                ),
              },
              {
                key: 'attendance',
                header: pickText(lang, { ru: 'Участие', en: 'Attendance', uz: 'Ishtirok' }),
                render: (r) =>
                  r.attendedVerified ? (
                    <Badge tone="success">{pickText(lang, { ru: 'Подтверждено', en: 'Verified', uz: 'Tasdiqlangan' })}</Badge>
                  ) : (
                    <span className="text-xs text-[#B9B5CC]">{pickText(lang, { ru: 'Ожидает', en: 'Pending', uz: 'Kutilmoqda' })}</span>
                  ),
              },
              {
                key: 'hours',
                header: pickText(lang, { ru: 'Часы', en: 'Hours', uz: 'Soatlar' }),
                align: 'right',
                render: (r) => (
                  <span className="font-mono font-bold text-[#00E5A0] tabular-nums">
                    {r.attendedVerified ? `${r.verifiedHours ?? 0} ${pickText(lang, { ru: 'ч.', en: 'h', uz: 'soat' })}` : '—'}
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === 'certificates' && <UserCertificatesSection />}

      {section === 'teams' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Создать команду', en: 'Create Team', uz: 'Jamoa yaratish' })}
              </h2>
              <form
                className="space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!teamName.trim() || !teamHackId) return;
                  setBusyTeam(true);
                  try {
                    const h = hackathons.find((x) => x.id === teamHackId);
                    const created = await createTeam({
                      name: teamName.trim(),
                      hackathonId: teamHackId,
                      hackathonTitle: h?.title || 'Hackathon',
                      leaderId: uid,
                      leaderName: profile?.displayName || firebaseUser?.email || 'Team Leader',
                      description: teamDescription.trim(),
                      memberIds: [uid],
                      maxSize: h?.maxTeamSize || 4,
                      status: 'OPEN',
                    });
                    setTeamName('');
                    setTeamDescription('');
                    showToast(
                      pickText(lang, {
                        ru: `Команда «${created.name}» создана. Код: ${created.inviteCode}`,
                        en: `Team "${created.name}" created. Invite code: ${created.inviteCode}`,
                        uz: `«${created.name}» jamoasi yaratildi. Kod: ${created.inviteCode}`,
                      }),
                      'success',
                    );
                  } catch {
                    showToast(
                      pickText(lang, {
                        ru: 'Не удалось создать команду.',
                        en: 'Failed to create team.',
                        uz: "Jamoa yaratib bo‘lmadi.",
                      }),
                      'error',
                    );
                  } finally {
                    setBusyTeam(false);
                  }
                }}
              >
                <Input
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder={pickText(lang, { ru: 'Название команды', en: 'Team name', uz: 'Jamoa nomi' })}
                />
                <Select value={teamHackId} onChange={(e) => setTeamHackId(e.target.value)}>
                  {hackathons.length === 0 ? (
                    <option value="">{pickText(lang, { ru: 'Нет доступных хакатонов', en: 'No hackathons available', uz: "Xakatonlar yo‘q" })}</option>
                  ) : (
                    hackathons.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title}
                      </option>
                    ))
                  )}
                </Select>
                <Input
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  placeholder={pickText(lang, { ru: 'Короткое описание и кого ищете', en: 'Short pitch & roles needed', uz: 'Qisqacha tavsif' })}
                />
                <Button type="submit" loading={busyTeam} disabled={!hackathons.length}>
                  {pickText(lang, { ru: 'Создать команду', en: 'Create Team', uz: 'Jamoa yaratish' })}
                </Button>
              </form>
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Вступить по коду приглашения', en: 'Join by Invite Code', uz: "Taklif kodi bilan qo‘shilish" })}
              </h2>
              <form
                className="space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await joinTeamByCode(joinCode, uid, profile?.displayName);
                  if (res.ok) {
                    setJoinCode('');
                    showToast(
                      pickText(lang, {
                        ru: `Вы присоединились к команде «${res.message}».`,
                        en: `Joined team "${res.message}".`,
                        uz: `«${res.message}» jamoasiga qo‘shildingiz.`,
                      }),
                      'success',
                    );
                  } else {
                    const msg =
                      res.message === 'TEAM_NOT_FOUND'
                        ? pickText(lang, {
                            ru: 'Команда с таким кодом не найдена среди доступных записей (текущие правила Firestore ограничивают поиск чужих команд).',
                            en: 'Team not found among accessible records (current Firestore rules restrict cross-user team discovery).',
                            uz: 'Bu kodli jamoa topilmadi (Firestore qoidalari boshqa jamoalarni qidirishni cheklaydi).',
                          })
                        : res.message === 'TEAM_FULL'
                          ? pickText(lang, { ru: 'Команда уже заполнена.', en: 'Team is full.', uz: "Jamoa to‘lgan." })
                          : pickText(lang, { ru: 'Не удалось вступить в команду.', en: 'Could not join team.', uz: "Qo‘shilib bo‘lmadi." });
                    showToast(msg, 'error');
                  }
                }}
              >
                <Input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="CYBR-4821"
                  className="uppercase font-mono"
                />
                <Button type="submit" variant="secondary">
                  {pickText(lang, { ru: 'Вступить в команду', en: 'Join Team', uz: "Qo‘shilish" })}
                </Button>
              </form>
              <p className="text-[11px] text-[#B9B5CC]/80 leading-relaxed">
                {pickText(lang, {
                  ru: 'Поиск команд по коду работает в пределах команд, разрешённых правилами Firestore. Для публичного каталога команд требуется расширение правил чтения.',
                  en: 'Invite code lookup works within teams permitted by current Firestore rules. Public team discovery requires a rule update.',
                  uz: 'Kod orqali qidiruv Firestore qoidalari ruxsat bergan jamoalar doirasida ishlaydi.',
                })}
              </p>
            </Card>
          </div>

          {teams.length === 0 ? (
            <EmptyState
              title={pickText(lang, { ru: 'У вас пока нет команд', en: 'No teams yet', uz: "Hali jamoalaringiz yo‘q" })}
              description={pickText(lang, {
                ru: 'Создайте команду выше, чтобы приглашать участников.',
                en: 'Create a team above to invite teammates.',
                uz: 'Ishtirokchilarni taklif qilish uchun yuqorida jamoa yarating.',
              })}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-4">
                {teams.map((tm) => {
                  const isLeader = tm.leaderId === uid;
                  return (
                    <Card key={tm.id} className={`p-5 space-y-3 ${activeTeam?.id === tm.id ? 'border-[#00F0FF]/60' : ''}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-bold text-white truncate">{tm.name}</h3>
                          <p className="text-xs text-[#B9B5CC] truncate">{tm.hackathonTitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(tm.inviteCode);
                              showToast(
                                pickText(lang, { ru: 'Код скопирован.', en: 'Invite code copied.', uz: 'Kod nusxalandi.' }),
                                'success',
                              );
                            } catch {
                              showToast(tm.inviteCode, 'info');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#00F0FF]/10 border border-[#00F0FF]/35 text-[#00F0FF] font-mono text-xs cursor-pointer"
                        >
                          {tm.inviteCode}
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      {tm.description && <p className="text-xs text-[#B9B5CC]">{tm.description}</p>}

                      <div className="space-y-1.5 pt-2 border-t border-white/10">
                        <div className="text-[11px] font-mono text-[#B9B5CC] flex justify-between">
                          <span>{pickText(lang, { ru: 'Участники', en: 'Members', uz: 'A’zolar' })}</span>
                          <span>
                            {tm.memberIds.length}/{tm.maxSize}
                          </span>
                        </div>
                        {tm.memberIds.map((mId) => (
                          <div key={mId} className="flex items-center justify-between text-xs py-1">
                            <span className="text-white font-mono truncate">
                              {mId === tm.leaderId ? `${tm.leaderName} ★` : mId.slice(0, 12) + '...'}
                            </span>
                            {isLeader && mId !== tm.leaderId && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await transferTeamLeadership(tm.id, mId);
                                    showToast(
                                      res.ok
                                        ? pickText(lang, { ru: 'Капитанство передано.', en: 'Leadership transferred.', uz: "Sardorlik o‘tkazildi." })
                                        : pickText(lang, {
                                            ru: 'Передача капитанства требует обновления firestore.rules (сейчас разрешено только администратору).',
                                            en: 'Leadership transfer requires firestore.rules update (currently admin-only).',
                                            uz: 'Sardorlikni o‘tkazish uchun firestore.rules yangilanishi kerak.',
                                          }),
                                      res.ok ? 'success' : 'info',
                                    );
                                  }}
                                  className="text-[#00F0FF] hover:underline cursor-pointer"
                                >
                                  {pickText(lang, { ru: 'Капитан', en: 'Make lead', uz: 'Sardor' })}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemoveTarget({ team: tm, memberId: mId })}
                                  className="text-[#FF416C] hover:underline cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <Button size="sm" variant="outline" onClick={() => setActiveChatTeamId(tm.id)}>
                          <MessageSquare className="w-3.5 h-3.5" />
                          {pickText(lang, { ru: 'Чат', en: 'Chat', uz: 'Chat' })}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setLeaveTarget(tm)}>
                          <LogOut className="w-3.5 h-3.5" />
                          {pickText(lang, { ru: 'Покинуть', en: 'Leave', uz: 'Chiqish' })}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <Card className="lg:col-span-6 p-5 flex flex-col gap-4 h-[460px]">
                <div className="border-b border-white/10 pb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-white">
                      {activeTeam?.name || pickText(lang, { ru: 'Командный чат', en: 'Team Chat', uz: 'Jamoa chati' })}
                    </h3>
                    <p className="text-[11px] text-[#B9B5CC]">
                      {pickText(lang, {
                        ru: 'Локальный чат (для межпользовательской синхронизации требуется коллекция teamMessages в Firestore).',
                        en: 'Local preview chat (cross-user sync requires a Firestore teamMessages subcollection).',
                        uz: 'Lokal chat (umumiy sinxronizatsiya uchun Firestore teamMessages kerak).',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {chatMessages.length === 0 ? (
                    <div className="text-xs text-[#B9B5CC]/70 text-center py-12">
                      {pickText(lang, { ru: 'Сообщений пока нет. Напишите первым!', en: 'No messages yet.', uz: "Hali xabar yo‘q." })}
                    </div>
                  ) : (
                    chatMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl px-3.5 py-2.5 text-xs max-w-[85%] ${
                          m.senderId === uid
                            ? 'ml-auto bg-[#FF008C]/20 border border-[#FF008C]/40 text-white'
                            : 'bg-[#0D0918] border border-white/10 text-[#B9B5CC]'
                        }`}
                      >
                        <div className="font-semibold text-[10px] text-[#00F0FF] mb-0.5">{m.senderName}</div>
                        <div className="text-white leading-relaxed">{m.text}</div>
                      </div>
                    ))
                  )}
                </div>
                {activeTeam && (
                  <form
                    className="flex gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!chatText.trim()) return;
                      await sendTeamMessage(activeTeam.id, chatText);
                      setChatText('');
                    }}
                  >
                    <Input
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={pickText(lang, { ru: 'Написать сообщение...', en: 'Write a message...', uz: 'Xabar yozing...' })}
                    />
                    <Button type="submit" size="md">
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                )}
              </Card>
            </div>
          )}
        </div>
      )}

      {section === 'projects' && (
        <div className="space-y-6">
          <Card className="p-6 max-w-3xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-xl font-bold text-white">
                {editingSubId
                  ? pickText(lang, { ru: 'Редактировать проект', en: 'Edit Project', uz: 'Loyihani tahrirlash' })
                  : pickText(lang, { ru: 'Отправить проект', en: 'Submit Project', uz: 'Loyiha yuborish' })}
              </h1>
              {editingSubId && (
                <Button size="sm" variant="ghost" onClick={resetSubmissionForm}>
                  {t.common.cancel}
                </Button>
              )}
            </div>

            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!subTitle.trim() || !subSummary.trim() || !subHackId) return;
                if (!isValidHttpUrl(subRepo) || !isValidHttpUrl(subDemo) || !isValidHttpUrl(subVideo) || !isValidHttpUrl(subDeck)) {
                  showToast(
                    pickText(lang, {
                      ru: 'Проверьте ссылки: используйте только http:// или https://.',
                      en: 'Invalid URL: use http:// or https:// only.',
                      uz: 'Havolalarni tekshiring: faqat http:// yoki https://.',
                    }),
                    'error',
                  );
                  return;
                }
                setSavingSub(true);
                try {
                  const stack = subStack
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 12);
                  if (editingSubId) {
                    await updateSubmission(editingSubId, {
                      title: subTitle.trim(),
                      summary: subSummary.trim(),
                      repoUrl: subRepo.trim(),
                      demoUrl: subDemo.trim(),
                      videoUrl: subVideo.trim(),
                      deckUrl: subDeck.trim(),
                      techStack: stack,
                      status: subStatus,
                    });
                    showToast(
                      pickText(lang, { ru: 'Проект обновлён.', en: 'Project updated.', uz: 'Loyiha yangilandi.' }),
                      'success',
                    );
                  } else {
                    const h = hackathons.find((x) => x.id === subHackId);
                    await createSubmission({
                      hackathonId: subHackId,
                      hackathonTitle: h?.title || 'Hackathon',
                      teamId: teams.find((tm) => tm.hackathonId === subHackId)?.id || '',
                      teamName: teams.find((tm) => tm.hackathonId === subHackId)?.name || profile?.displayName || 'Solo Builder',
                      authorId: uid,
                      title: subTitle.trim(),
                      summary: subSummary.trim(),
                      repoUrl: subRepo.trim(),
                      demoUrl: subDemo.trim(),
                      videoUrl: subVideo.trim(),
                      deckUrl: subDeck.trim(),
                      techStack: stack,
                      status: subStatus,
                    });
                    showToast(
                      subStatus === 'DRAFT'
                        ? pickText(lang, { ru: 'Черновик сохранён.', en: 'Draft saved.', uz: 'Qoralama saqlandi.' })
                        : pickText(lang, { ru: 'Проект отправлен на проверку!', en: 'Project submitted for judging!', uz: 'Loyiha yuborildi!' }),
                      'success',
                    );
                  }
                  resetSubmissionForm();
                } catch (err) {
                  const code = err instanceof Error ? err.message : '';
                  showToast(
                    code === 'DEADLINE_PASSED'
                      ? pickText(lang, { ru: 'Дедлайн редактирования прошёл.', en: 'Submission deadline has passed.', uz: 'Muddat tugagan.' })
                      : pickText(lang, { ru: 'Не удалось сохранить проект.', en: 'Failed to save project.', uz: "Saqlab bo‘lmadi." }),
                    'error',
                  );
                } finally {
                  setSavingSub(false);
                }
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  required
                  label={pickText(lang, { ru: 'Название проекта', en: 'Project title', uz: 'Loyiha nomi' })}
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                />
                <Select
                  label={pickText(lang, { ru: 'Хакатон', en: 'Hackathon', uz: 'Xakaton' })}
                  value={subHackId}
                  onChange={(e) => setSubHackId(e.target.value)}
                  disabled={Boolean(editingSubId)}
                >
                  {hackathons.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
                </Select>
              </div>
              <Textarea
                required
                rows={4}
                label={pickText(lang, { ru: 'Описание и архитектура', en: 'Summary & architecture', uz: 'Tavsif va arxitektura' })}
                value={subSummary}
                onChange={(e) => setSubSummary(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="GitHub URL" value={subRepo} onChange={(e) => setSubRepo(e.target.value)} placeholder="https://github.com/..." />
                <Input label="Demo URL" value={subDemo} onChange={(e) => setSubDemo(e.target.value)} placeholder="https://..." />
                <Input label={pickText(lang, { ru: 'Видео (URL)', en: 'Video URL', uz: 'Video URL' })} value={subVideo} onChange={(e) => setSubVideo(e.target.value)} placeholder="https://..." />
                <Input label={pickText(lang, { ru: 'Презентация (URL)', en: 'Deck URL', uz: 'Taqdimot URL' })} value={subDeck} onChange={(e) => setSubDeck(e.target.value)} placeholder="https://..." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={pickText(lang, { ru: 'Технологии (через запятую)', en: 'Tech stack (comma separated)', uz: 'Texnologiyalar' })}
                  value={subStack}
                  onChange={(e) => setSubStack(e.target.value)}
                />
                <Select
                  label={pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' })}
                  value={subStatus}
                  onChange={(e) => setSubStatus(e.target.value as 'DRAFT' | 'SUBMITTED')}
                >
                  <option value="DRAFT">{getSubmissionStatusLabel('DRAFT', lang)}</option>
                  <option value="SUBMITTED">{getSubmissionStatusLabel('SUBMITTED', lang)}</option>
                </Select>
              </div>
              <Button type="submit" loading={savingSub} disabled={!hackathons.length}>
                {editingSubId
                  ? pickText(lang, { ru: 'Сохранить изменения', en: 'Save Changes', uz: "O‘zgarishlarni saqlash" })
                  : subStatus === 'DRAFT'
                    ? pickText(lang, { ru: 'Сохранить черновик', en: 'Save Draft', uz: 'Qoralama saqlash' })
                    : pickText(lang, { ru: 'Отправить проект', en: 'Submit Project', uz: 'Yuborish' })}
              </Button>
            </form>
          </Card>

          {mySubmissions.length === 0 ? (
            <EmptyState
              title={pickText(lang, { ru: 'Нет отправленных проектов', en: 'No projects yet', uz: "Hali loyihalar yo‘q" })}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mySubmissions.map((s) => (
                <Card key={s.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-white truncate">{s.title}</h3>
                      <p className="text-xs text-[#B9B5CC] truncate">
                        {s.hackathonTitle} · {s.teamName}
                      </p>
                    </div>
                    <Badge tone="cyan">{getSubmissionStatusLabel(s.status, lang)}</Badge>
                  </div>
                  <p className="text-sm text-[#B9B5CC] line-clamp-2">{s.summary}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="font-mono text-xs text-[#00F0FF] tabular-nums">
                      {s.averageScore.toFixed(1)} pts ({s.evaluationCount})
                    </span>
                    <Button size="sm" variant="outline" onClick={() => startEditSubmission(s)}>
                      {pickText(lang, { ru: 'Редактировать', en: 'Edit', uz: 'Tahrirlash' })}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'favorites' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Избранное', en: 'Favorites', uz: 'Sevimlilar' })}
          </h1>
          {favoriteHackathons.length === 0 ? (
            <EmptyState
              title={pickText(lang, { ru: 'Список избранного пуст', en: 'No saved hackathons', uz: "Sevimlilar ro‘yxati bo‘sh" })}
              description={pickText(lang, {
                ru: 'Нажмите на сердечко на карточке хакатона в каталоге, чтобы сохранить его сюда.',
                en: 'Click the heart icon on any hackathon card to save it here.',
                uz: 'Saqlash uchun katalogdagi xakaton kartasida yurakcha belgisini bosing.',
              })}
              action={
                <Link to="/hackathons" className="neon-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg">
                  {pickText(lang, { ru: 'Открыть каталог', en: 'Open Catalog', uz: 'Katalogni ochish' })}
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteHackathons.map((h) => (
                <Card key={h.id} hover className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/hackathons/${h.slug}`} className="font-display font-bold text-white hover:text-[#00F0FF] truncate">
                      {h.title}
                    </Link>
                    <button
                      type="button"
                      aria-label="Remove favorite"
                      onClick={() => toggleFavorite(h.id)}
                      className="text-[#FF008C] cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <p className="text-xs text-[#B9B5CC] line-clamp-2">{h.tagline}</p>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                    <span className="font-mono text-[#00F0FF]">{formatMoney(h.prizePoolMinor, h.currency)}</span>
                    <Badge tone={getHackathonStatusTone(h.status)}>
                      {getHackathonStatusLabel(h.status, lang)}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'achievements' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Достижения', en: 'Achievements', uz: 'Yutuqlar' })}
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((a) => (
              <Card
                key={a.id}
                className={`p-5 space-y-2 ${
                  a.unlocked ? 'border-[#00E5A0]/50 shadow-[0_0_24px_rgba(0,229,160,0.12)]' : 'opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award className={`w-6 h-6 ${a.unlocked ? 'text-[#00E5A0]' : 'text-[#B9B5CC]/50'}`} />
                  <span className="font-mono text-xs text-[#00F0FF]">{a.progress}</span>
                </div>
                <h3 className="font-display font-bold text-white">{a.title}</h3>
                <p className="text-xs text-[#B9B5CC]">{a.desc}</p>
                <Badge tone={a.unlocked ? 'success' : 'neutral'}>
                  {a.unlocked
                    ? pickText(lang, { ru: 'Открыто', en: 'Unlocked', uz: 'Ochilgan' })
                    : pickText(lang, { ru: 'В процессе', en: 'In progress', uz: 'Jarayonda' })}
                </Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {section === 'leaderboard' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Рейтинг проектов', en: 'Leaderboard', uz: 'Loyihalar reytingi' })}
          </h1>
          <DataTable
            rows={leaderboard}
            emptyTitle={pickText(lang, { ru: 'Оценённых проектов пока нет', en: 'No scored submissions yet', uz: "Baholangan loyihalar yo‘q" })}
            columns={[
              {
                key: 'project',
                header: pickText(lang, { ru: 'Проект', en: 'Project', uz: 'Loyiha' }),
                render: (s) => (
                  <div>
                    <div className="font-semibold text-white">{s.title}</div>
                    <div className="text-xs text-[#B9B5CC]">{s.teamName}</div>
                  </div>
                ),
              },
              {
                key: 'event',
                header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }),
                render: (s) => <span className="text-[#B9B5CC]">{s.hackathonTitle}</span>,
              },
              {
                key: 'score',
                header: pickText(lang, { ru: 'Балл', en: 'Score', uz: 'Ball' }),
                align: 'right',
                render: (s) => (
                  <span className="font-mono font-bold text-[#00F0FF] tabular-nums">
                    {s.averageScore.toFixed(1)}
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {(section === 'payments' || section === 'invoices') && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {section === 'invoices'
              ? pickText(lang, { ru: 'Счета', en: 'Invoices', uz: 'Hisob-fakturalar' })
              : pickText(lang, { ru: 'Платежи', en: 'Payments', uz: "To‘lovlar" })}
          </h1>
          <DataTable
            rows={payments}
            emptyTitle={pickText(lang, { ru: 'Платежей пока нет', en: 'No payments yet', uz: "To‘lovlar yo‘q" })}
            columns={[
              {
                key: 'invoice',
                header: pickText(lang, { ru: 'Счёт', en: 'Invoice', uz: 'Hisob' }),
                render: (p) => <span className="font-mono text-xs text-white tabular-nums">{p.invoiceNumber}</span>,
              },
              {
                key: 'event',
                header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }),
                render: (p) => <span className="text-[#B9B5CC]">{p.hackathonTitle}</span>,
              },
              {
                key: 'provider',
                header: pickText(lang, { ru: 'Провайдер', en: 'Provider', uz: 'Provayder' }),
                render: (p) => <span className="text-[#B9B5CC]">{p.provider}</span>,
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (p) => (
                  <Badge tone={p.status === 'SUCCEEDED' ? 'success' : p.status === 'REFUNDED' ? 'error' : 'warning'}>
                    {p.status}
                  </Badge>
                ),
              },
              {
                key: 'total',
                header: pickText(lang, { ru: 'Сумма', en: 'Total', uz: 'Summa' }),
                align: 'right',
                render: (p) => (
                  <span className="font-mono tabular-nums text-white">
                    {formatMoney(p.grossMinor, p.currency)}
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === 'notifications' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' })}
          </h1>
          {notifications.length === 0 ? (
            <EmptyState
              title={pickText(lang, { ru: 'Уведомлений нет', en: 'No notifications', uz: "Bildirishnoma yo‘q" })}
            />
          ) : (
            <Card className="divide-y divide-white/5">
              {notifications.map((n) => (
                <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold text-sm ${n.read ? 'text-[#B9B5CC]' : 'text-white'}`}>
                        {n.title}
                      </span>
                      {!n.read && <Badge tone="pink">{pickText(lang, { ru: 'Новое', en: 'New', uz: 'Yangi' })}</Badge>}
                    </div>
                    <p className="text-xs text-[#B9B5CC]">{n.message}</p>
                    <div className="text-[11px] font-mono text-[#B9B5CC]/60">{formatShortDate(n.createdAt, lang)}</div>
                  </div>
                  {!n.read && (
                    <Button size="sm" variant="outline" onClick={() => void markNotificationRead(n.id)}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Прочитано', en: 'Mark read', uz: "O‘qildi" })}
                    </Button>
                  )}
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {section === 'settings' && (
        <Card className="p-6 space-y-6 max-w-2xl">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Настройки аккаунта', en: 'Account Settings', uz: 'Hisob sozlamalari' })}
          </h1>

          <Select
            label={pickText(lang, { ru: 'Предпочитаемый язык', en: 'Preferred language', uz: 'Afzal til' })}
            value={lang}
            onChange={(e) => setLang(e.target.value as LanguageCode)}
          >
            <option value="ru">Русский (RU)</option>
            <option value="uz">O‘zbekcha (UZ)</option>
            <option value="en">English (EN)</option>
          </Select>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">
                  {pickText(lang, { ru: 'Подтверждение Email', en: 'Email Verification', uz: 'Email tasdiqlash' })}
                </div>
                <div className="text-xs text-[#B9B5CC]">{firebaseUser?.email}</div>
              </div>
              <Badge tone={firebaseUser?.emailVerified ? 'success' : 'warning'}>
                {firebaseUser?.emailVerified
                  ? pickText(lang, { ru: 'Подтверждён', en: 'Verified', uz: 'Tasdiqlangan' })
                  : pickText(lang, { ru: 'Не подтверждён', en: 'Unverified', uz: 'Tasdiqlanmagan' })}
              </Badge>
            </div>
            {!firebaseUser?.emailVerified && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={verifBusy}
                  onClick={async () => {
                    setVerifBusy(true);
                    try {
                      await resendVerification();
                      showToast(
                        pickText(lang, {
                          ru: 'Письмо с подтверждением отправлено.',
                          en: 'Verification email sent.',
                          uz: 'Tasdiqlash xati yuborildi.',
                        }),
                        'success',
                      );
                    } catch {
                      showToast(
                        pickText(lang, {
                          ru: 'Не удалось отправить письмо. Попробуйте позже.',
                          en: 'Could not send email. Please try again later.',
                          uz: 'Xat yuborib bo‘lmadi.',
                        }),
                        'error',
                      );
                    } finally {
                      setVerifBusy(false);
                    }
                  }}
                >
                  {pickText(lang, { ru: 'Отправить письмо ещё раз', en: 'Resend verification', uz: 'Qayta yuborish' })}
                </Button>
                <Button size="sm" variant="outline" onClick={() => void refreshProfile()}>
                  {pickText(lang, { ru: 'Обновить статус', en: 'Refresh status', uz: 'Holatni yangilash' })}
                </Button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/10 text-xs text-[#B9B5CC] space-y-1.5">
            <p>
              {pickText(lang, {
                ru: 'Конфиденциальность: ваши личные данные, регистрации и платежи изолированы правилами безопасности Firestore.',
                en: 'Privacy: your profile, registrations, and payments are isolated by Firestore security rules.',
                uz: 'Maxfiylik: ma’lumotlaringiz Firestore xavfsizlik qoidalari bilan himoyalangan.',
              })}
            </p>
            <p>
              {pickText(lang, {
                ru: 'Безопасность платежей: HackArena никогда не хранит номера банковских карт и CVV-коды.',
                en: 'Payment security: HackArena never stores raw card numbers or CVV codes.',
                uz: "To‘lov xavfsizligi: HackArena karta raqamlari va CVV kodlarini saqlamaydi.",
              })}
            </p>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(leaveTarget)}
        danger
        title={pickText(lang, { ru: 'Покинуть команду?', en: 'Leave team?', uz: 'Jamoadan chiqasizmi?' })}
        description={pickText(lang, {
          ru: `Вы действительно хотите покинуть команду «${leaveTarget?.name || ''}»?`,
          en: `Are you sure you want to leave "${leaveTarget?.name || ''}"?`,
          uz: `«${leaveTarget?.name || ''}» jamoasidan chiqmoqchimisiz?`,
        })}
        confirmLabel={pickText(lang, { ru: 'Покинуть', en: 'Leave', uz: 'Chiqish' })}
        cancelLabel={t.common.cancel}
        onCancel={() => setLeaveTarget(null)}
        onConfirm={async () => {
          if (!leaveTarget) return;
          const res = await leaveTeam(leaveTarget.id, uid);
          setLeaveTarget(null);
          if (res.ok) {
            showToast(pickText(lang, { ru: 'Вы покинули команду.', en: 'You left the team.', uz: 'Jamoadan chiqdingiz.' }), 'success');
          } else {
            showToast(
              res.message === 'TRANSFER_LEADERSHIP_FIRST'
                ? pickText(lang, {
                    ru: 'Сначала передайте права капитана другому участнику.',
                    en: 'Transfer leadership to another member first.',
                    uz: "Avval sardorlikni boshqa a’zoga topshiring.",
                  })
                : pickText(lang, { ru: 'Не удалось покинуть команду.', en: 'Could not leave team.', uz: "Chiqib bo‘lmadi." }),
              'error',
            );
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        danger
        title={pickText(lang, { ru: 'Удалить участника?', en: 'Remove member?', uz: "A’zoni o‘chirasizmi?" })}
        description={pickText(lang, {
          ru: 'Участник потеряет доступ к этой команде.',
          en: 'This member will be removed from the team.',
          uz: "A’zo ushbu jamoadan chiqariladi.",
        })}
        confirmLabel={pickText(lang, { ru: 'Удалить', en: 'Remove', uz: "O‘chirish" })}
        cancelLabel={t.common.cancel}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (!removeTarget) return;
          const res = await removeTeamMember(removeTarget.team.id, removeTarget.memberId);
          setRemoveTarget(null);
          showToast(
            res.ok
              ? pickText(lang, { ru: 'Участник удалён.', en: 'Member removed.', uz: "A’zo o‘chirildi." })
              : pickText(lang, { ru: 'Не удалось удалить участника.', en: 'Could not remove member.', uz: "O‘chirib bo‘lmadi." }),
            res.ok ? 'success' : 'error',
          );
        }}
      />
    </DashboardShell>
  );
}
