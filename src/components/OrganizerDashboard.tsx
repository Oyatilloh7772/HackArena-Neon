import { useMemo, useState } from 'react';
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
  CreditCard,
  Download,
  Edit3,
  FolderGit2,
  LayoutDashboard,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from './DashboardShell.tsx';
import { OrganizerCertificatesSection } from './OrganizerCertificatesSection.tsx';
import { CapacityMeter } from './CapacityMeter.tsx';
import { validateLimitReduction } from '../lib/capacity.ts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatMoney, type CurrencyCode } from '../lib/pricing.ts';
import { isValidHttpUrl } from '../lib/workspaces.ts';
import {
  downloadCsvFile,
  getFormatLabel,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  getSubmissionStatusLabel,
  pickText,
} from '../lib/i18nHelpers.ts';
import type { Hackathon, HackathonStatus } from '../types/hackarena.ts';

export function OrganizerDashboard({ subPath }: { subPath: string }) {
  const { t, lang } = useI18n();
  const {
    hackathons: allHackathons,
    categories,
    registrations: allRegistrations,
    teams: allTeams,
    submissions: allSubmissions,
    payments: allPayments,
    payouts: allPayouts,
    createHackathon,
    updateHackathon,
    updateHackathonStatus,
    updateHackathonCapacity,
    toggleRegistrationCheckIn,
    decideRegistrationApproval,
    systemCapabilities,
    createPayoutRequest,
    addNotification,
  } = useData();
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { showToast } = useToast();

  const uid = firebaseUser?.uid || '';
  const hackathons = useMemo(
    () => (isAdmin ? allHackathons : allHackathons.filter((h) => h.organizerId === uid)),
    [allHackathons, isAdmin, uid],
  );
  const myHackIds = useMemo(() => new Set(hackathons.map((h) => h.id)), [hackathons]);
  const registrations = useMemo(
    () => (isAdmin ? allRegistrations : allRegistrations.filter((r) => myHackIds.has(r.hackathonId))),
    [allRegistrations, isAdmin, myHackIds],
  );
  const teams = useMemo(
    () => (isAdmin ? allTeams : allTeams.filter((tm) => myHackIds.has(tm.hackathonId))),
    [allTeams, isAdmin, myHackIds],
  );
  const submissions = useMemo(
    () => (isAdmin ? allSubmissions : allSubmissions.filter((s) => myHackIds.has(s.hackathonId))),
    [allSubmissions, isAdmin, myHackIds],
  );
  const payments = useMemo(
    () => (isAdmin ? allPayments : allPayments.filter((p) => myHackIds.has(p.hackathonId))),
    [allPayments, isAdmin, myHackIds],
  );
  const payouts = useMemo(
    () => (isAdmin ? allPayouts : allPayouts.filter((po) => po.organizerId === uid)),
    [allPayouts, isAdmin, uid],
  );

  const section = subPath || 'overview';
  const navItems: SidebarNavItem[] = [
    { to: '/organizer', label: pickText(lang, { ru: 'Обзор', en: 'Overview', uz: 'Umumiy' }), icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/organizer/hackathons', label: pickText(lang, { ru: 'Хакатоны', en: 'Hackathons', uz: 'Xakatonlar' }), icon: <Calendar className="w-4 h-4" /> },
    { to: '/organizer/participants', label: pickText(lang, { ru: 'Участники', en: 'Participants', uz: 'Ishtirokchilar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/organizer/teams', label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/organizer/projects', label: pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' }), icon: <FolderGit2 className="w-4 h-4" /> },
    { to: '/organizer/certificates', label: pickText(lang, { ru: 'Сертификаты', en: 'Certificates', uz: 'Sertifikatlar' }), icon: <Award className="w-4 h-4" /> },
    { to: '/organizer/finance', label: pickText(lang, { ru: 'Финансы', en: 'Finance', uz: 'Moliya' }), icon: <CreditCard className="w-4 h-4" /> },
    { to: '/organizer/payouts', label: pickText(lang, { ru: 'Выплаты', en: 'Payouts', uz: "To‘lovlar" }), icon: <Wallet className="w-4 h-4" /> },
    { to: '/organizer/notifications', label: pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' }), icon: <Bell className="w-4 h-4" /> },
  ];

  // Create hackathon state
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'AI & Agents');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [feeIndividual, setFeeIndividual] = useState('0');
  const [feeTeam, setFeeTeam] = useState('0');
  const [prizePool, setPrizePool] = useState('10000');
  const [format, setFormat] = useState<'Online' | 'Hybrid' | 'In-person'>('Online');
  const [location, setLocation] = useState('Online Worldwide');
  const [coverImage, setCoverImage] = useState('/images/hack_ai_summit_1798194335331.jpg');
  const [startDate, setStartDate] = useState('2027-03-14');
  const [endDate, setEndDate] = useState('2027-03-16');
  const [regOpenDate, setRegOpenDate] = useState('');
  const [regDeadline, setRegDeadline] = useState('2027-03-12');
  const [maxParticipants, setMaxParticipants] = useState('300');
  const [unlimitedParticipants, setUnlimitedParticipants] = useState(false);
  const [maxTeams, setMaxTeams] = useState('0');
  const [minTeamSize, setMinTeamSize] = useState('1');
  const [maxTeamSize, setMaxTeamSize] = useState('4');
  const [participationMode, setParticipationMode] = useState<'INDIVIDUAL' | 'TEAM' | 'BOTH'>('BOTH');
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [approvalMode, setApprovalMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [reservationTtlMinutes, setReservationTtlMinutes] = useState('30');
  const [creating, setCreating] = useState(false);

  // Edit hackathon modal
  const [editing, setEditing] = useState<Hackathon | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  // Payout state
  const [payoutAmount, setPayoutAmount] = useState('500');
  const [payoutMethod, setPayoutMethod] = useState('Bank Transfer');
  const [payoutCurrency, setPayoutCurrency] = useState<CurrencyCode>('USD');

  // Announcement state
  const [announceHackId, setAnnounceHackId] = useState('');
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceBody, setAnnounceBody] = useState('');
  const [sendingAnnounce, setSendingAnnounce] = useState(false);

  // Real financial KPIs computed strictly from live Firestore payments
  const settledUsd = payments.filter((p) => p.currency === 'USD' && p.status === 'SUCCEEDED');
  const grossUsd = settledUsd.reduce((s, p) => s + p.grossMinor, 0);
  const commissionUsd = settledUsd.reduce((s, p) => s + p.commissionMinor, 0);
  const netUsd = settledUsd.reduce((s, p) => s + p.netMinor, 0);
  const refundCount = payments.filter((p) => p.status === 'REFUNDED').length;

  const registrationsChartData = useMemo(() => {
    const counts = new Map<string, number>();
    registrations.forEach((r) => {
      const ts = Date.parse(r.createdAt || '');
      if (Number.isNaN(ts)) return;
      const d = new Date(ts);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));
  }, [registrations]);

  const activeNav = navItems.find((n) => n.to === `/organizer${subPath ? `/${subPath}` : ''}`);

  return (
    <DashboardShell
      workspaceTitle={pickText(lang, { ru: 'Организатор', en: 'Organizer', uz: 'Tashkilotchi' })}
      breadcrumb={activeNav?.label || pickText(lang, { ru: 'Обзор', en: 'Overview', uz: 'Umumiy' })}
      navItems={navItems}
      headerActions={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsvFile('hackarena-organizer-finance.csv', [
              ['Invoice', 'Event', 'Provider', 'Currency', 'Gross', 'Commission', 'Net', 'Status'],
              ...payments.map((p) => [
                p.invoiceNumber,
                p.hackathonTitle,
                p.provider,
                p.currency,
                String(p.grossMinor),
                String(p.commissionMinor),
                String(p.netMinor),
                p.status,
              ]),
            ])
          }
        >
          <Download className="w-3.5 h-3.5" />
          {t.common.exportCsv}
        </Button>
      }
    >
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: pickText(lang, { ru: 'Валовой доход (USD)', en: 'Gross Revenue (USD)', uz: 'Yalpi daromad (USD)' }), value: formatMoney(grossUsd, 'USD'), tone: 'text-[#00F0FF]' },
              { label: pickText(lang, { ru: 'Комиссия платформы', en: 'Platform Commission', uz: 'Platforma komissiyasi' }), value: formatMoney(commissionUsd, 'USD'), tone: 'text-[#C4B5FD]' },
              { label: pickText(lang, { ru: 'Чистый доход', en: 'Net Earnings', uz: 'Sof daromad' }), value: formatMoney(netUsd, 'USD'), tone: 'text-[#00E5A0]' },
              { label: pickText(lang, { ru: 'Возвраты', en: 'Refunds', uz: 'Qaytarishlar' }), value: String(refundCount), tone: 'text-[#FF416C]' },
            ].map((k) => (
              <Card key={k.label} className="p-5">
                <div className="text-xs text-[#B9B5CC]">{k.label}</div>
                <div className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${k.tone}`}>{k.value}</div>
              </Card>
            ))}
          </div>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                {pickText(lang, { ru: 'Регистрации по месяцам', en: 'Monthly Registrations', uz: 'Oylik arizalar' })}
              </h2>
              <span className="font-mono text-xs text-[#B9B5CC]">
                {registrations.length} {pickText(lang, { ru: 'всего', en: 'total', uz: 'jami' })}
              </span>
            </div>
            {registrationsChartData.length === 0 ? (
              <EmptyState
                title={pickText(lang, { ru: 'Данных для графика пока нет', en: 'No registration data yet', uz: "Grafik uchun ma’lumot yo‘q" })}
                description={pickText(lang, {
                  ru: 'График строится только по реальным записям из Firestore.',
                  en: 'Charts reflect live Firestore registration records only.',
                  uz: 'Grafik faqat haqiqiy Firestore yozuvlari asosida tuziladi.',
                })}
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registrationsChartData}>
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
                    <Bar dataKey="count" fill="#FF008C" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}

      {section === 'hackathons' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h1 className="font-display text-xl font-bold text-white">
              {pickText(lang, { ru: 'Создать хакатон', en: 'Create Hackathon', uz: 'Xakaton yaratish' })}
            </h1>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!title.trim()) return;
                if (coverImage.trim() && !coverImage.startsWith('/') && !isValidHttpUrl(coverImage)) {
                  showToast(
                    pickText(lang, { ru: 'Неверный URL обложки.', en: 'Invalid cover image URL.', uz: 'Muqova URL noto‘g‘ri.' }),
                    'error',
                  );
                  return;
                }
                setCreating(true);
                try {
                  const slugBase = title
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '') || 'event';
                  await createHackathon({
                    slug: `${slugBase}-${Math.floor(100 + Math.random() * 899)}`,
                    title: title.trim(),
                    tagline: tagline.trim() || 'Community competition hosted on HackArena.',
                    description: description.trim() || 'Details configured by the organizer.',
                    category: category || categories[0]?.name || 'AI & Agents',
                    organizerId: uid,
                    organizerName: profile?.displayName || firebaseUser?.email || 'Organizer',
                    coverImage: coverImage.trim() || '/images/hack_ai_summit_1798194335331.jpg',
                    status: 'PUBLISHED',
                    location: location.trim() || 'Online Worldwide',
                    format,
                    startDate,
                    endDate,
                    registrationDeadline: regDeadline,
                    currency,
                    feeIndividualMinor: Math.max(0, Math.round(Number(feeIndividual || 0) * 100)),
                    feeTeamMinor: Math.max(0, Math.round(Number(feeTeam || 0) * 100)),
                    earlyBirdDiscountPct: 0,
                    prizePoolMinor: Math.max(0, Math.round(Number(prizePool || 0) * 100)),
                    maxParticipants: unlimitedParticipants ? 0 : Math.max(1, Math.round(Number(maxParticipants || 100))),
                    unlimitedParticipants,
                    maxTeams: Math.max(0, Math.round(Number(maxTeams || 0))),
                    minTeamSize: Math.max(1, Math.round(Number(minTeamSize || 1))),
                    maxTeamSize: Math.max(Math.max(1, Number(minTeamSize || 1)), Math.round(Number(maxTeamSize || 4))),
                    participationMode,
                    registrationOpenDate: regOpenDate || undefined,
                    waitlistEnabled,
                    approvalMode,
                    reservationTtlMinutes: Math.max(5, Math.min(180, Math.round(Number(reservationTtlMinutes || 30)))),
                    rules: 'All submissions must be original work created during the competition.',
                    featured: false,
                  });
                  setTitle('');
                  setTagline('');
                  setDescription('');
                  showToast(
                    pickText(lang, { ru: 'Хакатон опубликован в каталоге!', en: 'Hackathon published to catalog!', uz: 'Xakaton nashr qilindi!' }),
                    'success',
                  );
                } catch {
                  showToast(
                    pickText(lang, { ru: 'Не удалось создать хакатон.', en: 'Failed to create hackathon.', uz: "Yaratib bo‘lmadi." }),
                    'error',
                  );
                } finally {
                  setCreating(false);
                }
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input
                    required
                    label={pickText(lang, { ru: 'Название', en: 'Title', uz: 'Nomi' })}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <Select
                  label={pickText(lang, { ru: 'Категория', en: 'Category', uz: 'Kategoriya' })}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {(categories.length ? categories : [{ id: 'default', name: 'AI & Agents' }]).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Input
                label={pickText(lang, { ru: 'Краткий слоган', en: 'Tagline', uz: 'Qisqa shior' })}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
              <Textarea
                rows={3}
                label={pickText(lang, { ru: 'Описание', en: 'Description', uz: 'Tavsif' })}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Select label={pickText(lang, { ru: 'Валюта', en: 'Currency', uz: 'Valyuta' })} value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="UZS">UZS</option>
                </Select>
                <Select label={pickText(lang, { ru: 'Формат', en: 'Format', uz: 'Format' })} value={format} onChange={(e) => setFormat(e.target.value as 'Online' | 'Hybrid' | 'In-person')}>
                  <option value="Online">{getFormatLabel('Online', lang)}</option>
                  <option value="Hybrid">{getFormatLabel('Hybrid', lang)}</option>
                  <option value="In-person">{getFormatLabel('In-person', lang)}</option>
                </Select>
                <Input label={pickText(lang, { ru: 'Взнос (инд.)', en: 'Solo fee', uz: 'Yakka to‘lov' })} type="number" min="0" value={feeIndividual} onChange={(e) => setFeeIndividual(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Взнос (ком.)', en: 'Team fee', uz: 'Jamoa to‘lovi' })} type="number" min="0" value={feeTeam} onChange={(e) => setFeeTeam(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Input label={pickText(lang, { ru: 'Призовой фонд', en: 'Prize pool', uz: 'Mukofot fondi' })} type="number" min="0" value={prizePool} onChange={(e) => setPrizePool(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Лимит участников', en: 'Max participants', uz: 'Ishtirokchilar limiti' })} type="number" min="10" value={maxParticipants} onChange={(e) => setMaxParticipants(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Локация', en: 'Location', uz: 'Joylashuv' })} value={location} onChange={(e) => setLocation(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Обложка (URL)', en: 'Cover URL', uz: 'Muqova URL' })} value={coverImage} onChange={(e) => setCoverImage(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input label={pickText(lang, { ru: 'Старт', en: 'Start date', uz: 'Boshlanish' })} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Финиш', en: 'End date', uz: 'Tugash' })} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                <Input label={pickText(lang, { ru: 'Дедлайн регистрации', en: 'Reg. deadline', uz: 'Ariza muddati' })} type="date" value={regDeadline} onChange={(e) => setRegDeadline(e.target.value)} />
              </div>

              {/* Настройки участия */}
              <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0D0918] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#00F0FF] uppercase tracking-wider">
                    {pickText(lang, { ru: 'Настройки участия', en: 'Participation Settings', uz: 'Ishtirok sozlamalari' })}
                  </h2>
                  <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedParticipants}
                      onChange={(e) => setUnlimitedParticipants(e.target.checked)}
                      className="accent-[#00F0FF]"
                    />
                    {pickText(lang, { ru: 'Без ограничений', en: 'Unlimited participants', uz: 'Cheksiz ishtirokchilar' })}
                  </label>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Input
                    label={pickText(lang, { ru: 'Макс. команд (0 = ∞)', en: 'Max teams (0 = ∞)', uz: 'Maks. jamoalar' })}
                    type="number"
                    min="0"
                    value={maxTeams}
                    onChange={(e) => setMaxTeams(e.target.value)}
                  />
                  <Input
                    label={pickText(lang, { ru: 'Мин. размер команды', en: 'Min team size', uz: 'Min jamoa hajmi' })}
                    type="number"
                    min="1"
                    max="20"
                    value={minTeamSize}
                    onChange={(e) => setMinTeamSize(e.target.value)}
                  />
                  <Input
                    label={pickText(lang, { ru: 'Макс. размер команды', en: 'Max team size', uz: 'Maks jamoa hajmi' })}
                    type="number"
                    min="1"
                    max="20"
                    value={maxTeamSize}
                    onChange={(e) => setMaxTeamSize(e.target.value)}
                  />
                  <Select
                    label={pickText(lang, { ru: 'Формат участия', en: 'Participation mode', uz: 'Ishtirok formati' })}
                    value={participationMode}
                    onChange={(e) => setParticipationMode(e.target.value as 'INDIVIDUAL' | 'TEAM' | 'BOTH')}
                  >
                    <option value="BOTH">{pickText(lang, { ru: 'Оба формата', en: 'Both', uz: 'Ikkalasi' })}</option>
                    <option value="INDIVIDUAL">{pickText(lang, { ru: 'Только индивидуально', en: 'Individual only', uz: 'Faqat yakka' })}</option>
                    <option value="TEAM">{pickText(lang, { ru: 'Только команды', en: 'Team only', uz: 'Faqat jamoa' })}</option>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label={pickText(lang, { ru: 'Открытие регистрации', en: 'Reg. open date', uz: 'Ro‘yxat ochilish sanasi' })}
                    type="date"
                    value={regOpenDate}
                    onChange={(e) => setRegOpenDate(e.target.value)}
                  />
                  <Select
                    label={pickText(lang, { ru: 'Подтверждение заявок', en: 'Approval mode', uz: 'Tasdiqlash rejimi' })}
                    value={approvalMode}
                    onChange={(e) => setApprovalMode(e.target.value as 'AUTO' | 'MANUAL')}
                  >
                    <option value="AUTO">{pickText(lang, { ru: 'Автоматическое', en: 'Automatic', uz: 'Avtomatik' })}</option>
                    <option value="MANUAL">{pickText(lang, { ru: 'Ручное организатором', en: 'Manual review', uz: 'Qo‘lda tasdiqlash' })}</option>
                  </Select>
                  <Input
                    label={pickText(lang, { ru: 'Резерв платного места (мин)', en: 'Paid hold TTL (min)', uz: 'Band qilish muddati (daq)' })}
                    type="number"
                    min="5"
                    max="180"
                    value={reservationTtlMinutes}
                    onChange={(e) => setReservationTtlMinutes(e.target.value)}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waitlistEnabled}
                    onChange={(e) => setWaitlistEnabled(e.target.checked)}
                    className="accent-[#FF008C]"
                  />
                  {pickText(lang, {
                    ru: 'Включить лист ожидания (очередь при заполнении всех мест)',
                    en: 'Enable waitlist queue when full',
                    uz: 'Joylar to‘lganda kutish navbatini yoqish',
                  })}
                </label>
              </div>

              <Button type="submit" loading={creating}>
                {pickText(lang, { ru: 'Опубликовать хакатон', en: 'Publish Hackathon', uz: 'Xakatonni nashr qilish' })}
              </Button>
            </form>
          </Card>

          <DataTable
            rows={hackathons}
            emptyTitle={pickText(lang, { ru: 'У вас пока нет хакатонов', en: 'No hackathons yet', uz: "Hali xakatonlaringiz yo‘q" })}
            columns={[
              {
                key: 'title',
                header: pickText(lang, { ru: 'Событие', en: 'Event', uz: 'Tadbir' }),
                render: (h) => (
                  <div>
                    <div className="font-semibold text-white">{h.title}</div>
                    <div className="text-xs text-[#B9B5CC]">{h.category}</div>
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
                key: 'capacity',
                header: pickText(lang, { ru: 'Места', en: 'Capacity', uz: 'Joylar' }),
                render: (h) => (
                  <div className="w-44">
                    <CapacityMeter hackathon={h} compact />
                  </div>
                ),
              },
              {
                key: 'prize',
                header: pickText(lang, { ru: 'Приз', en: 'Prize', uz: 'Mukofot' }),
                align: 'right',
                render: (h) => (
                  <span className="font-mono tabular-nums text-[#00F0FF]">
                    {formatMoney(h.prizePoolMinor, h.currency)}
                  </span>
                ),
              },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (h) => (
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(h)}>
                      <Edit3 className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Изменить', en: 'Edit', uz: 'Tahrir' })}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const next: HackathonStatus =
                          h.status === 'REGISTRATION_OPEN' ? 'IN_PROGRESS' : 'REGISTRATION_OPEN';
                        await updateHackathonStatus(h.id, next);
                        showToast(
                          pickText(lang, { ru: 'Статус обновлён.', en: 'Status updated.', uz: 'Holat yangilandi.' }),
                          'success',
                        );
                      }}
                    >
                      {pickText(lang, { ru: 'Этап', en: 'Stage', uz: 'Bosqich' })}
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === 'participants' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Участники', en: 'Participants', uz: 'Ishtirokchilar' })}
          </h1>
          <DataTable
            rows={registrations}
            emptyTitle={pickText(lang, { ru: 'Участников пока нет', en: 'No participants yet', uz: "Hali ishtirokchilar yo‘q" })}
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
              { key: 'event', header: pickText(lang, { ru: 'Событие', en: 'Event', uz: 'Tadbir' }), render: (r) => <span className="text-[#B9B5CC]">{r.hackathonTitle}</span> },
              { key: 'type', header: pickText(lang, { ru: 'Тип', en: 'Type', uz: 'Turi' }), render: (r) => <span className="text-[#B9B5CC]">{r.participationType}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (r) => <Badge tone={r.status === 'CONFIRMED' ? 'success' : r.status === 'PENDING_APPROVAL' ? 'warning' : 'cyan'}>{r.status}</Badge> },
              { key: 'total', header: pickText(lang, { ru: 'Сумма', en: 'Paid', uz: 'Summa' }), align: 'right', render: (r) => <span className="font-mono tabular-nums text-white">{formatMoney(r.totalAmountMinor, r.currency)}</span> },
              {
                key: 'actions',
                header: pickText(lang, { ru: 'Действия', en: 'Actions', uz: 'Amallar' }),
                align: 'right',
                render: (r) => (
                  <div className="flex items-center justify-end gap-1.5">
                    {r.status === 'PENDING_APPROVAL' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            const res = await decideRegistrationApproval(r.hackathonId, r.id, 'APPROVE');
                            showToast(res.ok ? 'Заявка подтверждена.' : `Ошибка: ${res.error}`, res.ok ? 'success' : 'error');
                          }}
                        >
                          {pickText(lang, { ru: 'Одобрить', en: 'Approve', uz: 'Tasdiqlash' })}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={async () => {
                            const res = await decideRegistrationApproval(r.hackathonId, r.id, 'REJECT');
                            showToast(res.ok ? 'Заявка отклонена.' : `Ошибка: ${res.error}`, res.ok ? 'success' : 'error');
                          }}
                        >
                          {pickText(lang, { ru: 'Отклонить', en: 'Reject', uz: 'Rad' })}
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant={r.checkedIn ? 'secondary' : 'outline'}
                      onClick={async () => {
                        const res = await toggleRegistrationCheckIn(r.hackathonId, r.id, !r.checkedIn);
                        showToast(
                          res.ok
                            ? r.checkedIn
                              ? 'Check-in снят.'
                              : 'Участник отмечен (Check-in).'
                            : `Ошибка: ${res.error}`,
                          res.ok ? 'success' : 'error',
                        );
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {r.checkedIn ? 'Checked-in' : 'Check-in'}
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === 'certificates' && <OrganizerCertificatesSection />}

      {section === 'teams' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' })}
          </h1>
          <DataTable
            rows={teams}
            emptyTitle={pickText(lang, { ru: 'Команд пока нет', en: 'No teams yet', uz: "Hali jamoalar yo‘q" })}
            columns={[
              { key: 'name', header: pickText(lang, { ru: 'Команда', en: 'Team', uz: 'Jamoa' }), render: (tm) => <span className="font-semibold text-white">{tm.name}</span> },
              { key: 'event', header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }), render: (tm) => <span className="text-[#B9B5CC]">{tm.hackathonTitle}</span> },
              { key: 'lead', header: pickText(lang, { ru: 'Капитан', en: 'Leader', uz: 'Sardor' }), render: (tm) => <span className="text-[#B9B5CC]">{tm.leaderName}</span> },
              { key: 'size', header: pickText(lang, { ru: 'Состав', en: 'Size', uz: 'Soni' }), align: 'right', render: (tm) => <span className="font-mono text-[#00F0FF]">{tm.memberIds.length}/{tm.maxSize}</span> },
            ]}
          />
        </div>
      )}

      {section === 'projects' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Проекты', en: 'Submissions', uz: 'Loyihalar' })}
          </h1>
          <DataTable
            rows={submissions}
            emptyTitle={pickText(lang, { ru: 'Проектов пока нет', en: 'No submissions yet', uz: "Hali loyihalar yo‘q" })}
            columns={[
              {
                key: 'title',
                header: pickText(lang, { ru: 'Проект', en: 'Project', uz: 'Loyiha' }),
                render: (s) => (
                  <div>
                    <div className="font-semibold text-white">{s.title}</div>
                    <div className="text-xs text-[#B9B5CC]">{s.teamName}</div>
                  </div>
                ),
              },
              { key: 'event', header: pickText(lang, { ru: 'Хакатон', en: 'Event', uz: 'Xakaton' }), render: (s) => <span className="text-[#B9B5CC]">{s.hackathonTitle}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (s) => <Badge tone="cyan">{getSubmissionStatusLabel(s.status, lang)}</Badge> },
              { key: 'score', header: pickText(lang, { ru: 'Балл', en: 'Score', uz: 'Ball' }), align: 'right', render: (s) => <span className="font-mono text-[#00F0FF]">{s.averageScore.toFixed(1)}</span> },
            ]}
          />
        </div>
      )}

      {section === 'finance' && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Финансовый журнал', en: 'Financial Ledger', uz: 'Moliyaviy jurnal' })}
          </h1>
          <DataTable
            rows={payments}
            emptyTitle={pickText(lang, { ru: 'Транзакций пока нет', en: 'No transactions yet', uz: "Tranzaksiyalar yo‘q" })}
            columns={[
              { key: 'inv', header: pickText(lang, { ru: 'Счёт', en: 'Invoice', uz: 'Hisob' }), render: (p) => <span className="font-mono text-xs text-white">{p.invoiceNumber}</span> },
              { key: 'prov', header: pickText(lang, { ru: 'Провайдер', en: 'Provider', uz: 'Provayder' }), render: (p) => <span className="text-[#B9B5CC]">{p.provider}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (p) => <Badge tone={p.status === 'SUCCEEDED' ? 'success' : p.status === 'REFUNDED' ? 'error' : 'warning'}>{p.status}</Badge> },
              { key: 'gross', header: pickText(lang, { ru: 'Валовой', en: 'Gross', uz: 'Yalpi' }), align: 'right', render: (p) => <span className="font-mono text-white">{formatMoney(p.grossMinor, p.currency)}</span> },
              { key: 'net', header: pickText(lang, { ru: 'Чистый', en: 'Net', uz: 'Sof' }), align: 'right', render: (p) => <span className="font-mono text-[#00E5A0]">{formatMoney(p.netMinor, p.currency)}</span> },
            ]}
          />
        </div>
      )}

      {section === 'payouts' && (
        <div className="space-y-6">
          <Card className="p-6 max-w-2xl space-y-4">
            <h1 className="font-display text-lg font-bold text-white">
              {pickText(lang, { ru: 'Запрос на выплату', en: 'Request Payout', uz: "To‘lov so‘rovi" })}
            </h1>
            <form
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              onSubmit={async (e) => {
                e.preventDefault();
                await createPayoutRequest({
                  organizerId: uid,
                  organizerName: profile?.displayName || firebaseUser?.email || 'Organizer',
                  currency: payoutCurrency,
                  amountMinor: Math.max(100, Math.round(Number(payoutAmount) * 100)),
                  method: payoutMethod.trim() || 'Bank Transfer',
                  reference: `REQ-${Date.now().toString(36).toUpperCase()}`,
                });
                showToast(
                  pickText(lang, { ru: 'Запрос отправлен администратору.', en: 'Payout request submitted.', uz: "So‘rov yuborildi." }),
                  'success',
                );
              }}
            >
              <Input type="number" min="1" label={pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' })} value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} />
              <Select label={pickText(lang, { ru: 'Валюта', en: 'Currency', uz: 'Valyuta' })} value={payoutCurrency} onChange={(e) => setPayoutCurrency(e.target.value as CurrencyCode)}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="UZS">UZS</option>
              </Select>
              <Input label={pickText(lang, { ru: 'Метод', en: 'Method', uz: 'Usul' })} value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} />
              <div className="sm:col-span-3">
                <Button type="submit">{pickText(lang, { ru: 'Отправить запрос', en: 'Submit Request', uz: 'Yuborish' })}</Button>
              </div>
            </form>
          </Card>

          <DataTable
            rows={payouts}
            emptyTitle={pickText(lang, { ru: 'Запросов на выплату нет', en: 'No payout requests', uz: "So‘rovlar yo‘q" })}
            columns={[
              { key: 'ref', header: pickText(lang, { ru: 'Референс', en: 'Reference', uz: 'Ref' }), render: (po) => <span className="font-mono text-xs text-white">{po.reference}</span> },
              { key: 'method', header: pickText(lang, { ru: 'Метод', en: 'Method', uz: 'Usul' }), render: (po) => <span className="text-[#B9B5CC]">{po.method}</span> },
              { key: 'status', header: pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' }), render: (po) => <Badge tone={po.status === 'PAID' ? 'success' : po.status === 'REJECTED' ? 'error' : 'warning'}>{po.status}</Badge> },
              { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (po) => <span className="font-mono text-white">{formatMoney(po.amountMinor, po.currency)}</span> },
            ]}
          />
        </div>
      )}

      {section === 'notifications' && (
        <Card className="p-6 max-w-2xl space-y-4">
          <h1 className="font-display text-xl font-bold text-white">
            {pickText(lang, { ru: 'Уведомление участникам', en: 'Send Announcement', uz: 'E’lon yuborish' })}
          </h1>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!announceTitle.trim() || !announceBody.trim()) return;
              const targetRegs = announceHackId
                ? registrations.filter((r) => r.hackathonId === announceHackId)
                : registrations;
              const uniqueUsers = Array.from(new Set(targetRegs.map((r) => r.userId)));
              if (uniqueUsers.length === 0) {
                showToast(
                  pickText(lang, { ru: 'Нет зарегистрированных участников для рассылки.', en: 'No registered participants to notify.', uz: "Xabar yuborish uchun ishtirokchilar yo‘q." }),
                  'info',
                );
                return;
              }
              setSendingAnnounce(true);
              try {
                for (const targetUid of uniqueUsers.slice(0, 50)) {
                  await addNotification(targetUid, announceTitle.trim(), announceBody.trim(), 'SYSTEM');
                }
                setAnnounceTitle('');
                setAnnounceBody('');
                showToast(
                  pickText(lang, {
                    ru: `Уведомление отправлено (${uniqueUsers.length}).`,
                    en: `Announcement sent (${uniqueUsers.length}).`,
                    uz: `Xabar yuborildi (${uniqueUsers.length}).`,
                  }),
                  'success',
                );
              } finally {
                setSendingAnnounce(false);
              }
            }}
          >
            <Select
              label={pickText(lang, { ru: 'Хакатон', en: 'Hackathon', uz: 'Xakaton' })}
              value={announceHackId}
              onChange={(e) => setAnnounceHackId(e.target.value)}
            >
              <option value="">{pickText(lang, { ru: 'Все мои хакатоны', en: 'All my hackathons', uz: 'Barcha xakatonlarim' })}</option>
              {hackathons.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
            </Select>
            <Input
              required
              label={pickText(lang, { ru: 'Заголовок', en: 'Title', uz: 'Sarlavha' })}
              value={announceTitle}
              onChange={(e) => setAnnounceTitle(e.target.value)}
            />
            <Textarea
              required
              rows={4}
              label={pickText(lang, { ru: 'Сообщение', en: 'Message', uz: 'Xabar' })}
              value={announceBody}
              onChange={(e) => setAnnounceBody(e.target.value)}
            />
            <Button type="submit" loading={sendingAnnounce}>
              {pickText(lang, { ru: 'Отправить уведомление', en: 'Send Announcement', uz: 'Yuborish' })}
            </Button>
          </form>
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={pickText(lang, { ru: 'Редактировать хакатон', en: 'Edit Hackathon', uz: 'Xakatonni tahrirlash' })}
      >
        {editing && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const check = validateLimitReduction(
                editing.maxParticipants,
                Boolean(editing.unlimitedParticipants),
                editing.registeredCount || 0,
                editing.reservedCount || 0,
              );
              if (!check.ok) {
                showToast(
                  pickText(lang, {
                    ru: `Нельзя уменьшить лимит ниже занятых мест (${check.minAllowed}).`,
                    en: `Cannot reduce limit below occupied seats (${check.minAllowed}).`,
                    uz: `Limitni band joylardan (${check.minAllowed}) kamaytirib bo‘lmaydi.`,
                  }),
                  'error',
                );
                return;
              }
              setEditSaving(true);
              try {
                await updateHackathon(editing.id, {
                  title: editing.title,
                  tagline: editing.tagline,
                  location: editing.location,
                  status: editing.status,
                  prizePoolMinor: editing.prizePoolMinor,
                  maxParticipants: editing.unlimitedParticipants ? 0 : editing.maxParticipants,
                  minTeamSize: editing.minTeamSize,
                  maxTeamSize: editing.maxTeamSize,
                  registrationDeadline: editing.registrationDeadline,
                });
                if (systemCapabilities?.adminSdkConfigured) {
                  await updateHackathonCapacity(editing.id, {
                    maxParticipants: editing.unlimitedParticipants ? 0 : editing.maxParticipants,
                    unlimitedParticipants: Boolean(editing.unlimitedParticipants),
                    maxTeams: editing.maxTeams,
                    minTeamSize: editing.minTeamSize,
                    maxTeamSize: editing.maxTeamSize,
                    participationMode: editing.participationMode,
                    registrationOpenDate: editing.registrationOpenDate,
                    registrationDeadline: editing.registrationDeadline,
                    waitlistEnabled: editing.waitlistEnabled,
                    approvalMode: editing.approvalMode,
                    reservationTtlMinutes: editing.reservationTtlMinutes,
                  });
                }
                setEditing(null);
                showToast(
                  pickText(lang, { ru: 'Изменения сохранены.', en: 'Changes saved.', uz: "O‘zgarishlar saqlandi." }),
                  'success',
                );
              } finally {
                setEditSaving(false);
              }
            }}
          >
            <Input
              required
              label={pickText(lang, { ru: 'Название', en: 'Title', uz: 'Nomi' })}
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            />
            <Input
              label={pickText(lang, { ru: 'Слоган', en: 'Tagline', uz: 'Shior' })}
              value={editing.tagline}
              onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label={pickText(lang, { ru: 'Локация', en: 'Location', uz: 'Joylashuv' })}
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
              />
              <Select
                label={pickText(lang, { ru: 'Статус', en: 'Status', uz: 'Holat' })}
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as HackathonStatus })}
              >
                {(['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'IN_PROGRESS', 'COMPLETED'] as HackathonStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {getHackathonStatusLabel(st, lang)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0D0918] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono uppercase text-[#00F0FF]">
                  {pickText(lang, { ru: 'Настройки участия', en: 'Participation Settings', uz: 'Ishtirok sozlamalari' })}
                </span>
                <label className="inline-flex items-center gap-1.5 text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.unlimitedParticipants)}
                    onChange={(e) => setEditing({ ...editing, unlimitedParticipants: e.target.checked })}
                    className="accent-[#00F0FF]"
                  />
                  {pickText(lang, { ru: 'Без ограничений', en: 'Unlimited', uz: 'Cheksiz' })}
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="number"
                  min={Math.max(1, (editing.registeredCount || 0) + (editing.reservedCount || 0))}
                  disabled={Boolean(editing.unlimitedParticipants)}
                  label={pickText(lang, { ru: 'Макс. участников', en: 'Max participants', uz: 'Maks. ishtirokchilar' })}
                  value={String(editing.maxParticipants)}
                  onChange={(e) => setEditing({ ...editing, maxParticipants: Number(e.target.value) })}
                />
                <Input
                  type="number"
                  min="0"
                  label={pickText(lang, { ru: 'Макс. команд', en: 'Max teams', uz: 'Maks. jamoalar' })}
                  value={String(editing.maxTeams || 0)}
                  onChange={(e) => setEditing({ ...editing, maxTeams: Number(e.target.value) })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label={pickText(lang, { ru: 'Формат участия', en: 'Mode', uz: 'Format' })}
                  value={editing.participationMode || 'BOTH'}
                  onChange={(e) => setEditing({ ...editing, participationMode: e.target.value as 'INDIVIDUAL' | 'TEAM' | 'BOTH' })}
                >
                  <option value="BOTH">{pickText(lang, { ru: 'Оба формата', en: 'Both', uz: 'Ikkalasi' })}</option>
                  <option value="INDIVIDUAL">{pickText(lang, { ru: 'Индивидуально', en: 'Individual', uz: 'Yakka' })}</option>
                  <option value="TEAM">{pickText(lang, { ru: 'Команды', en: 'Team', uz: 'Jamoa' })}</option>
                </Select>
                <Select
                  label={pickText(lang, { ru: 'Подтверждение', en: 'Approval', uz: 'Tasdiqlash' })}
                  value={editing.approvalMode || 'AUTO'}
                  onChange={(e) => setEditing({ ...editing, approvalMode: e.target.value as 'AUTO' | 'MANUAL' })}
                >
                  <option value="AUTO">{pickText(lang, { ru: 'Авто', en: 'Auto', uz: 'Avto' })}</option>
                  <option value="MANUAL">{pickText(lang, { ru: 'Ручное', en: 'Manual', uz: 'Qo‘lda' })}</option>
                </Select>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.waitlistEnabled)}
                  onChange={(e) => setEditing({ ...editing, waitlistEnabled: e.target.checked })}
                  className="accent-[#FF008C]"
                />
                {pickText(lang, { ru: 'Лист ожидания включён', en: 'Waitlist enabled', uz: 'Kutish navbati yoqilgan' })}
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" loading={editSaving}>
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardShell>
  );
}
