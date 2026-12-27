import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  CreditCard,
  Database,
  Download,
  FileText,
  FolderGit2,
  Gavel,
  LayoutDashboard,
  Megaphone,
  RotateCcw,
  ScrollText,
  Settings,
  Tag,
  Tags,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from './DashboardShell.tsx';
import { AdminCertificatesSection } from './AdminCertificatesSection.tsx';
import { AdminFinanceSection } from './AdminFinanceSection.tsx';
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
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase.ts';
import { formatMoney, type CurrencyCode } from '../lib/pricing.ts';
import {
  downloadCsvFile,
  formatShortDate,
  getAccountStatusLabel,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  getRoleLabel,
  getSubmissionStatusLabel,
  pickText,
} from '../lib/i18nHelpers.ts';
import type { Hackathon, SubmissionRecord, UserProfile, UserRole } from '../types/hackarena.ts';

type PendingConfirm =
  | { kind: 'seed' }
  | { kind: 'deleteHack'; target: Hackathon }
  | { kind: 'deleteCat'; id: string; name: string }
  | { kind: 'toggleUser'; target: UserProfile }
  | { kind: 'refund'; paymentId: string; invoice: string }
  | null;

export function AdminDashboard({ subPath }: { subPath: string }) {
  const { t, lang } = useI18n();
  const { isSuperAdmin } = useAuth();
  const {
    users,
    hackathons,
    categories,
    teams,
    submissions,
    registrations,
    payments,
    payouts,
    coupons,
    auditLogs,
    settings,
    updateUserRole,
    updateUserStatus,
    updateHackathonStatus,
    deleteHackathon,
    createCategory,
    deleteCategory,
    updateSubmission,
    refundPayment,
    updatePayoutStatus,
    createCoupon,
    toggleCoupon,
    addNotification,
    updateSettings,
    seedInitialDataToFirestore,
  } = useData();
  const { showToast } = useToast();

  const section = subPath || 'overview';

  const navItems: SidebarNavItem[] = [
    { to: '/admin', label: pickText(lang, { ru: 'Главная', en: 'Overview', uz: 'Bosh sahifa' }), icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/admin/analytics', label: pickText(lang, { ru: 'Аналитика', en: 'Analytics', uz: 'Analitika' }), icon: <BarChart3 className="w-4 h-4" /> },
    { to: '/admin/users', label: pickText(lang, { ru: 'Пользователи', en: 'Users', uz: 'Foydalanuvchilar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/admin/organizers', label: pickText(lang, { ru: 'Организаторы', en: 'Organizers', uz: 'Tashkilotchilar' }), icon: <UserCheck className="w-4 h-4" /> },
    { to: '/admin/judges', label: pickText(lang, { ru: 'Жюри', en: 'Judges', uz: 'Hakamlar' }), icon: <Gavel className="w-4 h-4" /> },
    { to: '/admin/hackathons', label: pickText(lang, { ru: 'Хакатоны', en: 'Hackathons', uz: 'Xakatonlar' }), icon: <Calendar className="w-4 h-4" /> },
    { to: '/admin/categories', label: pickText(lang, { ru: 'Категории', en: 'Categories', uz: 'Kategoriyalar' }), icon: <Tags className="w-4 h-4" /> },
    { to: '/admin/teams', label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/admin/projects', label: pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' }), icon: <FolderGit2 className="w-4 h-4" /> },
    { to: '/admin/registrations', label: pickText(lang, { ru: 'Регистрации', en: 'Registrations', uz: 'Arizalar' }), icon: <FileText className="w-4 h-4" /> },
    { to: '/admin/certificates', label: pickText(lang, { ru: 'Сертификаты', en: 'Certificates', uz: 'Sertifikatlar' }), icon: <Award className="w-4 h-4" /> },
    { to: '/admin/finance', label: pickText(lang, { ru: 'Финансы', en: 'Finance', uz: 'Moliya' }), icon: <Wallet className="w-4 h-4" /> },
    { to: '/admin/payments', label: pickText(lang, { ru: 'Платежи', en: 'Payments', uz: "To‘lovlar" }), icon: <CreditCard className="w-4 h-4" /> },
    { to: '/admin/refunds', label: pickText(lang, { ru: 'Возвраты', en: 'Refunds', uz: 'Qaytarishlar' }), icon: <RotateCcw className="w-4 h-4" /> },
    { to: '/admin/payouts', label: pickText(lang, { ru: 'Выплаты', en: 'Payouts', uz: 'Yechib olish' }), icon: <Wallet className="w-4 h-4" /> },
    { to: '/admin/coupons', label: pickText(lang, { ru: 'Промокоды', en: 'Coupons', uz: 'Promokodlar' }), icon: <Tag className="w-4 h-4" /> },
    { to: '/admin/notifications', label: pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' }), icon: <Bell className="w-4 h-4" /> },
    { to: '/admin/content', label: pickText(lang, { ru: 'Баннеры', en: 'Banners', uz: 'Bannerlar' }), icon: <Megaphone className="w-4 h-4" /> },
    { to: '/admin/pricing', label: pickText(lang, { ru: 'Тарифы', en: 'Pricing', uz: 'Tariflar' }), icon: <CreditCard className="w-4 h-4" /> },
    { to: '/admin/settings', label: pickText(lang, { ru: 'Настройки', en: 'Settings', uz: 'Sozlamalar' }), icon: <Settings className="w-4 h-4" /> },
    { to: '/admin/audit-logs', label: pickText(lang, { ru: 'Журнал действий', en: 'Audit Logs', uz: 'Harakatlar jurnali' }), icon: <ScrollText className="w-4 h-4" /> },
  ];

  const [userSearch, setUserSearch] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('15');
  const [couponDesc, setCouponDesc] = useState('');
  const [notifUserId, setNotifUserId] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [commissionInput, setCommissionInput] = useState(String(settings.commissionPct));
  const [announcementInput, setAnnouncementInput] = useState(settings.announcement);
  const [defaultCurrencyInput, setDefaultCurrencyInput] = useState<CurrencyCode>(settings.defaultCurrency);
  const [confirmState, setConfirmState] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const totalUsdMinor = useMemo(
    () => payments.filter((p) => p.currency === 'USD' && p.status === 'SUCCEEDED').reduce((a, p) => a + p.grossMinor, 0),
    [payments],
  );
  const totalUzsMinor = useMemo(
    () => payments.filter((p) => p.currency === 'UZS' && p.status === 'SUCCEEDED').reduce((a, p) => a + p.grossMinor, 0),
    [payments],
  );
  const pendingPayments = payments.filter((p) => p.status === 'PENDING').length;

  // Real chart computed strictly from live Firestore registrations & succeeded USD payments
  const analyticsChart = useMemo(() => {
    const map = new Map<string, { month: string; registrations: number; usd: number }>();
    registrations.forEach((r) => {
      const ts = Date.parse(r.createdAt || '');
      if (Number.isNaN(ts)) return;
      const d = new Date(ts);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const row = map.get(key) || { month: key, registrations: 0, usd: 0 };
      row.registrations += 1;
      map.set(key, row);
    });
    payments
      .filter((p) => p.status === 'SUCCEEDED' && p.currency === 'USD')
      .forEach((p) => {
        const ts = Date.parse(p.createdAt || '');
        if (Number.isNaN(ts)) return;
        const d = new Date(ts);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const row = map.get(key) || { month: key, registrations: 0, usd: 0 };
        row.usd += p.grossMinor / 100;
        map.set(key, row);
      });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [registrations, payments]);

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(userSearch.toLowerCase()),
      ),
    [users, userSearch],
  );

  const isOwnerProtected = (u: UserProfile) =>
    u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() || (u.role === 'SUPER_ADMIN' && !isSuperAdmin);

  const activeNav = navItems.find((n) => n.to === `/admin${subPath ? `/${subPath}` : ''}`);

  const handleConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'seed') {
        const res = await seedInitialDataToFirestore();
        showToast(res.message, res.ok ? 'success' : 'error');
      } else if (confirmState.kind === 'deleteHack') {
        await deleteHackathon(confirmState.target.id);
        showToast(pickText(lang, { ru: 'Хакатон удалён.', en: 'Hackathon deleted.', uz: "Xakaton o‘chirildi." }), 'success');
      } else if (confirmState.kind === 'deleteCat') {
        await deleteCategory(confirmState.id);
        showToast(pickText(lang, { ru: 'Категория удалена.', en: 'Category deleted.', uz: "Kategoriya o‘chirildi." }), 'success');
      } else if (confirmState.kind === 'toggleUser') {
        const nextStatus = confirmState.target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        const res = await updateUserStatus(confirmState.target.uid, nextStatus);
        showToast(
          res.ok
            ? pickText(lang, { ru: 'Статус пользователя обновлён.', en: 'User status updated.', uz: 'Holat yangilandi.' })
            : pickText(lang, { ru: 'Недостаточно прав (защищённый аккаунт).', en: 'Action blocked (protected account).', uz: 'Himoyalangan hisob.' }),
          res.ok ? 'success' : 'error',
        );
      } else if (confirmState.kind === 'refund') {
        const res = await refundPayment(confirmState.paymentId);
        showToast(
          res.ok
            ? pickText(lang, { ru: 'Возврат выполнен.', en: 'Refund issued.', uz: 'Qaytarish bajarildi.' })
            : pickText(lang, { ru: `Ошибка возврата: ${res.error || 'unknown'}`, en: `Refund error: ${res.error || 'unknown'}`, uz: 'Xatolik yuz berdi' }),
          res.ok ? 'success' : 'error',
        );
      }
    } catch {
      showToast(
        pickText(lang, { ru: 'Операция не выполнена. Проверьте права доступа.', en: 'Operation failed.', uz: 'Amal bajarilmadi.' }),
        'error',
      );
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  return (
    <DashboardShell
      workspaceTitle={pickText(lang, { ru: 'Админ', en: 'Admin', uz: 'Admin' })}
      breadcrumb={activeNav?.label || pickText(lang, { ru: 'Главная', en: 'Overview', uz: 'Bosh sahifa' })}
      navItems={navItems}
      headerActions={
        <Button size="sm" variant="outline" onClick={() => setConfirmState({ kind: 'seed' })}>
          <Database className="w-3.5 h-3.5" />
          {pickText(lang, { ru: 'Заполнить демо', en: 'Seed Demo', uz: 'Demo yuklash' })}
        </Button>
      }
    >
      {(section === 'overview' || section === 'analytics') && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: pickText(lang, { ru: 'Пользователи', en: 'Total Users', uz: 'Foydalanuvchilar' }), value: String(users.length), sub: `${registrations.length} ${pickText(lang, { ru: 'рег.', en: 'regs', uz: 'ariza' })}`, color: 'text-[#00F0FF]' },
              { label: pickText(lang, { ru: 'Хакатоны', en: 'Hackathons', uz: 'Xakatonlar' }), value: String(hackathons.length), sub: `${teams.length} ${pickText(lang, { ru: 'команд', en: 'teams', uz: 'jamoa' })}`, color: 'text-[#FF008C]' },
              { label: pickText(lang, { ru: 'Оплачено (USD)', en: 'Settled (USD)', uz: 'Yakunlangan (USD)' }), value: formatMoney(totalUsdMinor, 'USD'), sub: `${pendingPayments} ${pickText(lang, { ru: 'в ожидании', en: 'pending', uz: 'kutilmoqda' })}`, color: 'text-[#00E5A0]' },
              { label: pickText(lang, { ru: 'Оплачено (UZS)', en: 'Settled (UZS)', uz: 'Yakunlangan (UZS)' }), value: formatMoney(totalUzsMinor, 'UZS'), sub: `${submissions.length} ${pickText(lang, { ru: 'проектов', en: 'projects', uz: 'loyiha' })}`, color: 'text-[#C4B5FD]' },
            ].map((k) => (
              <Card key={k.label} className="p-5">
                <div className="text-xs text-[#B9B5CC]">{k.label}</div>
                <div className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${k.color}`}>{k.value}</div>
                <div className="text-[11px] text-[#B9B5CC]/70 mt-1">{k.sub}</div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {pickText(lang, { ru: 'Динамика выручки и регистраций', en: 'Revenue & Registrations', uz: 'Daromad va arizalar dinamikasi' })}
                </h2>
                <span className="text-xs font-mono text-[#B9B5CC]">Firestore</span>
              </div>
              {analyticsChart.length === 0 ? (
                <EmptyState
                  title={pickText(lang, { ru: 'Данных для аналитики пока нет', en: 'No analytics data yet', uz: "Analitika ma’lumoti yo‘q" })}
                  description={pickText(lang, {
                    ru: 'Графики формируются исключительно из реальных записей регистраций и оплат в Firestore.',
                    en: 'Charts are built exclusively from real Firestore registrations and payments.',
                    uz: 'Grafiklar faqat haqiqiy Firestore yozuvlari asosida tuziladi.',
                  })}
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsChart}>
                      <defs>
                        <linearGradient id="neonRevGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#00F0FF" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.18)" vertical={false} />
                      <XAxis dataKey="month" stroke="#B9B5CC" fontSize={12} />
                      <YAxis stroke="#B9B5CC" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D0918',
                          borderColor: 'rgba(139,92,246,0.45)',
                          color: '#FFFFFF',
                          borderRadius: '10px',
                        }}
                      />
                      <Area type="monotone" dataKey="registrations" stroke="#FF008C" strokeWidth={2} fill="none" isAnimationActive={false} />
                      <Area type="monotone" dataKey="usd" stroke="#00F0FF" strokeWidth={2} fill="url(#neonRevGrad)" isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Последние действия', en: 'Recent Audit Activity', uz: 'So‘nggi harakatlar' })}
              </h2>
              {auditLogs.length === 0 ? (
                <EmptyState title={pickText(lang, { ru: 'Журнал пуст', en: 'No logs yet', uz: 'Jurnal bo‘sh' })} />
              ) : (
                <div className="divide-y divide-white/5 text-xs">
                  {auditLogs.slice(0, 6).map((log) => (
                    <div key={log.id} className="py-3 space-y-0.5">
                      <div className="font-mono text-[#00F0FF]">{log.action}</div>
                      <div className="text-white">{log.details}</div>
                      <div className="text-[#B9B5CC]/70">{log.actorEmail}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {(section === 'users' || section === 'organizers' || section === 'judges') && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-white">
              {section === 'organizers'
                ? pickText(lang, { ru: 'Организаторы', en: 'Organizers', uz: 'Tashkilotchilar' })
                : section === 'judges'
                  ? pickText(lang, { ru: 'Жюри', en: 'Judges', uz: 'Hakamlar' })
                  : pickText(lang, { ru: 'Пользователи', en: 'Users', uz: 'Foydalanuvchilar' })}
            </h1>
            <Input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={pickText(lang, { ru: 'Поиск по имени или email...', en: 'Search name or email...', uz: 'Ism yoki email...' })}
              className="sm:w-72"
            />
          </div>

          <DataTable
            rows={filteredUsers.filter((u) =>
              section === 'organizers'
                ? u.role === 'ORGANIZER'
                : section === 'judges'
                  ? u.role === 'JUDGE'
                  : true,
            )}
            emptyTitle={pickText(lang, { ru: 'Пользователи не найдены', en: 'No users found', uz: 'Foydalanuvchilar topilmadi' })}
            columns={[
              {
                key: 'user',
                header: pickText(lang, { ru: 'Пользователь', en: 'User', uz: 'Foydalanuvchi' }),
                render: (u) => (
                  <div>
                    <div className="font-semibold text-white">{u.displayName}</div>
                    <div className="text-xs text-[#B9B5CC]">{u.email}</div>
                  </div>
                ),
              },
              {
                key: 'role',
                header: pickText(lang, { ru: 'Роль', en: 'Role', uz: 'Rol' }),
                render: (u) => (
                  <select
                    aria-label={`Role for ${u.displayName}`}
                    disabled={isOwnerProtected(u)}
                    value={u.role}
                    onChange={async (e) => {
                      const nextRole = e.target.value as UserRole;
                      const res = await updateUserRole(u.uid, nextRole);
                      showToast(
                        res.ok
                          ? pickText(lang, { ru: `Роль обновлена: ${getRoleLabel(nextRole, lang)}`, en: `Role updated: ${nextRole}`, uz: 'Rol yangilandi' })
                          : pickText(lang, { ru: 'Нельзя изменить роль защищённого аккаунта.', en: 'Cannot modify protected account role.', uz: 'Himoyalangan hisob.' }),
                        res.ok ? 'success' : 'error',
                      );
                    }}
                    className="px-2.5 py-1.5 text-xs bg-[#0D0918] border border-[#8B5CF6]/30 rounded-lg text-white disabled:opacity-50"
                  >
                    {(['USER', 'PARTICIPANT', 'ORGANIZER', 'JUDGE', 'ADMIN', 'SUPER_ADMIN'] as UserRole[]).map((r) => (
                      <option key={r} value={r} disabled={r === 'SUPER_ADMIN' && !isSuperAdmin}>
                        {getRoleLabel(r, lang)}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (u) => (
                  <Badge tone={u.status === 'ACTIVE' ? 'success' : u.status === 'BANNED' ? 'error' : 'warning'}>
                    {getAccountStatusLabel(u.status, lang)}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (u) =>
                  isOwnerProtected(u) ? (
                    <Badge tone="purple">{pickText(lang, { ru: 'Защищён', en: 'Protected', uz: 'Himoyalangan' })}</Badge>
                  ) : (
                    <Button size="sm" variant="danger" onClick={() => setConfirmState({ kind: 'toggleUser', target: u })}>
                      {u.status === 'ACTIVE'
                        ? pickText(lang, { ru: 'Приостановить', en: 'Suspend', uz: "To‘xtatish" })
                        : pickText(lang, { ru: 'Восстановить', en: 'Restore', uz: 'Tiklash' })}
                    </Button>
                  ),
              },
            ]}
          />
        </div>
      )}

      {section === 'hackathons' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Управление хакатонами', en: 'Hackathons', uz: 'Xakatonlar' })}
          </h1>
          <DataTable
            rows={hackathons}
            emptyTitle={pickText(lang, { ru: 'Хакатонов пока нет', en: 'No hackathons yet', uz: "Xakatonlar yo‘q" })}
            columns={[
              {
                key: 'title',
                header: pickText(lang, { ru: 'Название', en: 'Title', uz: 'Nomi' }),
                render: (h) => (
                  <div>
                    <div className="font-semibold text-white">{h.title}</div>
                    <div className="text-xs text-[#B9B5CC]">{h.organizerName}</div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (h) => (
                  <Badge tone={getHackathonStatusTone(h.status)}>
                    {getHackathonStatusLabel(h.status, lang)}
                  </Badge>
                ),
              },
              {
                key: 'regs',
                header: pickText(lang, { ru: 'Участников', en: 'Registered', uz: "Ro‘yxatda" }),
                align: 'right',
                render: (h) => <span className="font-mono text-[#00F0FF]">{h.registeredCount}</span>,
              },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (h) => (
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await updateHackathonStatus(h.id, h.status === 'PUBLISHED' ? 'REGISTRATION_OPEN' : 'PUBLISHED');
                        showToast(pickText(lang, { ru: 'Статус обновлён.', en: 'Status updated.', uz: 'Holat yangilandi.' }), 'success');
                      }}
                    >
                      {pickText(lang, { ru: 'Статус', en: 'Toggle', uz: 'Holat' })}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmState({ kind: 'deleteHack', target: h })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === 'categories' && (
        <div className="space-y-6">
          <Card className="p-6 max-w-2xl space-y-4">
            <h1 className="font-display text-xl font-bold text-white">
              {pickText(lang, { ru: 'Добавить категорию', en: 'Create Category', uz: "Kategoriya qo‘shish" })}
            </h1>
            <form
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!catName.trim()) return;
                const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
                await createCategory({ slug, name: catName.trim(), description: catDesc.trim() });
                setCatName('');
                setCatDesc('');
                showToast(pickText(lang, { ru: 'Категория создана.', en: 'Category created.', uz: 'Kategoriya yaratildi.' }), 'success');
              }}
            >
              <Input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="AI & Agents" />
              <Input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder={pickText(lang, { ru: 'Описание', en: 'Description', uz: 'Tavsif' })} />
              <div className="sm:col-span-2">
                <Button type="submit">{pickText(lang, { ru: 'Создать категорию', en: 'Add Category', uz: "Qo‘shish" })}</Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <Card key={cat.id} className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display font-bold text-white">{cat.name}</h2>
                    <span className="font-mono text-xs text-[#00F0FF]">{cat.hackathonCount}</span>
                  </div>
                  <p className="text-xs text-[#B9B5CC]">{cat.description}</p>
                </div>
                <div className="flex justify-end pt-2 border-t border-white/10">
                  <Button size="sm" variant="danger" onClick={() => setConfirmState({ kind: 'deleteCat', id: cat.id, name: cat.name })}>
                    <Trash2 className="w-3.5 h-3.5" />
                    {pickText(lang, { ru: 'Удалить', en: 'Delete', uz: "O‘chirish" })}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {section === 'teams' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Все команды', en: 'Teams', uz: 'Jamoalar' })}
          </h1>
          <DataTable
            rows={teams}
            emptyTitle={pickText(lang, { ru: 'Команд пока нет', en: 'No teams yet', uz: "Jamoalar yo‘q" })}
            columns={[
              { key: 'name', header: pickText(lang, { ru: 'Команда', en: 'Team', uz: 'Jamoa' }), render: (tm) => <span className="font-semibold text-white">{tm.name}</span> },
              { key: 'event', header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }), render: (tm) => <span className="text-[#B9B5CC]">{tm.hackathonTitle}</span> },
              { key: 'code', header: pickText(lang, { ru: 'Код', en: 'Invite', uz: 'Kod' }), render: (tm) => <span className="font-mono text-xs text-[#00F0FF]">{tm.inviteCode}</span> },
              { key: 'size', header: pickText(lang, { ru: 'Состав', en: 'Members', uz: "A’zolar" }), align: 'right', render: (tm) => <span className="font-mono text-white">{tm.memberIds.length}/{tm.maxSize}</span> },
            ]}
          />
        </div>
      )}

      {section === 'projects' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Модерация проектов', en: 'Projects', uz: 'Loyihalar' })}
          </h1>
          <DataTable
            rows={submissions}
            emptyTitle={pickText(lang, { ru: 'Проектов пока нет', en: 'No submissions yet', uz: "Loyihalar yo‘q" })}
            columns={[
              {
                key: 'title',
                header: pickText(lang, { ru: 'Проект', en: 'Project', uz: 'Loyiha' }),
                render: (s) => (
                  <div>
                    <div className="font-semibold text-white">{s.title}</div>
                    <div className="text-xs text-[#B9B5CC]">{s.teamName} · {s.hackathonTitle}</div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }),
                render: (s) => (
                  <select
                    value={s.status}
                    onChange={async (e) => {
                      const next = e.target.value as SubmissionRecord['status'];
                      await updateSubmission(s.id, { status: next });
                      showToast(pickText(lang, { ru: 'Статус проекта обновлён.', en: 'Project status updated.', uz: 'Holat yangilandi.' }), 'success');
                    }}
                    className="px-2.5 py-1 text-xs bg-[#0D0918] border border-[#8B5CF6]/30 rounded-lg text-white"
                  >
                    {(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'FINALIST', 'WINNER'] as SubmissionRecord['status'][]).map((st) => (
                      <option key={st} value={st}>
                        {getSubmissionStatusLabel(st, lang)}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                key: 'score',
                header: pickText(lang, { ru: 'Балл', en: 'Score', uz: 'Ball' }),
                align: 'right',
                render: (s) => <span className="font-mono text-[#00F0FF]">{s.averageScore.toFixed(1)}</span>,
              },
            ]}
          />
        </div>
      )}

      {section === 'registrations' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Все регистрации', en: 'Registrations', uz: 'Arizalar' })}
          </h1>
          <DataTable
            rows={registrations}
            emptyTitle={pickText(lang, { ru: 'Регистраций пока нет', en: 'No registrations yet', uz: "Arizalar yo‘q" })}
            columns={[
              {
                key: 'user',
                header: pickText(lang, { ru: 'Участник', en: 'Participant', uz: 'Ishtirokchi' }),
                render: (r) => (
                  <div>
                    <div className="font-semibold text-white">{r.userName}</div>
                    <div className="text-xs text-[#B9B5CC]">{r.userEmail}</div>
                  </div>
                ),
              },
              { key: 'event', header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }), render: (r) => <span className="text-[#B9B5CC]">{r.hackathonTitle}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (r) => <Badge tone={r.status === 'CONFIRMED' ? 'success' : 'cyan'}>{r.status}</Badge> },
              { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (r) => <span className="font-mono text-white">{formatMoney(r.totalAmountMinor, r.currency)}</span> },
            ]}
          />
        </div>
      )}

      {section === 'finance' && <AdminFinanceSection />}

      {(section === 'payments' || section === 'refunds') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-white">
              {section === 'refunds'
                ? pickText(lang, { ru: 'Возвраты', en: 'Refunds', uz: 'Qaytarishlar' })
                : pickText(lang, { ru: 'Платежи', en: 'Payments', uz: "To‘lovlar" })}
            </h1>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadCsvFile('hackarena-transactions.csv', [
                  ['Invoice', 'Provider', 'Mode', 'Currency', 'Gross', 'Commission', 'Status'],
                  ...payments.map((p) => [
                    p.invoiceNumber,
                    p.provider,
                    p.mode,
                    p.currency,
                    String(p.grossMinor),
                    String(p.commissionMinor),
                    p.status,
                  ]),
                ])
              }
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.exportCsv}
            </Button>
          </div>
          <DataTable
            rows={payments.filter((p) => (section === 'refunds' ? p.status === 'REFUNDED' || p.status === 'SUCCEEDED' : true))}
            emptyTitle={pickText(lang, { ru: 'Транзакций пока нет', en: 'No transactions yet', uz: "Tranzaksiyalar yo‘q" })}
            columns={[
              { key: 'inv', header: pickText(lang, { ru: 'Счёт', en: 'Invoice', uz: 'Hisob' }), render: (p) => <span className="font-mono text-xs text-white">{p.invoiceNumber}</span> },
              { key: 'prov', header: pickText(lang, { ru: 'Провайдер', en: 'Provider', uz: 'Provayder' }), render: (p) => <span className="text-[#B9B5CC]">{p.provider} ({p.mode})</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (p) => <Badge tone={p.status === 'SUCCEEDED' ? 'success' : p.status === 'REFUNDED' ? 'error' : 'warning'}>{p.status}</Badge> },
              { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (p) => <span className="font-mono text-white">{formatMoney(p.grossMinor, p.currency)}</span> },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (p) =>
                  p.status === 'SUCCEEDED' ? (
                    <Button size="sm" variant="danger" onClick={() => setConfirmState({ kind: 'refund', paymentId: p.id, invoice: p.invoiceNumber })}>
                      {pickText(lang, { ru: 'Возврат', en: 'Refund', uz: 'Qaytarish' })}
                    </Button>
                  ) : (
                    <span className="text-xs text-[#B9B5CC]/50">—</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {section === 'payouts' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Выплаты организаторам', en: 'Payouts', uz: "To‘lov so‘rovlari" })}
          </h1>
          <DataTable
            rows={payouts}
            emptyTitle={pickText(lang, { ru: 'Запросов на выплату нет', en: 'No payout requests', uz: "So‘rovlar yo‘q" })}
            columns={[
              { key: 'org', header: pickText(lang, { ru: 'Организатор', en: 'Organizer', uz: 'Tashkilotchi' }), render: (po) => <span className="font-semibold text-white">{po.organizerName}</span> },
              { key: 'ref', header: pickText(lang, { ru: 'Референс', en: 'Reference', uz: 'Ref' }), render: (po) => <span className="font-mono text-xs text-[#B9B5CC]">{po.reference}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (po) => <Badge tone={po.status === 'PAID' ? 'success' : po.status === 'REJECTED' ? 'error' : 'warning'}>{po.status}</Badge> },
              { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (po) => <span className="font-mono text-white">{formatMoney(po.amountMinor, po.currency)}</span> },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (po) =>
                  po.status === 'PENDING' ? (
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="secondary" onClick={() => void updatePayoutStatus(po.id, 'PAID')}>
                        {pickText(lang, { ru: 'Выплачено', en: 'Mark Paid', uz: "To‘landi" })}
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => void updatePayoutStatus(po.id, 'REJECTED')}>
                        {pickText(lang, { ru: 'Отклонить', en: 'Reject', uz: 'Rad etish' })}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#B9B5CC]/60">—</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {section === 'coupons' && (
        <div className="space-y-6">
          <Card className="p-6 max-w-3xl">
            <form
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!couponCode.trim()) return;
                await createCoupon({
                  code: couponCode.trim().toUpperCase(),
                  discountPct: Math.max(1, Math.min(100, Number(couponPct || 10))),
                  maxUses: 100,
                  active: true,
                  description: couponDesc.trim() || `${couponPct}% discount`,
                  expiresAt: '2027-12-31',
                });
                setCouponCode('');
                setCouponDesc('');
                showToast(pickText(lang, { ru: 'Промокод создан.', en: 'Coupon created.', uz: 'Promokod yaratildi.' }), 'success');
              }}
            >
              <Input required label={pickText(lang, { ru: 'Код', en: 'Code', uz: 'Kod' })} value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="NEON2027" className="uppercase font-mono" />
              <Input type="number" min="1" max="100" label={pickText(lang, { ru: 'Скидка %', en: 'Discount %', uz: 'Chegirma %' })} value={couponPct} onChange={(e) => setCouponPct(e.target.value)} />
              <Input label={pickText(lang, { ru: 'Описание', en: 'Description', uz: 'Tavsif' })} value={couponDesc} onChange={(e) => setCouponDesc(e.target.value)} />
              <Button type="submit">{pickText(lang, { ru: 'Создать', en: 'Create', uz: 'Yaratish' })}</Button>
            </form>
          </Card>

          <DataTable
            rows={coupons}
            emptyTitle={pickText(lang, { ru: 'Промокодов пока нет', en: 'No coupons yet', uz: "Promokodlar yo‘q" })}
            columns={[
              { key: 'code', header: pickText(lang, { ru: 'Код', en: 'Code', uz: 'Kod' }), render: (c) => <span className="font-mono font-bold text-white">{c.code}</span> },
              { key: 'pct', header: pickText(lang, { ru: 'Скидка', en: 'Discount', uz: 'Chegirma' }), render: (c) => <span className="font-mono text-[#00F0FF]">{c.discountPct}%</span> },
              { key: 'use', header: pickText(lang, { ru: 'Использовано', en: 'Usage', uz: 'Ishlatilgan' }), render: (c) => <span className="font-mono text-[#B9B5CC]">{c.usedCount}/{c.maxUses}</span> },
              { key: 'active', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (c) => <Badge tone={c.active ? 'success' : 'neutral'}>{c.active ? pickText(lang, { ru: 'Активен', en: 'Active', uz: 'Faol' }) : pickText(lang, { ru: 'Отключён', en: 'Off', uz: "O‘chiq" })}</Badge> },
              { key: 'act', header: pickText(lang, { ru: 'Действие', en: 'Action', uz: 'Amal' }), align: 'right', render: (c) => <Button size="sm" variant="outline" onClick={() => void toggleCoupon(c.id)}>{c.active ? pickText(lang, { ru: 'Выкл.', en: 'Disable', uz: "O‘chirish" }) : pickText(lang, { ru: 'Вкл.', en: 'Enable', uz: 'Yoqish' })}</Button> },
            ]}
          />
        </div>
      )}

      {section === 'notifications' && (
        <Card className="p-6 max-w-2xl space-y-4">
          <h1 className="font-display text-xl font-bold text-white">
            {pickText(lang, { ru: 'Отправить уведомление пользователю', en: 'Send Notification', uz: 'Bildirishnoma yuborish' })}
          </h1>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!notifTitle.trim() || !notifBody.trim() || !notifUserId) return;
              await addNotification(notifUserId, notifTitle.trim(), notifBody.trim(), 'SYSTEM');
              setNotifTitle('');
              setNotifBody('');
              showToast(pickText(lang, { ru: 'Уведомление отправлено.', en: 'Notification sent.', uz: 'Yuborildi.' }), 'success');
            }}
          >
            <Select required label={pickText(lang, { ru: 'Получатель', en: 'Recipient', uz: 'Qabul qiluvchi' })} value={notifUserId} onChange={(e) => setNotifUserId(e.target.value)}>
              <option value="">{pickText(lang, { ru: 'Выберите пользователя', en: 'Select user', uz: 'Foydalanuvchi tanlang' })}</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.displayName} ({u.email})
                </option>
              ))}
            </Select>
            <Input required label={pickText(lang, { ru: 'Заголовок', en: 'Title', uz: 'Sarlavha' })} value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} />
            <Textarea required rows={4} label={pickText(lang, { ru: 'Текст', en: 'Message', uz: 'Matn' })} value={notifBody} onChange={(e) => setNotifBody(e.target.value)} />
            <Button type="submit">{pickText(lang, { ru: 'Отправить', en: 'Send', uz: 'Yuborish' })}</Button>
          </form>
        </Card>
      )}

      {section === 'audit-logs' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Журнал действий', en: 'Audit Logs', uz: 'Harakatlar jurnali' })}
          </h1>
          {auditLogs.length === 0 ? (
            <EmptyState title={pickText(lang, { ru: 'Записей в журнале нет', en: 'No audit logs', uz: 'Jurnal bo‘sh' })} />
          ) : (
            <Card className="divide-y divide-white/5 text-sm">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-mono text-xs text-[#00F0FF]">{log.action}</div>
                    <div className="text-white">{log.details}</div>
                    <div className="text-xs text-[#B9B5CC]">
                      {log.actorEmail} · {log.targetType}/{log.targetId}
                    </div>
                  </div>
                  <div className="font-mono text-xs text-[#B9B5CC]/70 shrink-0">
                    {formatShortDate(log.createdAt, lang)}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {(section === 'settings' || section === 'content' || section === 'pricing') && (
        <Card className="p-6 max-w-2xl space-y-5">
          <h1 className="font-display text-xl font-bold text-white">
            {section === 'content'
              ? pickText(lang, { ru: 'Баннер главной страницы', en: 'Homepage Banner', uz: 'Bosh sahifa banneri' })
              : section === 'pricing'
                ? pickText(lang, { ru: 'Тарифы и комиссия', en: 'Pricing & Commission', uz: 'Tariflar va komissiya' })
                : pickText(lang, { ru: 'Настройки платформы', en: 'Platform Settings', uz: 'Platforma sozlamalari' })}
          </h1>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await updateSettings({
                commissionPct: Math.max(0, Math.min(50, Number(commissionInput))),
                defaultCurrency: defaultCurrencyInput,
                announcement: announcementInput.trim(),
              });
              showToast(
                pickText(lang, { ru: 'Настройки сохранены в Firestore.', en: 'Settings saved to Firestore.', uz: 'Sozlamalar saqlandi.' }),
                'success',
              );
            }}
          >
            <Input
              label={pickText(lang, { ru: 'Объявление на главной (баннер)', en: 'Homepage Announcement Banner', uz: 'Bosh sahifa e’loni' })}
              value={announcementInput}
              onChange={(e) => setAnnouncementInput(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="number"
                min="0"
                max="50"
                label={pickText(lang, { ru: 'Комиссия платформы (%)', en: 'Platform Commission (%)', uz: 'Komissiya (%)' })}
                value={commissionInput}
                onChange={(e) => setCommissionInput(e.target.value)}
              />
              <Select
                label={pickText(lang, { ru: 'Валюта по умолчанию', en: 'Default Currency', uz: 'Asosiy valyuta' })}
                value={defaultCurrencyInput}
                onChange={(e) => setDefaultCurrencyInput(e.target.value as CurrencyCode)}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="UZS">UZS</option>
              </Select>
            </div>
            <Button type="submit">{t.common.save}</Button>
          </form>
        </Card>
      )}

      {section === 'certificates' && <AdminCertificatesSection />}

      <ConfirmDialog
        open={Boolean(confirmState)}
        loading={confirmBusy}
        danger={confirmState?.kind === 'deleteHack' || confirmState?.kind === 'deleteCat' || confirmState?.kind === 'toggleUser' || confirmState?.kind === 'refund'}
        title={
          confirmState?.kind === 'seed'
            ? pickText(lang, { ru: 'Заполнить пустую базу демо-данными?', en: 'Seed empty database?', uz: "Bo‘sh bazani to‘ldirish?" })
            : confirmState?.kind === 'deleteHack'
              ? pickText(lang, { ru: 'Удалить хакатон?', en: 'Delete hackathon?', uz: "Xakatonni o‘chirish?" })
              : confirmState?.kind === 'deleteCat'
                ? pickText(lang, { ru: 'Удалить категорию?', en: 'Delete category?', uz: "Kategoriyani o‘chirish?" })
                : confirmState?.kind === 'toggleUser'
                  ? pickText(lang, { ru: 'Изменить статус аккаунта?', en: 'Change account status?', uz: "Hisob holatini o‘zgartirish?" })
                  : pickText(lang, { ru: 'Выполнить возврат платежа?', en: 'Issue full refund?', uz: "To‘lovni qaytarish?" })
        }
        description={
          confirmState?.kind === 'seed'
            ? pickText(lang, {
                ru: 'Запись произойдёт только если коллекция hackathons пуста. Существующие данные не удаляются.',
                en: 'Runs only if the hackathons collection is empty. Existing records are never deleted.',
                uz: "Faqat hackathons kolleksiyasi bo‘sh bo‘lsa bajariladi.",
              })
            : confirmState?.kind === 'deleteHack'
              ? `«${confirmState.target.title}»`
              : confirmState?.kind === 'deleteCat'
                ? `«${confirmState.name}»`
                : confirmState?.kind === 'toggleUser'
                  ? `${confirmState.target.displayName} (${confirmState.target.email})`
                  : confirmState?.kind === 'refund'
                    ? confirmState.invoice
                    : ''
        }
        confirmLabel={pickText(lang, { ru: 'Подтвердить', en: 'Confirm', uz: 'Tasdiqlash' })}
        cancelLabel={t.common.cancel}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => void handleConfirm()}
      />
    </DashboardShell>
  );
}
