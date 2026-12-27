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
  HeartHandshake,
  LayoutDashboard,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from './DashboardShell.tsx';
import { OrganizerCertificatesSection } from './OrganizerCertificatesSection.tsx';
import { OrganizerFinanceSection } from './OrganizerFinanceSection.tsx';
import { CapacityMeter } from './CapacityMeter.tsx';
import { validateLimitReduction } from '../lib/capacity.ts';
import { VOLUNTEER_CATEGORIES, getVolunteerCategoryLabel, validateVolunteerHoursInput } from '../lib/volunteering.ts';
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
import type { EventType, Hackathon, HackathonStatus } from '../types/hackarena.ts';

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
    verifyVolunteerHours,
    systemCapabilities,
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
    { to: '/organizer/hackathons', label: pickText(lang, { ru: 'Мероприятия', en: 'Events', uz: 'Tadbirlar' }), icon: <Calendar className="w-4 h-4" /> },
    { to: '/organizer/participants', label: pickText(lang, { ru: 'Участники', en: 'Participants', uz: 'Ishtirokchilar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/organizer/teams', label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }), icon: <Users className="w-4 h-4" /> },
    { to: '/organizer/projects', label: pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' }), icon: <FolderGit2 className="w-4 h-4" /> },
    { to: '/organizer/certificates', label: pickText(lang, { ru: 'Сертификаты', en: 'Certificates', uz: 'Sertifikatlar' }), icon: <Award className="w-4 h-4" /> },
    { to: '/organizer/finance', label: pickText(lang, { ru: 'Финансы', en: 'Finance', uz: 'Moliya' }), icon: <CreditCard className="w-4 h-4" /> },
    { to: '/organizer/payouts', label: pickText(lang, { ru: 'Выплаты', en: 'Payouts', uz: "To‘lovlar" }), icon: <Wallet className="w-4 h-4" /> },
    { to: '/organizer/notifications', label: pickText(lang, { ru: 'Уведомления', en: 'Notifications', uz: 'Bildirishnomalar' }), icon: <Bell className="w-4 h-4" /> },
  ];

  // Create event state
  const [eventType, setEventType] = useState<EventType>('HACKATHON');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'AI & Agents');
  const [volunteerCategory, setVolunteerCategory] = useState(VOLUNTEER_CATEGORIES[0].id);
  const [requirements, setRequirements] = useState('');
  const [minAge, setMinAge] = useState('16');
  const [country, setCountry] = useState('Uzbekistan');
  const [city, setCity] = useState('Tashkent');
  const [address, setAddress] = useState('');
  const [volunteerHours, setVolunteerHours] = useState('8');
  const [responsibilities, setResponsibilities] = useState('');
  const [participationTerms, setParticipationTerms] = useState('');
  const [contactInfo, setContactInfo] = useState('');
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
  const [autoCloseRegistration, setAutoCloseRegistration] = useState(true);
  const [approvalMode, setApprovalMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [reservationTtlMinutes, setReservationTtlMinutes] = useState('30');
  const [creating, setCreating] = useState(false);

  // Edit hackathon modal
  const [editing, setEditing] = useState<Hackathon | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  // Volunteer hours verification state
  const [hoursDraft, setHoursDraft] = useState<Record<string, string>>({});
  const [verifyingRegId, setVerifyingRegId] = useState<string | null>(null);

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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-xl font-bold text-white">
                {eventType === 'VOLUNTEERING'
                  ? pickText(lang, { ru: 'Создать волонтёрское мероприятие', en: 'Create Volunteer Event', uz: 'Volontyorlik tadbiri yaratish' })
                  : pickText(lang, { ru: 'Создать хакатон', en: 'Create Hackathon', uz: 'Xakaton yaratish' })}
              </h1>
              <div className="inline-flex rounded-xl border border-white/15 bg-[#0D0918] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setEventType('HACKATHON')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    eventType === 'HACKATHON' ? 'bg-[#FF008A] text-white' : 'text-[#B9B5CC] hover:text-white'
                  }`}
                >
                  {pickText(lang, { ru: 'Хакатон', en: 'Hackathon', uz: 'Xakaton' })}
                </button>
                <button
                  type="button"
                  onClick={() => setEventType('VOLUNTEERING')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    eventType === 'VOLUNTEERING' ? 'bg-[#00E5A0] text-[#070710]' : 'text-[#B9B5CC] hover:text-white'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  {pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' })}
                </button>
              </div>
            </div>

            {eventType === 'VOLUNTEERING' && (
              <div className="rounded-xl border border-[#00E5A0]/35 bg-[#00E5A0]/10 px-4 py-3 text-xs text-[#00E5A0]">
                {pickText(lang, {
                  ru: 'Волонтёрские мероприятия всегда бесплатны для участников. Комиссия платформы — 0%. Команда и загрузка проекта не требуются.',
                  en: 'Volunteering events are always free for participants with 0% platform fee. No team or project submission required.',
                  uz: 'Volontyorlik tadbirlari ishtirokchilar uchun doim bepul. Platforma komissiyasi — 0%.',
                })}
              </div>
            )}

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
                const isVol = eventType === 'VOLUNTEERING';
                setCreating(true);
                try {
                  const slugBase = title
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '') || 'event';
                  await createHackathon({
                    slug: `${slugBase}-${Math.floor(100 + Math.random() * 899)}`,
                    eventType,
                    title: title.trim(),
                    tagline:
                      tagline.trim() ||
                      (isVol
                        ? pickText(lang, { ru: 'Волонтёрская инициатива на платформе HackArena.', en: 'Volunteer initiative on HackArena.', uz: 'HackArena volontyorlik tashabbusi.' })
                        : pickText(lang, { ru: 'Конкурс для разработчиков на платформе HackArena.', en: 'Community competition hosted on HackArena.', uz: 'HackArena xakaton tadbiri.' })),
                    description: description.trim() || pickText(lang, { ru: 'Описание будет дополнено организатором.', en: 'Details configured by the organizer.', uz: 'Tavsif tashkilotchi tomonidan kiritiladi.' }),
                    category: isVol ? getVolunteerCategoryLabel(volunteerCategory, 'ru') : category || categories[0]?.name || 'AI & Agents',
                    volunteerCategory: isVol ? volunteerCategory : undefined,
                    requirements: isVol ? requirements.trim() || undefined : undefined,
                    minAge: isVol ? Math.max(0, Math.min(99, Math.round(Number(minAge || 0)))) : undefined,
                    country: country.trim() || undefined,
                    city: city.trim() || undefined,
                    address: isVol ? address.trim() || undefined : undefined,
                    volunteerHours: isVol ? Math.max(0, Number(volunteerHours || 0)) : undefined,
                    responsibilities: isVol ? responsibilities.trim() || undefined : undefined,
                    participationTerms: isVol ? participationTerms.trim() || undefined : undefined,
                    contactInfo: isVol ? contactInfo.trim() || undefined : undefined,
                    organizerId: uid,
                    organizerName: profile?.displayName || firebaseUser?.email || 'Organizer',
                    coverImage: coverImage.trim() || '/images/hack_ai_summit_1798194335331.jpg',
                    status: 'PUBLISHED',
                    location: isVol
                      ? [city.trim(), country.trim()].filter(Boolean).join(', ') || location.trim() || 'Online'
                      : location.trim() || 'Online Worldwide',
                    format,
                    startDate,
                    endDate,
                    registrationDeadline: regDeadline,
                    currency,
                    feeIndividualMinor: isVol ? 0 : Math.max(0, Math.round(Number(feeIndividual || 0) * 100)),
                    feeTeamMinor: isVol ? 0 : Math.max(0, Math.round(Number(feeTeam || 0) * 100)),
                    earlyBirdDiscountPct: 0,
                    prizePoolMinor: isVol ? 0 : Math.max(0, Math.round(Number(prizePool || 0) * 100)),
                    maxParticipants: unlimitedParticipants ? 0 : Math.max(1, Math.round(Number(maxParticipants || 100))),
                    unlimitedParticipants,
                    maxTeams: isVol ? 0 : Math.max(0, Math.round(Number(maxTeams || 0))),
                    minTeamSize: isVol ? 1 : Math.max(1, Math.round(Number(minTeamSize || 1))),
                    maxTeamSize: isVol ? 1 : Math.max(Math.max(1, Number(minTeamSize || 1)), Math.round(Number(maxTeamSize || 4))),
                    participationMode: isVol ? 'INDIVIDUAL' : participationMode,
                    registrationOpenDate: regOpenDate || undefined,
                    waitlistEnabled,
                    autoCloseRegistration,
                    approvalMode,
                    reservationTtlMinutes: isVol ? 30 : Math.max(5, Math.min(180, Math.round(Number(reservationTtlMinutes || 30)))),
                    rules: isVol
                      ? participationTerms.trim() || 'Соблюдение правил безопасности и этики волонтёрского мероприятия.'
                      : 'All submissions must be original work created during the competition.',
                    featured: false,
                  });
                  setTitle('');
                  setTagline('');
                  setDescription('');
                  setRequirements('');
                  setResponsibilities('');
                  setParticipationTerms('');
                  setAddress('');
                  setContactInfo('');
                  showToast(
                    isVol
                      ? pickText(lang, { ru: 'Волонтёрское мероприятие опубликовано!', en: 'Volunteer event published!', uz: 'Volontyorlik tadbiri nashr qilindi!' })
                      : pickText(lang, { ru: 'Хакатон опубликован в каталоге!', en: 'Hackathon published to catalog!', uz: 'Xakaton nashr qilindi!' }),
                    'success',
                  );
                } catch {
                  showToast(
                    pickText(lang, { ru: 'Не удалось создать мероприятие.', en: 'Failed to create event.', uz: "Yaratib bo‘lmadi." }),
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
                    label={pickText(lang, { ru: 'Название мероприятия', en: 'Event Title', uz: 'Tadbir nomi' })}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                {eventType === 'VOLUNTEERING' ? (
                  <Select
                    label={pickText(lang, { ru: 'Категория волонтёрства', en: 'Volunteer Category', uz: 'Volontyorlik kategoriyasi' })}
                    value={volunteerCategory}
                    onChange={(e) => setVolunteerCategory(e.target.value as typeof volunteerCategory)}
                  >
                    {VOLUNTEER_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[lang]}
                      </option>
                    ))}
                  </Select>
                ) : (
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
                )}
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

              {eventType === 'VOLUNTEERING' ? (
                <div className="rounded-xl border border-[#00E5A0]/25 bg-[#0D0918] p-4 space-y-4">
                  <h2 className="font-display text-sm font-bold text-[#00E5A0] uppercase tracking-wider">
                    {pickText(lang, { ru: 'Детали волонтёрства', en: 'Volunteering Details', uz: 'Volontyorlik tafsilotlari' })}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Select label={pickText(lang, { ru: 'Формат', en: 'Format', uz: 'Format' })} value={format} onChange={(e) => setFormat(e.target.value as 'Online' | 'Hybrid' | 'In-person')}>
                      <option value="In-person">{getFormatLabel('In-person', lang)}</option>
                      <option value="Online">{getFormatLabel('Online', lang)}</option>
                      <option value="Hybrid">{getFormatLabel('Hybrid', lang)}</option>
                    </Select>
                    <Input label={pickText(lang, { ru: 'Мин. возраст', en: 'Min age', uz: 'Min yosh' })} type="number" min="0" max="99" value={minAge} onChange={(e) => setMinAge(e.target.value)} />
                    <Input label={pickText(lang, { ru: 'Часов работы', en: 'Volunteer hours', uz: 'Ish soatlari' })} type="number" min="0" max="500" value={volunteerHours} onChange={(e) => setVolunteerHours(e.target.value)} />
                    <Input label={pickText(lang, { ru: 'Нужно волонтёров', en: 'Volunteers needed', uz: 'Kerakli volontyorlar' })} type="number" min="1" value={maxParticipants} onChange={(e) => setMaxParticipants(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input label={pickText(lang, { ru: 'Страна', en: 'Country', uz: 'Mamlakat' })} value={country} onChange={(e) => setCountry(e.target.value)} />
                    <Input label={pickText(lang, { ru: 'Город', en: 'City', uz: 'Shahar' })} value={city} onChange={(e) => setCity(e.target.value)} />
                    <Input label={pickText(lang, { ru: 'Адрес проведения', en: 'Venue address', uz: 'Manzil' })} value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Textarea rows={2} label={pickText(lang, { ru: 'Требования к волонтёрам', en: 'Requirements', uz: 'Talablar' })} value={requirements} onChange={(e) => setRequirements(e.target.value)} />
                    <Textarea rows={2} label={pickText(lang, { ru: 'Обязанности волонтёров', en: 'Responsibilities', uz: 'Vazifalar' })} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Textarea rows={2} label={pickText(lang, { ru: 'Условия участия', en: 'Participation terms', uz: 'Ishtirok shartlari' })} value={participationTerms} onChange={(e) => setParticipationTerms(e.target.value)} />
                    <Input label={pickText(lang, { ru: 'Контакты организатора', en: 'Contact info', uz: 'Aloqa ma’lumotlari' })} value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} placeholder="@telegram / +998..." />
                  </div>
                  <Input label={pickText(lang, { ru: 'Обложка (URL)', en: 'Cover URL', uz: 'Muqova URL' })} value={coverImage} onChange={(e) => setCoverImage(e.target.value)} />
                </div>
              ) : (
                <>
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
                </>
              )}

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

                {eventType === 'HACKATHON' && (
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
                )}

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
                  {eventType === 'HACKATHON' && (
                    <Input
                      label={pickText(lang, { ru: 'Резерв платного места (мин)', en: 'Paid hold TTL (min)', uz: 'Band qilish muddati (daq)' })}
                      type="number"
                      min="5"
                      max="180"
                      value={reservationTtlMinutes}
                      onChange={(e) => setReservationTtlMinutes(e.target.value)}
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-5">
                  <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waitlistEnabled}
                      onChange={(e) => setWaitlistEnabled(e.target.checked)}
                      className="accent-[#FF008C]"
                    />
                    {pickText(lang, {
                      ru: 'Включить лист ожидания',
                      en: 'Enable waitlist queue',
                      uz: 'Kutish navbatini yoqish',
                    })}
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCloseRegistration}
                      onChange={(e) => setAutoCloseRegistration(e.target.checked)}
                      className="accent-[#00E5A0]"
                    />
                    {pickText(lang, {
                      ru: 'Автоматически закрывать регистрацию при заполнении',
                      en: 'Auto-close registration when full',
                      uz: "To‘lganda ro‘yxatni avtomatik yopish",
                    })}
                  </label>
                </div>
              </div>

              <Button type="submit" loading={creating}>
                {eventType === 'VOLUNTEERING'
                  ? pickText(lang, { ru: 'Опубликовать мероприятие', en: 'Publish Volunteer Event', uz: 'Tadbirni nashr qilish' })
                  : pickText(lang, { ru: 'Опубликовать хакатон', en: 'Publish Hackathon', uz: 'Xakatonni nashr qilish' })}
              </Button>
            </form>
          </Card>

          <DataTable
            rows={hackathons}
            emptyTitle={pickText(lang, { ru: 'У вас пока нет мероприятий', en: 'No events yet', uz: "Hali tadbirlaringiz yo‘q" })}
            columns={[
              {
                key: 'title',
                header: pickText(lang, { ru: 'Событие', en: 'Event', uz: 'Tadbir' }),
                render: (h) => (
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{h.title}</span>
                      {h.eventType === 'VOLUNTEERING' && (
                        <Badge tone="success">
                          {pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' })}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-[#B9B5CC]">
                      {h.eventType === 'VOLUNTEERING'
                        ? getVolunteerCategoryLabel(h.volunteerCategory, lang)
                        : h.category}
                    </div>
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
                header: pickText(lang, { ru: 'Действия / Часы', en: 'Actions / Hours', uz: 'Amallar / Soatlar' }),
                align: 'right',
                render: (r) => {
                  const eventObj = hackathons.find((h) => h.id === r.hackathonId);
                  const isVol = r.eventType === 'VOLUNTEERING' || eventObj?.eventType === 'VOLUNTEERING';
                  const draftVal =
                    hoursDraft[r.id] ??
                    String(r.verifiedHours ?? eventObj?.volunteerHours ?? 0);
                  return (
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {r.status === 'PENDING_APPROVAL' && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              const res = await decideRegistrationApproval(r.hackathonId, r.id, 'APPROVE');
                              showToast(
                                res.ok
                                  ? pickText(lang, { ru: 'Заявка подтверждена.', en: 'Application approved.', uz: 'Ariza tasdiqlandi.' })
                                  : `Ошибка: ${res.error}`,
                                res.ok ? 'success' : 'error',
                              );
                            }}
                          >
                            {pickText(lang, { ru: 'Одобрить', en: 'Approve', uz: 'Tasdiqlash' })}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={async () => {
                              const res = await decideRegistrationApproval(r.hackathonId, r.id, 'REJECT');
                              showToast(
                                res.ok
                                  ? pickText(lang, { ru: 'Заявка отклонена.', en: 'Application rejected.', uz: 'Ariza rad etildi.' })
                                  : `Ошибка: ${res.error}`,
                                res.ok ? 'success' : 'error',
                              );
                            }}
                          >
                            {pickText(lang, { ru: 'Отклонить', en: 'Reject', uz: 'Rad' })}
                          </Button>
                        </>
                      )}
                      {isVol && (
                        <div className="flex items-center gap-1.5">
                          {r.attendedVerified ? (
                            <Badge tone="success">
                              {r.verifiedHours ?? 0} {pickText(lang, { ru: 'ч.', en: 'h', uz: 'soat' })} ✓
                            </Badge>
                          ) : null}
                          <input
                            type="number"
                            min="0"
                            max="500"
                            step="0.5"
                            value={draftVal}
                            onChange={(e) => setHoursDraft((prev) => ({ ...prev, [r.id]: e.target.value }))}
                            aria-label={pickText(lang, { ru: 'Отработанные часы', en: 'Verified hours', uz: 'Tasdiqlangan soatlar' })}
                            className="w-16 px-2 py-1 rounded-md bg-[#070710] border border-[#00E5A0]/35 text-xs font-mono text-white"
                          />
                          <Button
                            size="sm"
                            variant={r.attendedVerified ? 'outline' : 'secondary'}
                            loading={verifyingRegId === r.id}
                            onClick={async () => {
                              const check = validateVolunteerHoursInput(Number(draftVal));
                              if (!check.ok) {
                                showToast(
                                  pickText(lang, { ru: 'Введите корректное число часов (0–500).', en: 'Enter valid hours (0–500).', uz: 'Soatlarni to‘g‘ri kiriting (0–500).' }),
                                  'error',
                                );
                                return;
                              }
                              setVerifyingRegId(r.id);
                              const res = await verifyVolunteerHours(r.hackathonId, r.id, true, check.sanitized);
                              setVerifyingRegId(null);
                              showToast(
                                res.ok
                                  ? pickText(lang, {
                                      ru: `Участие и часы (${check.sanitized} ч.) подтверждены.`,
                                      en: `Attendance & ${check.sanitized}h verified.`,
                                      uz: `Ishtirok va ${check.sanitized} soat tasdiqlandi.`,
                                    })
                                  : res.error === 'ADMIN_SDK_UNCONFIGURED'
                                    ? pickText(lang, {
                                        ru: 'Требуется FIREBASE_SERVICE_ACCOUNT_JSON на сервере.',
                                        en: 'Requires FIREBASE_SERVICE_ACCOUNT_JSON on server.',
                                        uz: 'Serverda FIREBASE_SERVICE_ACCOUNT_JSON kerak.',
                                      })
                                    : `Ошибка: ${res.error}`,
                                res.ok ? 'success' : 'error',
                              );
                            }}
                          >
                            {pickText(lang, { ru: 'Подтв. часы', en: 'Verify hrs', uz: 'Tasdiqlash' })}
                          </Button>
                        </div>
                      )}
                      <Button
                        size="sm"
                        variant={r.checkedIn ? 'secondary' : 'outline'}
                        onClick={async () => {
                          const res = await toggleRegistrationCheckIn(r.hackathonId, r.id, !r.checkedIn);
                          showToast(
                            res.ok
                              ? r.checkedIn
                                ? pickText(lang, { ru: 'Отметка снята.', en: 'Check-in removed.', uz: 'Belgisi olindi.' })
                                : pickText(lang, { ru: 'Участник отмечен (Check-in).', en: 'Checked in.', uz: 'Belgilandi.' })
                              : `Ошибка: ${res.error}`,
                            res.ok ? 'success' : 'error',
                          );
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {r.checkedIn
                          ? pickText(lang, { ru: 'Присутствовал', en: 'Checked-in', uz: 'Qatnashdi' })
                          : pickText(lang, { ru: 'Отметить', en: 'Check-in', uz: 'Belgilash' })}
                      </Button>
                    </div>
                  );
                },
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

      {(section === 'finance' || section === 'payouts') && (
        <OrganizerFinanceSection
          hackathons={hackathons}
          payments={payments}
          payouts={payouts}
          defaultTab={section === 'payouts' ? 'payouts' : 'finance'}
        />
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
                  autoCloseRegistration: Boolean(editing.autoCloseRegistration),
                  volunteerHours: editing.eventType === 'VOLUNTEERING' ? editing.volunteerHours : undefined,
                  volunteerCategory: editing.eventType === 'VOLUNTEERING' ? editing.volunteerCategory : undefined,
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
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.waitlistEnabled)}
                    onChange={(e) => setEditing({ ...editing, waitlistEnabled: e.target.checked })}
                    className="accent-[#FF008C]"
                  />
                  {pickText(lang, { ru: 'Лист ожидания включён', en: 'Waitlist enabled', uz: 'Kutish navbati yoqilgan' })}
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.autoCloseRegistration)}
                    onChange={(e) => setEditing({ ...editing, autoCloseRegistration: e.target.checked })}
                    className="accent-[#00E5A0]"
                  />
                  {pickText(lang, { ru: 'Автозакрытие регистрации', en: 'Auto-close when full', uz: "To‘lganda yopish" })}
                </label>
              </div>
              {editing.eventType === 'VOLUNTEERING' && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  <Select
                    label={pickText(lang, { ru: 'Категория волонтёрства', en: 'Volunteer Category', uz: 'Kategoriya' })}
                    value={editing.volunteerCategory || VOLUNTEER_CATEGORIES[0].id}
                    onChange={(e) => setEditing({ ...editing, volunteerCategory: e.target.value })}
                  >
                    {VOLUNTEER_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c[lang]}</option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    min="0"
                    max="500"
                    label={pickText(lang, { ru: 'Часов работы', en: 'Volunteer hours', uz: 'Soatlar' })}
                    value={String(editing.volunteerHours || 0)}
                    onChange={(e) => setEditing({ ...editing, volunteerHours: Number(e.target.value) })}
                  />
                </div>
              )}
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
