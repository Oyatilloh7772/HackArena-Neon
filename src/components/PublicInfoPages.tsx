import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Search, ShieldCheck, Trophy, Users } from 'lucide-react';
import { Link } from './RouterLink.tsx';
import { Badge, Button, Card, DataTable, EmptyState, Input, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatMoney } from '../lib/pricing.ts';
import { getSubmissionStatusLabel, pickText } from '../lib/i18nHelpers.ts';

export function CategoriesPage() {
  const { categories, hackathons } = useData();
  const { lang } = useI18n();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
          <span className="text-[#FF008C]">///</span>
          {pickText(lang, { ru: 'Направления', en: 'Tracks', uz: 'Yo‘nalishlar' })}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
          {pickText(lang, {
            ru: 'Категории соревнований',
            en: 'Competition Categories',
            uz: 'Musobaqa kategoriyalari',
          })}
        </h1>
        <p className="text-[#B9B5CC] max-w-2xl">
          {pickText(lang, {
            ru: 'Тематические направления хакатонов: от ИИ и FinTech до климата и кибербезопасности.',
            en: 'Tracks spanning AI engineering, FinTech, clean energy, and cybersecurity.',
            uz: 'AI, FinTech, yashil texnologiyalar va kiberxavfsizlik bo‘yicha yo‘nalishlar.',
          })}
        </p>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title={pickText(lang, {
            ru: 'Категории пока не созданы',
            en: 'No categories created yet',
            uz: 'Kategoriyalar hali yaratilmagan',
          })}
          description={pickText(lang, {
            ru: 'Администратор может добавить направления в панели управления.',
            en: 'Admins can add competition tracks in the admin console.',
            uz: 'Administrator boshqaruv panelida yangi yo‘nalishlar qo‘shishi mumkin.',
          })}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to="/hackathons"
              className={`group rounded-2xl p-6 neon-card ${idx % 2 === 0 ? 'neon-card-pink' : ''} space-y-3`}
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className={idx % 2 === 0 ? 'text-[#FF008C]' : 'text-[#00F0FF]'}>
                  // {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[#B9B5CC]">
                  {hackathons.filter((h) => h.category === cat.name).length}{' '}
                  {pickText(lang, { ru: 'событий', en: 'events', uz: 'tadbir' })}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-white group-hover:text-[#00F0FF] transition-colors">
                {cat.name}
              </h2>
              <p className="text-sm text-[#B9B5CC] leading-relaxed">{cat.description}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeamsPublicPage() {
  const { lang } = useI18n();
  const { showToast } = useToast();
  const { firebaseUser, profile } = useAuth();
  const { teams, joinTeamByCode } = useData();
  const [search, setSearch] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);

  const visibleTeams = teams.filter(
    (tm) =>
      tm.name.toLowerCase().includes(search.toLowerCase()) ||
      tm.hackathonTitle.toLowerCase().includes(search.toLowerCase()),
  );

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      showToast(
        pickText(lang, {
          ru: 'Сначала войдите в аккаунт.',
          en: 'Please sign in first.',
          uz: 'Avval tizimga kiring.',
        }),
        'error',
      );
      return;
    }
    setBusy(true);
    const res = await joinTeamByCode(inviteCode, firebaseUser.uid, profile?.displayName);
    setBusy(false);
    if (res.ok) {
      setInviteCode('');
      showToast(
        pickText(lang, {
          ru: `Вы присоединились к команде «${res.message}».`,
          en: `Joined team "${res.message}".`,
          uz: `"${res.message}" jamoasiga qo‘shildingiz.`,
        }),
        'success',
      );
    } else {
      showToast(
        pickText(lang, {
          ru: 'Команда с таким кодом не найдена или нет свободных мест.',
          en: 'Team code not found or team is full.',
          uz: 'Bunday kodli jamoa topilmadi yoki joy yo‘q.',
        }),
        'error',
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
            <span className="text-[#FF008C]">///</span>
            {pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' })}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
            {pickText(lang, { ru: 'Поиск команды', en: 'Find a Team', uz: 'Jamoa topish' })}
          </h1>
          <p className="text-[#B9B5CC] max-w-2xl">
            {pickText(lang, {
              ru: 'Присоединяйтесь к существующей команде по инвайт-коду или создайте свою в личном кабинете.',
              en: 'Join an existing team via invite code or create your own inside your dashboard.',
              uz: 'Taklif kodi bilan jamoaga qo‘shiling yoki shaxsiy kabinetda yangi jamoa yarating.',
            })}
          </p>
        </div>
        <Link
          to={firebaseUser ? '/dashboard/teams' : '/login'}
          className="neon-btn-primary px-5 py-2.5 text-sm font-semibold rounded-lg self-start md:self-auto"
        >
          {pickText(lang, { ru: 'Создать команду', en: 'Create Team', uz: 'Jamoa yaratish' })}
        </Link>
      </div>

      <Card className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        <div className="relative">
          <Search className="w-4 h-4 text-[#B9B5CC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pickText(lang, {
              ru: 'Поиск по названию команды или хакатона...',
              en: 'Search by team or hackathon...',
              uz: 'Jamoa yoki xakaton bo‘yicha qidirish...',
            })}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#0D0918] border border-[#8B5CF6]/25 rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35"
          />
        </div>
        <form onSubmit={handleJoin} className="flex gap-2">
          <Input
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder={pickText(lang, {
              ru: 'Код приглашения (напр. TEAM-1234)',
              en: 'Invite code (e.g. TEAM-1234)',
              uz: 'Taklif kodi (mas. TEAM-1234)',
            })}
            className="uppercase"
          />
          <Button type="submit" loading={busy}>
            {pickText(lang, { ru: 'Войти', en: 'Join', uz: 'Qo‘shilish' })}
          </Button>
        </form>
      </Card>

      {visibleTeams.length === 0 ? (
        <EmptyState
          icon={<Users className="w-10 h-10" />}
          title={pickText(lang, {
            ru: firebaseUser ? 'Вы пока не состоите в командах' : 'Войдите для просмотра и создания команд',
            en: firebaseUser ? 'No teams yet' : 'Sign in to view and create teams',
            uz: firebaseUser ? 'Hozircha jamoalar yo‘q' : 'Jamoalarni ko‘rish uchun kiring',
          })}
          description={pickText(lang, {
            ru: 'В целях приватности Firestore показывает участнику его активные команды. Создайте команду в личном кабинете и поделитесь инвайт-кодом.',
            en: 'For privacy, Firestore scopes team lists to active members. Create a team in your dashboard and share its invite code.',
            uz: 'Maxfiylik uchun Firestore foydalanuvchiga o‘z jamoalarini ko‘rsatadi. Kabinetda jamoa yarating va kodni ulashing.',
          })}
          action={
            <Link
              to={firebaseUser ? '/dashboard/teams' : '/login'}
              className="neon-btn-secondary px-5 py-2 text-xs font-semibold rounded-lg"
            >
              {firebaseUser
                ? pickText(lang, { ru: 'Мои команды', en: 'My Teams', uz: 'Mening jamoalarim' })
                : pickText(lang, { ru: 'Войти в аккаунт', en: 'Sign In', uz: 'Kirish' })}
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleTeams.map((tm) => (
            <Card key={tm.id} hover className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display font-bold text-white">{tm.name}</h2>
                <Badge tone="cyan">{tm.memberIds.length}/{tm.maxSize}</Badge>
              </div>
              <p className="text-xs text-[#00F0FF]">{tm.hackathonTitle}</p>
              <p className="text-xs text-[#B9B5CC] line-clamp-2">{tm.description}</p>
              <div className="pt-2 border-t border-white/10 text-[11px] text-[#B9B5CC] flex justify-between">
                <span>{pickText(lang, { ru: 'Капитан', en: 'Captain', uz: 'Sardor' })}: {tm.leaderName}</span>
                <span className="font-mono text-[#FF008C]">{tm.inviteCode}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function LeaderboardPage() {
  const { workspaces } = useAuth();
  const { submissions } = useData();
  const { t, lang } = useI18n();
  const ranked = [...submissions].sort((a, b) => b.averageScore - a.averageScore);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
            <span className="text-[#FF008C]">///</span>
            {t.nav.leaderboard}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
            {pickText(lang, {
              ru: 'Глобальный рейтинг',
              en: 'Global Leaderboard',
              uz: 'Global reyting',
            })}
          </h1>
          <p className="text-[#B9B5CC]">
            {pickText(lang, {
              ru: 'Актуальные позиции проектов по средним оценкам жюри (шкала 0–100).',
              en: 'Live project rankings aggregated from judge evaluations (0–100 scale).',
              uz: 'Hakamlar baholari (0–100) bo‘yicha loyihalarning jonli reytingi.',
            })}
          </p>
        </div>
        {workspaces.includes('/judge') && (
          <Link to="/judge" className="neon-btn-primary px-4 py-2 text-xs font-semibold rounded-lg self-start sm:self-auto">
            {pickText(lang, { ru: 'Открыть панель жюри', en: 'Open Judge Portal', uz: 'Hakam paneli' })}
          </Link>
        )}
      </div>

      <DataTable
        rows={ranked}
        emptyTitle={pickText(lang, {
          ru: 'Оценённых проектов пока нет',
          en: 'No evaluated projects yet',
          uz: 'Baholangan loyihalar hali yo‘q',
        })}
        emptyDescription={pickText(lang, {
          ru: 'Проекты появятся здесь после отправки участниками.',
          en: 'Submitted projects will appear here automatically.',
          uz: 'Loyihalar yuborilgandan keyin shu yerda ko‘rinadi.',
        })}
        columns={[
          {
            key: 'rank',
            header: '#',
            render: (sub) => {
              const i = ranked.indexOf(sub);
              return (
                <span className={`font-mono font-bold ${i === 0 ? 'text-[#FF008C]' : i < 3 ? 'text-[#00F0FF]' : 'text-[#B9B5CC]'}`}>
                  #{i + 1}
                </span>
              );
            },
          },
          {
            key: 'title',
            header: pickText(lang, { ru: 'Проект', en: 'Project', uz: 'Loyiha' }),
            render: (sub) => (
              <div className="space-y-0.5">
                <div className="font-semibold text-white">{sub.title}</div>
                <div className="text-xs text-[#B9B5CC] line-clamp-1 max-w-sm">{sub.summary}</div>
                {sub.repoUrl && (
                  <a
                    href={sub.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#00F0FF] hover:underline"
                  >
                    GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ),
          },
          {
            key: 'team',
            header: pickText(lang, { ru: 'Команда', en: 'Team', uz: 'Jamoa' }),
            render: (sub) => <span className="text-[#B9B5CC]">{sub.teamName}</span>,
          },
          {
            key: 'hackathon',
            header: pickText(lang, { ru: 'Хакатон', en: 'Hackathon', uz: 'Xakaton' }),
            render: (sub) => <span className="text-[#B9B5CC] text-xs">{sub.hackathonTitle}</span>,
          },
          {
            key: 'status',
            header: t.common.status,
            render: (sub) => <Badge tone="purple">{getSubmissionStatusLabel(sub.status, lang)}</Badge>,
          },
          {
            key: 'reviews',
            header: pickText(lang, { ru: 'Оценки', en: 'Reviews', uz: 'Baholar' }),
            align: 'right',
            render: (sub) => <span className="font-mono text-[#B9B5CC]">{sub.evaluationCount}</span>,
          },
          {
            key: 'score',
            header: pickText(lang, { ru: 'Балл', en: 'Score', uz: 'Ball' }),
            align: 'right',
            render: (sub) => (
              <span className="font-mono font-bold text-[#00F0FF] tabular-nums">
                {sub.averageScore.toFixed(1)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

export function OrganizersPublicPage() {
  const { workspaces } = useAuth();
  const { hackathons } = useData();
  const { lang } = useI18n();
  const orgMap = new Map<string, { id: string; name: string; events: number; prizeMinor: number; currency: 'USD' | 'UZS' | 'EUR' }>();
  for (const h of hackathons) {
    const existing = orgMap.get(h.organizerId);
    if (existing) existing.events += 1;
    else orgMap.set(h.organizerId, { id: h.organizerId, name: h.organizerName, events: 1, prizeMinor: h.prizePoolMinor, currency: h.currency });
  }
  const list = Array.from(orgMap.values());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
            <span className="text-[#FF008C]">///</span>
            {pickText(lang, { ru: 'Организаторам', en: 'For Organizers', uz: 'Tashkilotchilarga' })}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
            {pickText(lang, {
              ru: 'Проверенные организаторы',
              en: 'Verified Organizers',
              uz: 'Tasdiqlangan tashkilotchilar',
            })}
          </h1>
          <p className="text-[#B9B5CC]">
            {pickText(lang, {
              ru: 'Университеты, IT-сообщества и компании, проводящие соревнования на платформе HackArena.',
              en: 'Universities, developer communities, and companies hosting events on HackArena.',
              uz: 'HackArena platformasida musobaqalar o‘tkazuvchi universitetlar va hamjamiyatlar.',
            })}
          </p>
        </div>
        {workspaces.includes('/organizer') && (
          <Link to="/organizer" className="neon-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg self-start md:self-auto">
            {pickText(lang, { ru: 'Открыть панель', en: 'Organizer Console', uz: 'Panelni ochish' })}
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-9 h-9" />}
          title={pickText(lang, {
            ru: 'Пока нет активных организаторов',
            en: 'No active organizers yet',
            uz: 'Faol tashkilotchilar hali yo‘q',
          })}
          description={pickText(lang, {
            ru: 'Организаторы отобразятся здесь после публикации первых мероприятий.',
            en: 'Organizers appear here automatically after publishing events.',
            uz: 'Birinchi tadbirlar e’lon qilingach, tashkilotchilar shu yerda ko‘rinadi.',
          })}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {list.map((org) => (
            <Card key={org.id} hover className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">{org.name}</h2>
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10 text-xs">
                <div>
                  <span className="text-[#B9B5CC] block">
                    {pickText(lang, { ru: 'События', en: 'Events', uz: 'Tadbirlar' })}
                  </span>
                  <span className="font-mono text-sm font-bold text-white">{org.events}</span>
                </div>
                <div>
                  <span className="text-[#B9B5CC] block">
                    {pickText(lang, { ru: 'Призовой фонд', en: 'Featured Pool', uz: 'Mukofot fondi' })}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#00F0FF]">
                    {formatMoney(org.prizeMinor, org.currency)}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface ProviderState {
  id: string;
  name: string;
  region: string;
  currencies: string[];
  configured: boolean;
}

export function PricingPage() {
  const { settings, systemCapabilities } = useData();
  const { lang } = useI18n();
  const [providers, setProviders] = useState<ProviderState[]>([]);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);

  useEffect(() => {
    fetch('/api/payments/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.providers) setProviders(data.providers);
        if (typeof data?.paymentsEnabled === 'boolean') setPaymentsEnabled(data.paymentsEnabled);
      })
      .catch(() => {});
  }, []);

  const feePct = systemCapabilities?.commissionPct ?? settings.commissionPct ?? 4;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      <div className="max-w-2xl space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00E5FF]">
          <span className="text-[#FF008A]">///</span>
          {pickText(lang, { ru: 'Тарифы и оплата', en: 'Pricing & Payments', uz: 'Tariflar va to‘lov' })}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
          {pickText(lang, {
            ru: 'Прозрачные тарифы HackArena',
            en: 'Transparent HackArena Fees',
            uz: 'Shaffof HackArena tariflari',
          })}
        </h1>
        <p className="text-[#B9B5CC]">
          {pickText(lang, {
            ru: 'Все финансовые расчёты выполняются на сервере в целых единицах (тийин/центы), без ошибок округления.',
            en: 'All fee calculations run on the server using exact integer minor units.',
            uz: 'Barcha hisob-kitoblar serverda butun birliklarda amalga oshiriladi.',
          })}
        </p>
      </div>

      {!paymentsEnabled && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-5 py-4 text-sm text-amber-100 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
          <span>
            {pickText(lang, {
              ru: 'Онлайн-оплата скоро появится. Бесплатные хакатоны и волонтёрские мероприятия доступны прямо сейчас.',
              en: 'Online payments are coming soon. Free hackathons and volunteering events are available right now.',
              uz: 'Onlayn to‘lov tez kunda ishga tushadi. Bepul xakaton va volontyorlik tadbirlari hozir mavjud.',
            })}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card hover accent="cyan" className="p-6 space-y-4">
          <div className="text-xs font-medium text-[#00E5FF]">
            {pickText(lang, { ru: 'Для сообществ и вузов', en: 'For communities & universities', uz: 'Hamjamiyatlar uchun' })}
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Бесплатные хакатоны', en: 'Free Hackathons', uz: 'Bepul xakatonlar' })}
          </h2>
          <div className="font-mono text-4xl font-bold text-[#00E5FF]">0%</div>
          <p className="text-sm text-[#B9B5CC] leading-relaxed">
            {pickText(lang, {
              ru: 'Регистрация участников, ограничение мест, лист ожидания, команды, проекты, судейство и сертификаты.',
              en: 'Registration, capacity limits, waitlist, teams, submissions, judging, and certificates.',
              uz: 'Ro‘yxatdan o‘tish, joy limiti, navbat, jamoalar, loyihalar, hakamlik va sertifikatlar.',
            })}
          </p>
        </Card>

        <Card hover accent="cyan" className="p-6 space-y-4 border-[#00E5A0]/35">
          <div className="text-xs font-medium text-[#00E5A0]">
            {pickText(lang, { ru: 'Для социальных инициатив', en: 'For social impact', uz: 'Ijtimoiy tashabbuslar uchun' })}
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' })}
          </h2>
          <div className="font-mono text-4xl font-bold text-[#00E5A0]">0%</div>
          <p className="text-sm text-[#B9B5CC] leading-relaxed">
            {pickText(lang, {
              ru: 'Всегда бесплатно для участников. Учёт подтверждённых часов, заявки без команд и волонтёрские сертификаты.',
              en: 'Always free for participants. Verified volunteer hours, solo sign-ups, and volunteer certificates.',
              uz: 'Ishtirokchilar uchun doimo bepul. Tasdiqlangan soatlar va volontyorlik sertifikatlari.',
            })}
          </p>
        </Card>

        <Card hover accent="pink" className="p-6 space-y-4">
          <div className="text-xs font-medium text-[#FF008A]">
            {pickText(lang, { ru: 'Для коммерческих событий', en: 'For paid events', uz: 'Pullik tadbirlar uchun' })}
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            {pickText(lang, { ru: 'Платные хакатоны', en: 'Paid Hackathons', uz: 'Pullik xakatonlar' })}
          </h2>
          <div className="font-mono text-4xl font-bold text-[#FF008A]">{feePct}%</div>
          <p className="text-sm text-[#B9B5CC] leading-relaxed">
            {pickText(lang, {
              ru: `Фиксированная комиссия платформы ${feePct}% (без учёта комиссии провайдера). Организатор получает ${100 - feePct}%.`,
              en: `Fixed ${feePct}% platform fee (excluding payment processor fee). Organizers receive ${100 - feePct}%.`,
              uz: `Platforma komissiyasi ${feePct}% (provayder komissiyasiz). Tashkilotchi ${100 - feePct}% oladi.`,
            })}
          </p>
        </Card>
      </div>

      {/* Exact UZS Breakdown Example */}
      <Card className="p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          {pickText(lang, {
            ru: 'Пример расчёта (без комиссии платёжного провайдера)',
            en: 'Fee Breakdown Example (before processor fee)',
            uz: "Hisob-kitob namunasi (to‘lov provayderi komissiyasiz)",
          })}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="rounded-xl bg-[#070710] border border-white/10 p-4 space-y-1">
            <div className="text-xs text-[#B9B5CC]">
              {pickText(lang, { ru: 'Стоимость участия', en: 'Ticket price', uz: 'Ishtirok narxi' })}
            </div>
            <div className="font-mono text-xl font-bold text-white tabular-nums">100 000 UZS</div>
          </div>
          <div className="rounded-xl bg-[#070710] border border-[#FF008A]/30 p-4 space-y-1">
            <div className="text-xs text-[#B9B5CC]">
              {pickText(lang, { ru: `Комиссия HackArena (${feePct}%)`, en: `HackArena fee (${feePct}%)`, uz: `HackArena komissiyasi (${feePct}%)` })}
            </div>
            <div className="font-mono text-xl font-bold text-[#FF008A] tabular-nums">
              {(1000 * feePct).toLocaleString('en-US').replace(/,/g, ' ')} UZS
            </div>
          </div>
          <div className="rounded-xl bg-[#070710] border border-[#00E5A0]/30 p-4 space-y-1">
            <div className="text-xs text-[#B9B5CC]">
              {pickText(lang, { ru: `Организатор получает (${100 - feePct}%)`, en: `Organizer receives (${100 - feePct}%)`, uz: `Tashkilotchi oladi (${100 - feePct}%)` })}
            </div>
            <div className="font-mono text-xl font-bold text-[#00E5A0] tabular-nums">
              {(1000 * (100 - feePct)).toLocaleString('en-US').replace(/,/g, ' ')} UZS
            </div>
          </div>
        </div>
      </Card>

      {/* Honest provider integration status */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#00E5FF]" />
          {pickText(lang, {
            ru: 'Статус платёжных провайдеров (UZS / USD / EUR)',
            en: 'Payment Provider Status (UZS / USD / EUR)',
            uz: 'To‘lov provayderlari holati (UZS / USD / EUR)',
          })}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(providers.length > 0
            ? providers
            : [
                { id: 'GLOBAL_PAY', name: 'Global Pay', region: 'Global & UZ', currencies: ['UZS', 'USD', 'EUR'], configured: false },
                { id: 'CLICK', name: 'Click', region: 'Uzbekistan', currencies: ['UZS'], configured: false },
                { id: 'PAYME', name: 'Payme', region: 'Uzbekistan', currencies: ['UZS'], configured: false },
                { id: 'UZUM', name: 'Uzum Bank', region: 'Uzbekistan', currencies: ['UZS'], configured: false },
                { id: 'STRIPE', name: 'Stripe', region: 'Global', currencies: ['USD', 'EUR'], configured: false },
                { id: 'PAYPAL', name: 'PayPal', region: 'Global', currencies: ['USD', 'EUR'], configured: false },
              ]
          ).map((p) => (
            <Card key={p.id} className="p-4 space-y-2">
              <div className="font-display font-bold text-white">{p.name}</div>
              <div className="text-[11px] font-mono text-[#B9B5CC]">{p.currencies.join(' / ')}</div>
              <Badge tone={p.configured ? 'success' : 'warning'}>
                {p.configured
                  ? pickText(lang, { ru: 'Подключён', en: 'Connected', uz: 'Ulangan' })
                  : pickText(lang, {
                      ru: 'Онлайн-оплата скоро появится',
                      en: 'Coming soon',
                      uz: 'Tez kunda',
                    })}
              </Badge>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { lang } = useI18n();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white">
        {pickText(lang, { ru: 'О платформе HackArena', en: 'About HackArena', uz: 'HackArena haqida' })}
      </h1>
      <p className="text-base text-[#B9B5CC] leading-relaxed">
        {pickText(lang, {
          ru: 'HackArena — международная платформа для проведения и участия в хакатонах с поддержкой русского, узбекского и английского языков, командной работы, судейства и строгого разграничения ролей.',
          en: 'HackArena is an international platform for running and joining hackathons with Russian, Uzbek, and English localization, team collaboration, judging, and role-based access control.',
          uz: 'HackArena — rus, o‘zbek va ingliz tillarini, jamoaviy ishni, hakamlikni va rollarni qat’iy ajratishni qo‘llab-quvvatlaydigan xalqaro xakaton platformasi.',
        })}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5 space-y-1.5">
          <h2 className="font-display font-bold text-white">
            {pickText(lang, { ru: 'Безопасность и роли', en: 'Security & Roles', uz: 'Xavfsizlik va rollar' })}
          </h2>
          <p className="text-sm text-[#B9B5CC]">
            {pickText(lang, {
              ru: 'Изоляция данных участников, проверка прав в Firestore Security Rules и защита серверных маршрутов.',
              en: 'Strict participant data isolation, Firestore Security Rules, and protected API routes.',
              uz: 'Ishtirokchi ma’lumotlarini ajratish, Firestore xavfsizlik qoidalari va himoyalangan server yo‘llari.',
            })}
          </p>
        </Card>
        <Card className="p-5 space-y-1.5">
          <h2 className="font-display font-bold text-white">
            {pickText(lang, { ru: 'Прозрачное судейство', en: 'Transparent Judging', uz: 'Shaffof hakamlik' })}
          </h2>
          <p className="text-sm text-[#B9B5CC]">
            {pickText(lang, {
              ru: 'Оценка по 4 критериям (100 баллов), запрет оценивания собственного проекта и автоматический рейтинг.',
              en: '4-criterion 100-point rubric, self-judging protection, and automated leaderboard.',
              uz: '4 ta mezon bo‘yicha 100 ballik baholash va avtomatik reyting jadvali.',
            })}
          </p>
        </Card>
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'terms' | 'privacy' }) {
  const { t, lang } = useI18n();
  const isTerms = type === 'terms';
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
      <h1 className="font-display text-3xl font-extrabold italic text-white">
        {isTerms ? t.common.terms : t.common.privacy}
      </h1>
      <Card className="p-6 space-y-4 text-sm text-[#B9B5CC] leading-relaxed">
        {isTerms ? (
          <>
            <p>
              {pickText(lang, {
                ru: 'Регистрация на бесплатные мероприятия подтверждается после записи в Firestore. Платные регистрации активируются только после подключения и серверной проверки платёжного провайдера.',
                en: 'Free event registrations confirm once saved to Firestore. Paid registrations activate only after server-side payment provider verification.',
                uz: 'Bepul tadbirlarga ro‘yxatdan o‘tish Firestore’ga yozilgach tasdiqlanadi. Pullik ro‘yxatdan o‘tish faqat server tomonida to‘lov tasdiqlangach faollashadi.',
              })}
            </p>
            <p>
              {pickText(lang, {
                ru: 'Все административные действия фиксируются в неизменяемом журнале аудита.',
                en: 'All administrative actions are recorded in an immutable audit ledger.',
                uz: 'Barcha ma’muriy amallar o‘zgarmas audit jurnalida qayd etiladi.',
              })}
            </p>
          </>
        ) : (
          <>
            <p>
              {pickText(lang, {
                ru: 'HackArena хранит только данные, необходимые для участия в соревнованиях. Личный email и финансовые записи доступны только владельцу аккаунта и авторизованным администраторам.',
                en: 'HackArena stores only data required to operate competitions. Private emails and payment records are isolated to the account owner and authorized admins.',
                uz: 'HackArena faqat musobaqalarda qatnashish uchun zarur ma’lumotlarni saqlaydi. Shaxsiy email va to‘lovlar faqat hisob egasi va administratorlarga ko‘rinadi.',
              })}
            </p>
            <p>
              {pickText(lang, {
                ru: 'Номера банковских карт и CVV никогда не запрашиваются и не хранятся в HackArena.',
                en: 'Payment card numbers and CVV codes are never collected or stored by HackArena.',
                uz: 'Bank karta raqamlari va CVV kodlari HackArena’da hech qachon saqlanmaydi.',
              })}
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
