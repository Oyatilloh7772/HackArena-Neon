import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Heart,
  MapPin,
  Search,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { Link } from './RouterLink.tsx';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { Countdown } from './Countdown.tsx';
import { CapacityMeter } from './CapacityMeter.tsx';
import { Badge, Button, Card, EmptyState, Input, Select, SkeletonLoader, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import {
  canRegisterParticipationMode,
  computeCapacitySnapshot,
  isRegistrationWindowOpen,
} from '../lib/capacity.ts';
import { validateLatinLegalName } from '../lib/certificates.ts';
import {
  calculateRegistrationPrice,
  formatMoney,
  type CurrencyCode,
  type ParticipationType,
  type PriceBreakdown,
  type RegistrationTier,
} from '../lib/pricing.ts';
import type { PaymentProvider } from '../lib/paymentAdapters.ts';
import {
  formatDateRange,
  formatShortDate,
  getDifficultyLabel,
  getFormatLabel,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  pickText,
} from '../lib/i18nHelpers.ts';
import type { HackathonDifficulty, HackathonStatus, RegistrationRecord } from '../types/hackarena.ts';

const PAGE_SIZE = 9;

export function HackathonsCatalogPage() {
  const { workspaces } = useAuth();
  const { t, lang } = useI18n();
  const { hackathons, categories, favorites, toggleFavorite, loadingPublic } = useData();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedFormat, setSelectedFormat] = useState<'ALL' | 'Online' | 'Hybrid' | 'In-person'>('ALL');
  const [priceFilter, setPriceFilter] = useState<'ALL' | 'FREE' | 'PAID'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | HackathonStatus>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<'ALL' | HackathonDifficulty>('ALL');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'UPCOMING' | 'MONTH'>('ALL');
  const [minPrize, setMinPrize] = useState('');
  const [sortBy, setSortBy] = useState<'SOONEST' | 'PRIZE' | 'POPULAR' | 'NEWEST'>('SOONEST');
  const [page, setPage] = useState(1);

  const countries = useMemo(() => {
    const set = new Set<string>();
    for (const h of hackathons) {
      if (h.country) set.add(h.country);
      else if (h.location && !h.location.toLowerCase().includes('online')) set.add(h.location);
    }
    return Array.from(set).sort();
  }, [hackathons]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const minPrizeNum = Number(minPrize) > 0 ? Number(minPrize) * 100 : 0;

    return hackathons
      .filter((h) => {
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q ||
          h.title.toLowerCase().includes(q) ||
          h.tagline.toLowerCase().includes(q) ||
          h.organizerName.toLowerCase().includes(q);
        const matchesCategory = selectedCategory === 'ALL' || h.category === selectedCategory;
        const matchesFormat = selectedFormat === 'ALL' || h.format === selectedFormat;
        const matchesPrice =
          priceFilter === 'ALL' ||
          (priceFilter === 'FREE' ? h.feeIndividualMinor === 0 : h.feeIndividualMinor > 0);
        const matchesStatus = statusFilter === 'ALL' || h.status === statusFilter;
        const matchesDifficulty =
          difficultyFilter === 'ALL' || (h.difficulty || 'INTERMEDIATE') === difficultyFilter;
        const countryValue = h.country || h.location || '';
        const matchesCountry =
          countryFilter === 'ALL' || countryValue.toLowerCase().includes(countryFilter.toLowerCase());
        const startMs = Date.parse(h.startDate || '');
        const matchesDate =
          dateFilter === 'ALL' ||
          (dateFilter === 'UPCOMING' && !Number.isNaN(startMs) && startMs >= now - 86_400_000) ||
          (dateFilter === 'MONTH' &&
            !Number.isNaN(startMs) &&
            startMs >= now - 86_400_000 &&
            startMs <= now + 31 * 86_400_000);
        const matchesPrize = minPrizeNum === 0 || h.prizePoolMinor >= minPrizeNum;
        return (
          matchesSearch &&
          matchesCategory &&
          matchesFormat &&
          matchesPrice &&
          matchesStatus &&
          matchesDifficulty &&
          matchesCountry &&
          matchesDate &&
          matchesPrize
        );
      })
      .sort((a, b) => {
        if (sortBy === 'PRIZE') return b.prizePoolMinor - a.prizePoolMinor;
        if (sortBy === 'POPULAR') return b.registeredCount - a.registeredCount;
        if (sortBy === 'NEWEST') return b.createdAt.localeCompare(a.createdAt);
        return (Date.parse(a.startDate || '') || 0) - (Date.parse(b.startDate || '') || 0);
      });
  }, [
    hackathons,
    search,
    selectedCategory,
    selectedFormat,
    priceFilter,
    statusFilter,
    difficultyFilter,
    countryFilter,
    dateFilter,
    minPrize,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, selectedCategory, selectedFormat, priceFilter, statusFilter, difficultyFilter, countryFilter, dateFilter, minPrize, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
            <span className="text-[#FF008C]">///</span>
            {pickText(lang, { ru: 'Каталог событий', en: 'Events Catalog', uz: 'Tadbirlar katalogi' })}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white tracking-tight">
            {t.hackathons.title}
          </h1>
          <p className="text-sm sm:text-base text-[#B9B5CC]">{t.hackathons.subtitle}</p>
        </div>
        {workspaces.includes('/organizer') && (
          <Link to="/organizer/hackathons" className="neon-btn-primary px-5 py-2.5 text-sm font-semibold rounded-lg self-start md:self-auto">
            {t.hackathons.createHackathon}
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-[#B9B5CC] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pickText(lang, {
                ru: 'Поиск по названию или организатору...',
                en: 'Search by title or organizer...',
                uz: 'Nomi yoki tashkilotchi bo‘yicha qidirish...',
              })}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#0D0918] border border-[#8B5CF6]/25 focus:border-[#00F0FF]/70 rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35"
            />
          </div>
          <div className="md:col-span-2">
            <Select value={selectedFormat} onChange={(e) => setSelectedFormat(e.target.value as typeof selectedFormat)}>
              <option value="ALL">{pickText(lang, { ru: 'Любой формат', en: 'All formats', uz: 'Barcha format' })}</option>
              <option value="Online">{getFormatLabel('Online', lang)}</option>
              <option value="Hybrid">{getFormatLabel('Hybrid', lang)}</option>
              <option value="In-person">{getFormatLabel('In-person', lang)}</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}>
              <option value="ALL">{pickText(lang, { ru: 'Любая цена', en: 'Free & Paid', uz: 'Bepul va pullik' })}</option>
              <option value="FREE">{t.common.free}</option>
              <option value="PAID">{pickText(lang, { ru: 'Платные', en: 'Paid', uz: 'Pullik' })}</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
              <option value="SOONEST">{pickText(lang, { ru: 'Сначала ближайшие', en: 'Soonest first', uz: 'Eng yaqinlari' })}</option>
              <option value="PRIZE">{pickText(lang, { ru: 'По призовому фонду', en: 'Highest prize pool', uz: 'Eng katta mukofot' })}</option>
              <option value="POPULAR">{pickText(lang, { ru: 'По участникам', en: 'Most participants', uz: 'Ishtirokchilar soni' })}</option>
              <option value="NEWEST">{pickText(lang, { ru: 'Сначала новые', en: 'Newest first', uz: 'Eng yangilari' })}</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
            <option value="ALL">{pickText(lang, { ru: 'Все статусы', en: 'All statuses', uz: 'Barcha holatlar' })}</option>
            <option value="PUBLISHED">{getHackathonStatusLabel('PUBLISHED', lang)}</option>
            <option value="REGISTRATION_OPEN">{getHackathonStatusLabel('REGISTRATION_OPEN', lang)}</option>
            <option value="REGISTRATION_CLOSED">{getHackathonStatusLabel('REGISTRATION_CLOSED', lang)}</option>
            <option value="IN_PROGRESS">{getHackathonStatusLabel('IN_PROGRESS', lang)}</option>
            <option value="COMPLETED">{getHackathonStatusLabel('COMPLETED', lang)}</option>
          </Select>

          <Select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}>
            <option value="ALL">{pickText(lang, { ru: 'Любая дата', en: 'Any date', uz: 'Istalgan sana' })}</option>
            <option value="UPCOMING">{pickText(lang, { ru: 'Предстоящие', en: 'Upcoming', uz: 'Kelgusi' })}</option>
            <option value="MONTH">{pickText(lang, { ru: 'В этом месяце', en: 'Next 30 days', uz: '30 kun ichida' })}</option>
          </Select>

          <Select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}>
            <option value="ALL">{pickText(lang, { ru: 'Любая сложность', en: 'Any difficulty', uz: 'Har qanday daraja' })}</option>
            <option value="BEGINNER">{getDifficultyLabel('BEGINNER', lang)}</option>
            <option value="INTERMEDIATE">{getDifficultyLabel('INTERMEDIATE', lang)}</option>
            <option value="ADVANCED">{getDifficultyLabel('ADVANCED', lang)}</option>
          </Select>

          <Select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
            <option value="ALL">{pickText(lang, { ru: 'Любая страна', en: 'Any location', uz: 'Istalgan joy' })}</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>

          <Input
            type="number"
            min="0"
            value={minPrize}
            onChange={(e) => setMinPrize(e.target.value)}
            placeholder={pickText(lang, { ru: 'Приз от...', en: 'Min prize...', uz: 'Min mukofot...' })}
          />
        </div>

        {/* Categories strip */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category filters">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-[#FF008C] text-white'
                : 'bg-[#0D0918] text-[#B9B5CC] hover:text-white border border-[#8B5CF6]/20'
            }`}
          >
            {t.common.all}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.name
                  ? 'bg-[#FF008C] text-white'
                  : 'bg-[#0D0918] text-[#B9B5CC] hover:text-white border border-[#8B5CF6]/20'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </Card>

      {/* Results */}
      {loadingPublic ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <SkeletonLoader key={i} rows={3} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={t.hackathons.noResults}
          description={t.common.emptyDesc}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setSelectedCategory('ALL');
                setSelectedFormat('ALL');
                setPriceFilter('ALL');
                setStatusFilter('ALL');
                setDifficultyFilter('ALL');
                setCountryFilter('ALL');
                setDateFilter('ALL');
                setMinPrize('');
              }}
            >
              {pickText(lang, { ru: 'Сбросить фильтры', en: 'Reset filters', uz: 'Filtrlarni tozalash' })}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((h) => {
              const isFav = favorites.includes(h.id);
              return (
                <div
                  key={h.id}
                  className="group rounded-2xl overflow-hidden neon-card flex flex-col"
                >
                  <div className="aspect-video w-full overflow-hidden bg-[#0D0918] relative">
                    <ImageWithFallback
                      src={h.coverImage}
                      alt={h.title}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <Badge tone={getHackathonStatusTone(h.status)}>
                        {getHackathonStatusLabel(h.status, lang)}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      aria-label={pickText(lang, {
                        ru: isFav ? 'Убрать из избранного' : 'В избранное',
                        en: isFav ? 'Remove from favorites' : 'Add to favorites',
                        uz: isFav ? 'Sevimlilardan olish' : 'Sevimlilarga qo‘shish',
                      })}
                      onClick={() => toggleFavorite(h.id)}
                      className={`absolute top-3 right-3 p-2 rounded-lg backdrop-blur-md border transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-[#FF008C]/25 border-[#FF008C] text-[#FF008C]'
                          : 'bg-[#07050F]/70 border-white/15 text-white hover:border-[#FF008C]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#B9B5CC]">
                        <span className="text-[#00F0FF] truncate">{h.category}</span>
                        <span>{getFormatLabel(h.format, lang)}</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-white group-hover:text-[#00F0FF] transition-colors leading-snug">
                        {h.title}
                      </h2>
                      <p className="text-xs text-[#B9B5CC] line-clamp-2">{h.tagline}</p>
                      <div className="text-[11px] text-[#B9B5CC]/80 space-y-1 pt-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#FF008C]" />
                          <span>
                            {formatDateRange(h.startDate, h.endDate, lang)} ·{' '}
                            {pickText(lang, { ru: 'до', en: 'due', uz: 'gacha' })}{' '}
                            {formatShortDate(h.registrationDeadline, lang)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Users className="w-3.5 h-3.5 text-[#00F0FF]" />
                            <span className="font-mono tabular-nums">
                              {h.registeredCount}/{h.maxParticipants}
                            </span>
                          </span>
                          <span className="truncate">{h.organizerName}</span>
                        </div>
                        <div className="pt-2">
                          <CapacityMeter hackathon={h} compact />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[#B9B5CC]/70 block">{t.common.prizePool}</span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {formatMoney(h.prizePoolMinor, h.currency)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[#B9B5CC]/70 block">{t.hackathons.individual}</span>
                          <span className="font-mono font-bold text-[#00F0FF] tabular-nums">
                            {h.feeIndividualMinor === 0
                              ? t.common.free
                              : formatMoney(h.feeIndividualMinor, h.currency)}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/hackathons/${h.slug}`}
                        className="neon-btn-secondary w-full py-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center"
                      >
                        {pickText(lang, { ru: 'Подробнее', en: 'View details', uz: 'Batafsil' })}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t.common.back}
              </Button>
              <span className="text-xs font-mono text-[#B9B5CC] px-3">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                {pickText(lang, { ru: 'Далее', en: 'Next', uz: 'Keyingi' })}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface ProviderOption {
  id: PaymentProvider;
  name: string;
  region: string;
  currencies: CurrencyCode[];
  description: string;
  mode: 'LIVE' | 'UNCONFIGURED';
  configured: boolean;
}

export function HackathonDetailPage({ slug }: { slug: string }) {
  const { t, lang } = useI18n();
  const { showToast } = useToast();
  const {
    hackathons,
    registrations,
    waitlists,
    teams,
    settings,
    coupons,
    systemCapabilities,
    recordFreeRegistration,
    registerForHackathonAtomic,
    joinWaitlistAtomic,
    cancelRegistrationAtomic,
  } = useData();
  const { firebaseUser, profile } = useAuth();

  const hackathon = hackathons.find((h) => h.slug === slug);

  const [participationType, setParticipationType] = useState<ParticipationType>(
    hackathon?.participationMode === 'TEAM' ? 'TEAM' : 'INDIVIDUAL',
  );
  const [tier, setTier] = useState<RegistrationTier>('STANDARD');
  const [currency, setCurrency] = useState<CurrencyCode>(hackathon?.currency || 'USD');
  const [provider, setProvider] = useState<PaymentProvider>(
    hackathon?.currency === 'UZS' ? 'PAYME' : 'STRIPE',
  );
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponFeedback, setCouponFeedback] = useState('');
  const [teamName, setTeamName] = useState('');
  const [legalNameLatin, setLegalNameLatin] = useState('');
  const [participantEmail, setParticipantEmail] = useState(firebaseUser?.email || '');
  const [participantName, setParticipantName] = useState(profile?.displayName || '');
  const [providers, setProviders] = useState<ProviderOption[]>([
    { id: 'STRIPE', name: 'Stripe', region: 'Global', currencies: ['USD', 'EUR'], description: 'Cards, Apple Pay, Google Pay', mode: 'UNCONFIGURED', configured: false },
    { id: 'PAYPAL', name: 'PayPal', region: 'Global', currencies: ['USD', 'EUR'], description: 'Cross-border wallet', mode: 'UNCONFIGURED', configured: false },
    { id: 'CLICK', name: 'Click', region: 'Uzbekistan', currencies: ['UZS'], description: 'Uzcard & Humo', mode: 'UNCONFIGURED', configured: false },
    { id: 'PAYME', name: 'Payme', region: 'Uzbekistan', currencies: ['UZS'], description: 'Merchant API', mode: 'UNCONFIGURED', configured: false },
    { id: 'UZUM', name: 'Uzum Bank', region: 'Uzbekistan', currencies: ['UZS'], description: 'Uzum gateway', mode: 'UNCONFIGURED', configured: false },
  ]);
  const [breakdown, setBreakdown] = useState<PriceBreakdown | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedInvoice, setConfirmedInvoice] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser?.email) setParticipantEmail(firebaseUser.email);
    if (profile?.displayName) setParticipantName(profile.displayName);
  }, [firebaseUser, profile]);

  useEffect(() => {
    if (hackathon) {
      setCurrency(hackathon.currency);
      if (hackathon.participationMode === 'TEAM') setParticipationType('TEAM');
      else if (hackathon.participationMode === 'INDIVIDUAL') setParticipationType('INDIVIDUAL');
    }
  }, [hackathon]);

  useEffect(() => {
    fetch('/api/payments/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.providers?.length) setProviders(data.providers);
      })
      .catch(() => {});
  }, []);

  const matchedCouponPct = useMemo(() => {
    if (!appliedCoupon) return 0;
    const found = coupons.find((c) => c.active && c.code.toUpperCase() === appliedCoupon.toUpperCase());
    return found ? found.discountPct : 0;
  }, [coupons, appliedCoupon]);

  useEffect(() => {
    if (!hackathon) return;
    const baseFeeMinor =
      participationType === 'TEAM' ? hackathon.feeTeamMinor : hackathon.feeIndividualMinor;

    const calcLocal = () => {
      setBreakdown(
        calculateRegistrationPrice({
          baseFeeMinor,
          sourceCurrency: hackathon.currency,
          targetCurrency: currency,
          tier,
          earlyBirdDiscountPct: hackathon.earlyBirdDiscountPct,
          couponDiscountPct: matchedCouponPct,
          commissionPct: settings.commissionPct,
        }),
      );
    };

    fetch('/api/payments/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseFeeMinor,
        sourceCurrency: hackathon.currency,
        targetCurrency: currency,
        tier,
        earlyBirdDiscountPct: hackathon.earlyBirdDiscountPct,
        couponDiscountPct: matchedCouponPct,
        commissionPct: settings.commissionPct,
        eventType: hackathon.eventType || 'HACKATHON',
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.breakdown) setBreakdown(data.breakdown);
        else calcLocal();
      })
      .catch(calcLocal);
  }, [hackathon, participationType, tier, currency, matchedCouponPct, settings.commissionPct]);

  if (!hackathon) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          title={pickText(lang, {
            ru: 'Хакатон не найден',
            en: 'Hackathon not found',
            uz: 'Xakaton topilmadi',
          })}
          action={
            <Link to="/hackathons" className="neon-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg">
              {t.common.back}
            </Link>
          }
        />
      </div>
    );
  }

  const existingReg = firebaseUser
    ? registrations.find(
        (r) =>
          r.hackathonId === hackathon.id &&
          r.userId === firebaseUser.uid &&
          r.status !== 'CANCELLED' &&
          r.status !== 'REFUNDED',
      )
    : undefined;

  const existingWaitlist = firebaseUser
    ? waitlists.find(
        (w) =>
          w.hackathonId === hackathon.id &&
          w.userId === firebaseUser.uid &&
          (w.status === 'WAITING' || w.status === 'NOTIFIED'),
      )
    : undefined;

  const eventTeams = teams.filter((tm) => tm.hackathonId === hackathon.id);
  const regWindow = isRegistrationWindowOpen({
    openDate: hackathon.registrationOpenDate,
    deadline: hackathon.registrationDeadline,
    status: hackathon.status,
  });
  const deadlinePassed = !regWindow.open;
  const capacitySnap = computeCapacitySnapshot({
    maxParticipants: hackathon.maxParticipants,
    unlimitedParticipants: hackathon.unlimitedParticipants,
    registeredCount: hackathon.registeredCount || 0,
    reservedCount: hackathon.reservedCount || 0,
    maxTeams: hackathon.maxTeams,
    registeredTeamsCount: hackathon.registeredTeamsCount || 0,
  });
  const capacityFull =
    capacitySnap.isFull || (participationType === 'TEAM' && capacitySnap.teamsFull);
  const allowIndividual = canRegisterParticipationMode(hackathon.participationMode, 'INDIVIDUAL');
  const allowTeam = canRegisterParticipationMode(hackathon.participationMode, 'TEAM');

  const activeProvider = providers.find((p) => p.id === provider);
  const isVolunteering = hackathon.eventType === 'VOLUNTEERING';
  const paymentsEnabled = Boolean(systemCapabilities?.paymentsEnabled);

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    setAppliedCoupon(clean);
    if (!clean) {
      setCouponFeedback('');
      return;
    }
    const found = coupons.find((c) => c.active && c.code.toUpperCase() === clean);
    setCouponFeedback(
      found
        ? `${found.description} (-${found.discountPct}%)`
        : pickText(lang, {
            ru: 'Промокод не найден или истёк.',
            en: 'Coupon code not found or expired.',
            uz: 'Promo-kod topilmadi yoki muddati tugagan.',
          }),
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!firebaseUser) {
      setErrorMsg(
        pickText(lang, {
          ru: 'Войдите в аккаунт для регистрации на хакатон.',
          en: 'Please sign in to register for this hackathon.',
          uz: 'Ro‘yxatdan o‘tish uchun tizimga kiring.',
        }),
      );
      return;
    }

    if (existingReg) {
      setErrorMsg(
        pickText(lang, {
          ru: 'Вы уже зарегистрированы на это событие.',
          en: 'You are already registered for this event.',
          uz: 'Siz bu tadbirga allaqachon ro‘yxatdan o‘tgansiz.',
        }),
      );
      return;
    }

    if (deadlinePassed || capacityFull) {
      setErrorMsg(
        pickText(lang, {
          ru: deadlinePassed ? 'Дедлайн регистрации уже прошёл.' : 'Свободных мест больше нет.',
          en: deadlinePassed ? 'Registration deadline has passed.' : 'Event capacity is full.',
          uz: deadlinePassed ? 'Ro‘yxatdan o‘tish muddati tugagan.' : 'Bo‘sh joylar qolmagan.',
        }),
      );
      return;
    }

    if (!isVolunteering && !breakdown?.isFree) {
      setErrorMsg(
        systemCapabilities?.paymentsEnabled
          ? pickText(lang, {
              ru: 'Платная оплата временно недоступна: выбранный провайдер не настроен на сервере.',
              en: 'Paid checkout is temporarily unavailable: the selected payment provider is not configured on the server.',
              uz: 'Pullik to‘lov vaqtincha mavjud emas: tanlangan provayder serverda sozlanmagan.',
            })
          : pickText(lang, {
              ru: 'Онлайн-оплата скоро появится. Сейчас регистрация на платные мероприятия не принимает реальные платежи.',
              en: 'Online payments are coming soon. Paid checkout is currently disabled.',
              uz: "Onlayn to‘lov tez orada ishga tushadi.",
            }),
      );
      return;
    }

    if (legalNameLatin.trim()) {
      const latinCheck = validateLatinLegalName(legalNameLatin);
      if (!latinCheck.ok) {
        setErrorMsg(
          pickText(lang, {
            ru: 'Имя для сертификата должно быть написано латиницей (например, Alisher Karimov).',
            en: 'Certificate legal name must use Latin letters only.',
            uz: 'Sertifikat uchun ism lotin harflarida bo‘lishi kerak.',
          }),
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (systemCapabilities?.adminSdkConfigured) {
        const res = await registerForHackathonAtomic(hackathon.id, {
          participationType,
          teamName: participationType === 'TEAM' ? teamName.trim() : undefined,
          tier,
          couponCode: appliedCoupon || undefined,
          legalNameLatin: legalNameLatin.trim() || undefined,
          userName: participantName.trim() || profile?.displayName || 'Participant',
          userEmail: participantEmail.trim() || firebaseUser.email || '',
          isPaid: false,
          paymentProvider: 'FREE',
        });
        if (!res.ok) {
          throw new Error(res.error || 'REGISTRATION_FAILED');
        }
        setConfirmedInvoice(res.data?.registration.invoiceNumber || 'CONFIRMED');
        showToast(t.hackathons.registrationSuccess, 'success');
      } else {
        const now = new Date().toISOString();
        const regId = `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const invoiceNumber = `HA-${Date.now().toString(36).toUpperCase()}`;

        const record: RegistrationRecord = {
          id: regId,
          userId: firebaseUser.uid,
          hackathonId: hackathon.id,
          hackathonTitle: hackathon.title,
          userEmail: participantEmail.trim() || firebaseUser.email || '',
          userName: participantName.trim() || profile?.displayName || 'Participant',
          legalNameLatin: legalNameLatin.trim() || undefined,
          participationType: isVolunteering ? 'INDIVIDUAL' : participationType,
          teamName: !isVolunteering && participationType === 'TEAM' ? teamName.trim() : undefined,
          tier: isVolunteering ? 'STANDARD' : tier,
          couponCode: isVolunteering ? undefined : appliedCoupon || undefined,
          currency: breakdown?.currency || hackathon.currency,
          baseAmountMinor: 0,
          discountMinor: 0,
          commissionMinor: 0,
          commissionPctApplied: 0,
          eventType: hackathon.eventType || 'HACKATHON',
          totalAmountMinor: 0,
          netOrganizerMinor: 0,
          paymentProvider: 'FREE',
          paymentStatus: 'SUCCEEDED',
          invoiceNumber,
          status: 'CONFIRMED',
          createdAt: now,
          updatedAt: now,
        };

        await recordFreeRegistration(record);
        setConfirmedInvoice(invoiceNumber);
        showToast(t.hackathons.registrationSuccess, 'success');
      }
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'ALREADY_REGISTERED') {
        setErrorMsg(pickText(lang, { ru: 'Вы уже зарегистрированы.', en: 'Already registered.', uz: 'Allaqachon ro‘yxatdan o‘tgansiz.' }));
      } else if (code === 'CAPACITY_FULL' || code === 'TEAMS_FULL') {
        setErrorMsg(pickText(lang, { ru: 'Все места заняты.', en: 'All seats are taken.', uz: 'Barcha joylar band.' }));
      } else {
        setErrorMsg(
          pickText(lang, {
            ru: 'Не удалось сохранить регистрацию. Попробуйте позже.',
            en: 'Could not save registration. Please try again later.',
            uz: 'Ro‘yxatdan o‘tishni saqlab bo‘lmadi.',
          }),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async () => {
    setErrorMsg('');
    if (!firebaseUser) {
      setErrorMsg(pickText(lang, { ru: 'Войдите, чтобы встать в очередь.', en: 'Sign in to join the waitlist.', uz: 'Navbatga turish uchun tizimga kiring.' }));
      return;
    }
    setWaitlistBusy(true);
    const res = await joinWaitlistAtomic(hackathon.id, {
      participationType,
      seatCount: 1,
      teamName: participationType === 'TEAM' ? teamName.trim() || undefined : undefined,
      userName: participantName.trim() || profile?.displayName || 'Participant',
      userEmail: participantEmail.trim() || firebaseUser.email || '',
    });
    setWaitlistBusy(false);
    if (!res.ok) {
      setErrorMsg(
        res.error === 'ADMIN_SDK_UNCONFIGURED'
          ? pickText(lang, {
              ru: 'Лист ожидания требует настройки FIREBASE_SERVICE_ACCOUNT_JSON на сервере.',
              en: 'Waitlist requires FIREBASE_SERVICE_ACCOUNT_JSON on the server.',
              uz: 'Kutish navbati serverda FIREBASE_SERVICE_ACCOUNT_JSON talab qiladi.',
            })
          : pickText(lang, { ru: 'Не удалось встать в очередь.', en: 'Could not join waitlist.', uz: 'Navbatga qo‘shilib bo‘lmadi.' }),
      );
      return;
    }
    showToast(
      pickText(lang, {
        ru: `Вы в очереди! Позиция: #${res.data?.entry.position ?? 1}`,
        en: `Added to waitlist! Position #${res.data?.entry.position ?? 1}`,
        uz: `Navbatga qo‘shildingiz! O‘rin: #${res.data?.entry.position ?? 1}`,
      }),
      'success',
    );
  };

  const handleCancelRegistration = async () => {
    if (!existingReg) return;
    setCancelBusy(true);
    const res = await cancelRegistrationAtomic(hackathon.id, existingReg.id);
    setCancelBusy(false);
    if (res.ok) {
      setConfirmedInvoice(null);
      showToast(
        pickText(lang, {
          ru: 'Регистрация отменена, место освобождено.',
          en: 'Registration cancelled and seat released.',
          uz: 'Ro‘yxatdan o‘tish bekor qilindi.',
        }),
        'success',
      );
    } else {
      showToast(
        res.error === 'ADMIN_SDK_UNCONFIGURED'
          ? pickText(lang, {
              ru: 'Серверная отмена с авто-очередью требует FIREBASE_SERVICE_ACCOUNT_JSON.',
              en: 'Server cancellation requires FIREBASE_SERVICE_ACCOUNT_JSON.',
              uz: 'Serverda bekor qilish uchun FIREBASE_SERVICE_ACCOUNT_JSON kerak.',
            })
          : pickText(lang, { ru: 'Ошибка отмены регистрации.', en: 'Cancellation failed.', uz: 'Bekor qilishda xatolik.' }),
        'error',
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Link
        to="/hackathons"
        className="inline-flex items-center gap-1.5 text-sm text-[#B9B5CC] hover:text-[#00F0FF] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.common.back}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[#8B5CF6]/30 bg-[#0D0918] relative">
            <ImageWithFallback
              src={hackathon.coverImage}
              alt={hackathon.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4">
              <Badge tone={getHackathonStatusTone(hackathon.status)}>
                {getHackathonStatusLabel(hackathon.status, lang)}
              </Badge>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#B9B5CC]">
              <span className="text-[#00F0FF]">{hackathon.category}</span>
              <span>·</span>
              <span>{getFormatLabel(hackathon.format, lang)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FF008C]" />
                {hackathon.location}
              </span>
              {hackathon.difficulty && (
                <>
                  <span>·</span>
                  <span>{getDifficultyLabel(hackathon.difficulty, lang)}</span>
                </>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic text-white tracking-tight">
              {hackathon.title}
            </h1>
            <p className="text-base text-[#B9B5CC] leading-relaxed">{hackathon.tagline}</p>
            <Countdown targetHackathon={hackathon} compact />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(isVolunteering
              ? [
                  {
                    label: pickText(lang, { ru: 'Стоимость', en: 'Fee', uz: 'Narx' }),
                    value: pickText(lang, { ru: 'Бесплатно (0%)', en: 'Free (0%)', uz: 'Bepul (0%)' }),
                    accent: 'text-[#00E5A0]',
                  },
                  { label: t.common.deadline, value: formatShortDate(hackathon.registrationDeadline, lang), accent: 'text-white' },
                  {
                    label: pickText(lang, { ru: 'Волонтёров', en: 'Volunteers', uz: 'Volontyorlar' }),
                    value: hackathon.unlimitedParticipants ? `${hackathon.registeredCount}/∞` : `${hackathon.registeredCount}/${hackathon.maxParticipants}`,
                    accent: 'text-[#00E5A0]',
                  },
                  {
                    label: pickText(lang, { ru: 'Часов опыта', en: 'Hours', uz: 'Soatlar' }),
                    value: `${hackathon.volunteerHours ?? 0} ${pickText(lang, { ru: 'ч.', en: 'h', uz: 'soat' })}`,
                    accent: 'text-[#00E5FF]',
                  },
                ]
              : [
                  { label: t.common.prizePool, value: formatMoney(hackathon.prizePoolMinor, hackathon.currency), accent: 'text-[#00F0FF]' },
                  { label: t.common.deadline, value: formatShortDate(hackathon.registrationDeadline, lang), accent: 'text-white' },
                  {
                    label: t.common.participants,
                    value: hackathon.unlimitedParticipants ? `${hackathon.registeredCount}/∞` : `${hackathon.registeredCount}/${hackathon.maxParticipants}`,
                    accent: 'text-[#FF008C]',
                  },
                  { label: t.common.teamSize, value: `${hackathon.minTeamSize}–${hackathon.maxTeamSize}`, accent: 'text-white' },
                ]
            ).map((item) => (
              <Card key={item.label} className="p-4">
                <div className="text-[11px] text-[#B9B5CC]">{item.label}</div>
                <div className={`font-mono text-sm font-bold mt-1 tabular-nums ${item.accent}`}>
                  {item.value}
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">{t.hackathons.overviewHeading}</h2>
            <p className="text-sm text-[#B9B5CC] leading-relaxed whitespace-pre-line">{hackathon.description}</p>
          </Card>

          {isVolunteering && (
            <Card className="p-6 space-y-4 border-[#00E5A0]/30">
              <h2 className="font-display text-xl font-bold text-[#00E5A0]">
                {pickText(lang, { ru: 'Информация для волонтёров', en: 'Volunteer Details', uz: 'Volontyorlar uchun ma’lumot' })}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#B9B5CC]">
                {hackathon.minAge ? (
                  <div>
                    <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Минимальный возраст', en: 'Min age', uz: 'Minimal yosh' })}</div>
                    <div className="text-white font-semibold mt-0.5">{hackathon.minAge}+</div>
                  </div>
                ) : null}
                {hackathon.address ? (
                  <div>
                    <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Адрес проведения', en: 'Address', uz: 'Manzil' })}</div>
                    <div className="text-white mt-0.5">{hackathon.address}</div>
                  </div>
                ) : null}
                {hackathon.contactInfo ? (
                  <div>
                    <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Контакты', en: 'Contacts', uz: 'Aloqa' })}</div>
                    <div className="text-[#00E5A0] mt-0.5 font-mono text-xs">{hackathon.contactInfo}</div>
                  </div>
                ) : null}
              </div>
              {hackathon.requirements && (
                <div>
                  <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Требования', en: 'Requirements', uz: 'Talablar' })}</div>
                  <p className="text-sm text-[#B9B5CC] mt-1 whitespace-pre-line">{hackathon.requirements}</p>
                </div>
              )}
              {hackathon.responsibilities && (
                <div>
                  <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Обязанности', en: 'Responsibilities', uz: 'Vazifalar' })}</div>
                  <p className="text-sm text-[#B9B5CC] mt-1 whitespace-pre-line">{hackathon.responsibilities}</p>
                </div>
              )}
              {hackathon.participationTerms && (
                <div>
                  <div className="text-xs font-mono text-white/60 uppercase">{pickText(lang, { ru: 'Условия участия', en: 'Terms', uz: 'Shartlar' })}</div>
                  <p className="text-sm text-[#B9B5CC] mt-1 whitespace-pre-line">{hackathon.participationTerms}</p>
                </div>
              )}
            </Card>
          )}

          <Card className="p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">{t.hackathons.rulesHeading}</h2>
            <p className="text-sm text-[#B9B5CC] leading-relaxed whitespace-pre-line">{hackathon.rules}</p>
          </Card>

          {/* Tracks */}
          {hackathon.tracks && hackathon.tracks.length > 0 && (
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">
                {pickText(lang, { ru: 'Направления и задания', en: 'Tracks & Challenges', uz: 'Yo‘nalishlar va vazifalar' })}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hackathon.tracks.map((tr) => (
                  <div key={tr.id} className="rounded-xl bg-[#0D0918] border border-[#8B5CF6]/20 p-4 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <h3 className="font-semibold text-white text-sm">{tr.title}</h3>
                      {tr.prize && <span className="font-mono text-xs text-[#00F0FF]">{tr.prize}</span>}
                    </div>
                    <p className="text-xs text-[#B9B5CC]">{tr.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Schedule */}
          {hackathon.schedule && hackathon.schedule.length > 0 && (
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">
                {pickText(lang, { ru: 'Расписание', en: 'Schedule', uz: 'Jadval' })}
              </h2>
              <div className="divide-y divide-white/10">
                {hackathon.schedule.map((s, i) => (
                  <div key={i} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-[#FF008C] sm:w-36 shrink-0">{s.time}</span>
                    <div>
                      <div className="font-semibold text-white">{s.title}</div>
                      {s.description && <div className="text-xs text-[#B9B5CC]">{s.description}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Judging criteria */}
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              {pickText(lang, { ru: 'Критерии оценивания', en: 'Judging Criteria', uz: 'Baholash mezonlari' })}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[
                { label: pickText(lang, { ru: 'Инновационность', en: 'Innovation', uz: 'Innovatsiya' }), pts: 25 },
                { label: pickText(lang, { ru: 'Техническая часть', en: 'Technical', uz: 'Texnik sifat' }), pts: 25 },
                { label: pickText(lang, { ru: 'Дизайн и UX', en: 'Design & UX', uz: 'Dizayn va UX' }), pts: 25 },
                { label: pickText(lang, { ru: 'Ценность', en: 'Impact', uz: 'Amaliy qiymat' }), pts: 25 },
              ].map((c) => (
                <div key={c.label} className="rounded-xl bg-[#0D0918] border border-[#8B5CF6]/20 p-3.5">
                  <div className="font-mono text-xl font-bold text-[#00F0FF]">{c.pts}</div>
                  <div className="text-[11px] text-[#B9B5CC] mt-1">{c.label}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Jury & Teams */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-5 space-y-2">
              <h3 className="font-display font-bold text-white">
                {pickText(lang, { ru: 'Организатор', en: 'Organizer', uz: 'Tashkilotchi' })}
              </h3>
              <p className="text-sm text-[#B9B5CC]">{hackathon.organizerName}</p>
              {hackathon.contactEmail && (
                <p className="text-xs font-mono text-[#00F0FF]">{hackathon.contactEmail}</p>
              )}
            </Card>
            <Card className="p-5 space-y-2">
              <h3 className="font-display font-bold text-white">
                {pickText(lang, { ru: 'Команды события', en: 'Event teams', uz: 'Tadbir jamoalari' })}
              </h3>
              {eventTeams.length === 0 ? (
                <p className="text-xs text-[#B9B5CC]">
                  {pickText(lang, {
                    ru: 'Команды появятся после создания в личном кабинете.',
                    en: 'Teams will appear once created.',
                    uz: 'Jamoalar yaratilgach shu yerda ko‘rinadi.',
                  })}
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-[#B9B5CC]">
                  {eventTeams.slice(0, 5).map((tm) => (
                    <li key={tm.id} className="flex justify-between">
                      <span className="text-white">{tm.name}</span>
                      <span className="font-mono">{tm.memberIds.length}/{tm.maxSize}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* Right Registration Card */}
        <Card className="lg:col-span-5 p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">{t.hackathons.registerNow}</h2>
            <Trophy className="w-5 h-5 text-[#FF008C]" aria-hidden="true" />
          </div>

          <div className="rounded-xl bg-[#0D0918] border border-white/10 p-3.5">
            <CapacityMeter hackathon={hackathon} />
          </div>

          {existingReg || confirmedInvoice ? (
            <div className="rounded-xl bg-[#00E5A0]/10 border border-[#00E5A0]/40 p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#00E5A0] font-semibold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {pickText(lang, {
                    ru: 'Ваша заявка подтверждена',
                    en: 'Your registration is confirmed',
                    uz: 'Arizangiz tasdiqlangan',
                  })}
                </span>
              </div>
              <div className="text-xs text-[#B9B5CC] space-y-1 font-mono">
                <div>{confirmedInvoice || existingReg?.invoiceNumber}</div>
                <div>{existingReg?.participationType || participationType} · {existingReg?.status || 'CONFIRMED'}</div>
              </div>
              <Link
                to="/dashboard/hackathons"
                className="neon-btn-secondary w-full py-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center"
              >
                {t.dashboard.myHackathons}
              </Link>
              {existingReg && systemCapabilities?.adminSdkConfigured && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={cancelBusy}
                  onClick={() => void handleCancelRegistration()}
                  className="w-full text-[#FF416C] border-[#FF416C]/40 hover:bg-[#FF416C]/10"
                >
                  {pickText(lang, {
                    ru: 'Отменить регистрацию',
                    en: 'Cancel registration',
                    uz: 'Ro‘yxatdan o‘tishni bekor qilish',
                  })}
                </Button>
              )}
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {!firebaseUser && (
                <div className="rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 p-3.5 text-xs text-[#B9B5CC] flex items-center justify-between gap-3">
                  <span>
                    {pickText(lang, {
                      ru: 'Войдите, чтобы подать заявку.',
                      en: 'Sign in to register.',
                      uz: 'Ro‘yxatdan o‘tish uchun kiring.',
                    })}
                  </span>
                  <Link to="/login" className="text-[#00F0FF] font-semibold hover:underline whitespace-nowrap">
                    {t.nav.signIn}
                  </Link>
                </div>
              )}

              {!isVolunteering && (
                <>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#0D0918] border border-[#8B5CF6]/20 rounded-lg">
                    <button
                      type="button"
                      disabled={!allowIndividual}
                      onClick={() => setParticipationType('INDIVIDUAL')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        participationType === 'INDIVIDUAL' ? 'bg-[#FF008C] text-white' : 'text-[#B9B5CC]'
                      }`}
                    >
                      {t.hackathons.individual}
                    </button>
                    <button
                      type="button"
                      disabled={!allowTeam}
                      onClick={() => setParticipationType('TEAM')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        participationType === 'TEAM' ? 'bg-[#FF008C] text-white' : 'text-[#B9B5CC]'
                      }`}
                    >
                      {t.hackathons.team}
                    </button>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={t.auth.fullName}
                  required
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                />
                <Input
                  label={t.auth.email}
                  type="email"
                  required
                  value={participantEmail}
                  onChange={(e) => setParticipantEmail(e.target.value)}
                />
              </div>

              <Input
                label={pickText(lang, {
                  ru: 'Имя для сертификата (латиницей, необязательно)',
                  en: 'Certificate legal name (Latin, optional)',
                  uz: 'Sertifikat uchun ism (lotincha, ixtiyoriy)',
                })}
                value={legalNameLatin}
                onChange={(e) => setLegalNameLatin(e.target.value)}
                placeholder="Alisher Karimov"
              />

              {!isVolunteering && participationType === 'TEAM' && (
                <Input
                  label={pickText(lang, { ru: 'Название команды', en: 'Team Name', uz: 'Jamoa nomi' })}
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                />
              )}

              {!isVolunteering && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      label={pickText(lang, { ru: 'Тариф', en: 'Tier', uz: 'Tarif' })}
                      value={tier}
                      onChange={(e) => setTier(e.target.value as RegistrationTier)}
                    >
                      <option value="STANDARD">{t.hackathons.tierStandard}</option>
                      <option value="EARLY_BIRD">{t.hackathons.tierEarlyBird}</option>
                      <option value="VIP">{t.hackathons.tierVip}</option>
                    </Select>
                    <Select
                      label={t.hackathons.currencyLabel}
                      value={currency}
                      onChange={(e) => {
                        const next = e.target.value as CurrencyCode;
                        setCurrency(next);
                        if (next === 'UZS' && (provider === 'STRIPE' || provider === 'PAYPAL')) setProvider('PAYME');
                        else if (next !== 'UZS' && (provider === 'CLICK' || provider === 'PAYME' || provider === 'UZUM')) {
                          setProvider('STRIPE');
                        }
                      }}
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="UZS">UZS</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <Input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={t.hackathons.couponPlaceholder}
                        className="uppercase"
                      />
                      <Button variant="outline" size="md" onClick={handleApplyCoupon}>
                        {t.common.apply}
                      </Button>
                    </div>
                    {couponFeedback && <p className="text-xs text-[#00F0FF]">{couponFeedback}</p>}
                  </div>

                  {breakdown && !breakdown.isFree && (
                    <div className="space-y-2.5">
                      {!paymentsEnabled && (
                        <div className="rounded-lg bg-[#794BFF]/15 border border-[#794BFF]/45 px-3.5 py-3 text-xs text-white flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#00E5FF]" />
                          <div>
                            <div className="font-semibold text-[#00E5FF]">
                              {pickText(lang, {
                                ru: 'Онлайн-оплата скоро появится',
                                en: 'Online payments coming soon',
                                uz: 'Onlayn to‘lov tez orada ishga tushadi',
                              })}
                            </div>
                            <p className="text-[#B9B5CC] mt-0.5">
                              {pickText(lang, {
                                ru: 'Платёжный шлюз работает в тестовом режиме. Реальные списания отключены.',
                                en: 'Payments are currently in TEST mode. Real charges are disabled.',
                                uz: 'To‘lov tizimi TEST rejimida. Haqiqiy yechib olish o‘chirilgan.',
                              })}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="text-xs text-[#B9B5CC]">{t.hackathons.paymentMethod}</div>
                      <div className="grid grid-cols-1 gap-2">
                        {providers
                          .filter((p) => p.currencies.includes(currency))
                          .map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setProvider(p.id)}
                              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                provider === p.id
                                  ? 'border-[#00F0FF] bg-[#00F0FF]/10 text-white'
                                  : 'border-[#8B5CF6]/20 bg-[#0D0918] text-[#B9B5CC]'
                              }`}
                            >
                              <div>
                                <div className="text-sm font-semibold text-white">{p.name}</div>
                                <div className="text-[11px] text-[#B9B5CC]">{p.description}</div>
                              </div>
                              <Badge tone={p.configured && paymentsEnabled ? 'success' : 'warning'}>
                                {p.configured && paymentsEnabled
                                  ? t.common.liveMode
                                  : pickText(lang, {
                                      ru: 'Скоро',
                                      en: 'Soon',
                                      uz: 'Tez kunda',
                                    })}
                              </Badge>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {breakdown && (
                <div className="rounded-xl bg-[#0D0918] border border-[#8B5CF6]/20 p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#B9B5CC]">
                    <span>{t.hackathons.basePrice}</span>
                    <span className="font-mono text-white">
                      {isVolunteering ? t.common.free : formatMoney(breakdown.baseAmountMinor, breakdown.currency)}
                    </span>
                  </div>
                  {!isVolunteering && breakdown.discountMinor > 0 && (
                    <div className="flex justify-between text-[#00E5A0]">
                      <span>{t.hackathons.discount}</span>
                      <span className="font-mono">-{formatMoney(breakdown.discountMinor, breakdown.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#B9B5CC]/80">
                    <span>
                      {t.hackathons.platformFee} ({isVolunteering || breakdown.isFree ? 0 : breakdown.commissionPctApplied ?? settings.commissionPct}%)
                    </span>
                    <span className="font-mono">{formatMoney(isVolunteering ? 0 : breakdown.commissionMinor, breakdown.currency)}</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold text-white">
                    <span>{t.hackathons.totalDue}</span>
                    <span className={`font-mono ${isVolunteering ? 'text-[#00E5A0]' : 'text-[#00F0FF]'}`}>
                      {isVolunteering || breakdown.isFree ? t.common.free : formatMoney(breakdown.totalAmountMinor, breakdown.currency)}
                    </span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div role="alert" className="text-xs text-[#FF416C] bg-[#FF416C]/10 border border-[#FF416C]/35 rounded-lg px-3.5 py-2.5">
                  {errorMsg}
                </div>
              )}

              {capacityFull && !deadlinePassed ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#FF416C]/45 bg-[#FF416C]/10 px-4 py-3 text-center text-sm font-semibold text-[#FF416C]">
                    {pickText(lang, {
                      ru: 'Все места заняты',
                      en: 'All seats are taken',
                      uz: 'Barcha joylar band',
                    })}
                  </div>
                  {existingWaitlist ? (
                    <div className="rounded-xl border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-4 py-3 text-center text-xs font-mono text-[#00F0FF]">
                      {existingWaitlist.status === 'NOTIFIED'
                        ? pickText(lang, {
                            ru: 'Для вас освободилось место! Подтвердите заявку.',
                            en: 'A seat opened for you!',
                            uz: 'Siz uchun joy bo‘shadi!',
                          })
                        : pickText(lang, {
                            ru: `Вы в листе ожидания • Позиция #${existingWaitlist.position}`,
                            en: `You are in the waitlist • Position #${existingWaitlist.position}`,
                            uz: `Siz navbatdasiz • O‘rin #${existingWaitlist.position}`,
                          })}
                    </div>
                  ) : hackathon.waitlistEnabled ? (
                    <Button
                      type="button"
                      loading={waitlistBusy}
                      onClick={() => void handleJoinWaitlist()}
                      className="w-full"
                    >
                      {pickText(lang, {
                        ru: 'Встать в очередь',
                        en: 'Join waitlist',
                        uz: 'Navbatga turish',
                      })}
                    </Button>
                  ) : null}
                </div>
              ) : (
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={
                    deadlinePassed ||
                    capacityFull ||
                    (!isVolunteering && breakdown ? !breakdown.isFree && (!paymentsEnabled || !activeProvider?.configured) : false)
                  }
                  className="w-full"
                >
                  {regWindow.reason === 'NOT_OPEN_YET'
                    ? pickText(lang, {
                        ru: 'Регистрация ещё не открыта',
                        en: 'Registration not open yet',
                        uz: 'Ro‘yxatdan o‘tish hali ochilmagan',
                      })
                    : deadlinePassed
                      ? t.hackathons.registrationClosed
                      : !isVolunteering && breakdown && !breakdown.isFree && !paymentsEnabled
                        ? pickText(lang, {
                            ru: 'Онлайн-оплата скоро появится',
                            en: 'Online payments coming soon',
                            uz: 'Onlayn to‘lov tez orada',
                          })
                        : !isVolunteering && breakdown && !breakdown.isFree && !activeProvider?.configured
                          ? pickText(lang, {
                              ru: 'Оплата временно недоступна',
                              en: 'Payment temporarily unavailable',
                              uz: 'To‘lov vaqtincha mavjud emas',
                            })
                          : isVolunteering
                            ? pickText(lang, {
                                ru: 'Стать волонтёром (бесплатно)',
                                en: 'Apply as Volunteer (Free)',
                                uz: 'Volontyor bo‘lish (bepul)',
                              })
                            : t.hackathons.completeRegistration}
                </Button>
              )}
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
