import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Clock, HeartHandshake, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import { Link } from './RouterLink.tsx';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { CapacityMeter } from './CapacityMeter.tsx';
import { Badge, EmptyState, SkeletonLoader } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { VOLUNTEER_CATEGORIES, getVolunteerCategoryLabel } from '../lib/volunteering.ts';
import {
  formatDateRange,
  getFormatLabel,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  pickText,
} from '../lib/i18nHelpers.ts';

export function VolunteeringPage() {
  const { lang } = useI18n();
  const { hackathons, loadingPublic } = useData();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Online' | 'Hybrid' | 'In-person'>('ALL');

  const volunteeringEvents = useMemo(
    () => hackathons.filter((h) => h.eventType === 'VOLUNTEERING'),
    [hackathons],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return volunteeringEvents.filter((h) => {
      if (categoryFilter !== 'ALL') {
        const matchCat =
          h.volunteerCategory === categoryFilter ||
          h.category.toLowerCase() === getVolunteerCategoryLabel(categoryFilter, 'ru').toLowerCase() ||
          h.category.toLowerCase() === getVolunteerCategoryLabel(categoryFilter, 'en').toLowerCase();
        if (!matchCat) return false;
      }
      if (formatFilter !== 'ALL' && h.format !== formatFilter) return false;
      if (q) {
        const blob = `${h.title} ${h.tagline} ${h.description} ${h.location} ${h.city || ''} ${h.country || ''}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [volunteeringEvents, categoryFilter, formatFilter, search]);

  const totalHoursAvailable = useMemo(
    () => volunteeringEvents.reduce((sum, h) => sum + (h.volunteerHours || 0), 0),
    [volunteeringEvents],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-[#00E5A0]/30 bg-[#101020] p-6 sm:p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 60% 70% at 88% 35%, rgba(0, 229, 160, 0.16), transparent 65%), radial-gradient(ellipse 40% 60% at 15% 80%, rgba(0, 229, 255, 0.1), transparent 70%)',
          }}
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#00E5A0]">
              <HeartHandshake className="w-4 h-4" />
              <span>
                {pickText(lang, {
                  ru: 'Бесплатное участие · Комиссия платформы 0%',
                  en: 'Free to join · 0% platform fee',
                  uz: 'Bepul ishtirok · Platforma komissiyasi 0%',
                })}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold italic text-white leading-tight text-balance">
              {pickText(lang, {
                ru: 'Волонтёрские мероприятия',
                en: 'Volunteering Events',
                uz: 'Volontyorlik tadbirlari',
              })}
            </h1>
            <p className="text-sm sm:text-base text-[#B9B5CC] max-w-2xl leading-relaxed">
              {pickText(lang, {
                ru: 'Присоединяйтесь к социальным, экологическим, образовательным и IT-инициативам. Команда и отправка проекта не требуются — получайте подтверждённые часы и международные сертификаты в портфолио.',
                en: 'Join ecology, education, charity, culture, and tech initiatives. No team or project submission required — earn verified volunteer hours and portfolio certificates.',
                uz: 'Ekologiya, ta’lim, xayriya, madaniyat va IT tashabbuslarida qatnashing. Jamoa yoki loyiha talab qilinmaydi — tasdiqlangan soatlar va sertifikat oling.',
              })}
            </p>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#070710]/70 border border-[#00E5A0]/25 p-4">
              <div className="text-xs text-[#B9B5CC]">
                {pickText(lang, { ru: 'Инициативы', en: 'Events', uz: 'Tadbirlar' })}
              </div>
              <div className="font-mono text-2xl font-bold text-[#00E5A0] tabular-nums mt-1">
                {volunteeringEvents.length}
              </div>
            </div>
            <div className="rounded-xl bg-[#070710]/70 border border-[#00E5FF]/25 p-4">
              <div className="text-xs text-[#B9B5CC]">
                {pickText(lang, { ru: 'Часов опыта', en: 'Total Hours', uz: 'Jami soatlar' })}
              </div>
              <div className="font-mono text-2xl font-bold text-[#00E5FF] tabular-nums mt-1">
                {totalHoursAvailable}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#B9B5CC] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pickText(lang, {
                ru: 'Поиск по названию, городу или направлению...',
                en: 'Search by title, city, or cause...',
                uz: 'Nomi, shahar yoki yo‘nalish bo‘yicha qidirish...',
              })}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#101020] border border-[#00E5A0]/25 rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00E5A0]/40"
            />
          </div>
          <div className="flex items-center gap-1 bg-[#101020] border border-white/10 rounded-lg p-1 overflow-x-auto">
            {(['ALL', 'Online', 'Hybrid', 'In-person'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  formatFilter === fmt
                    ? 'bg-[#00E5A0] text-[#070710]'
                    : 'text-[#B9B5CC] hover:text-white'
                }`}
              >
                {fmt === 'ALL'
                  ? pickText(lang, { ru: 'Все форматы', en: 'All formats', uz: 'Barchasi' })
                  : getFormatLabel(fmt, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* 10 Volunteering Category filter buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === 'ALL'
                ? 'border-[#00E5A0] bg-[#00E5A0]/15 text-[#00E5A0]'
                : 'border-white/10 bg-[#101020] text-[#B9B5CC] hover:text-white'
            }`}
          >
            {pickText(lang, { ru: 'Все категории', en: 'All categories', uz: 'Barcha kategoriyalar' })}
          </button>
          {VOLUNTEER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer transition-colors ${
                categoryFilter === cat.id
                  ? 'border-[#00E5A0] bg-[#00E5A0]/15 text-[#00E5A0]'
                  : 'border-white/10 bg-[#101020] text-[#B9B5CC] hover:text-white'
              }`}
            >
              {cat[lang]}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loadingPublic ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <SkeletonLoader key={i} rows={3} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake className="w-10 h-10 text-[#00E5A0]" />}
          title={pickText(lang, {
            ru: 'Волонтёрских мероприятий пока нет',
            en: 'No volunteering events found',
            uz: 'Volontyorlik tadbirlari hali yo‘q',
          })}
          description={pickText(lang, {
            ru: 'Организаторы могут создать волонтёрское мероприятие в кабинете организатора с нулевой комиссией платформы.',
            en: 'Organizers can publish volunteering events inside the organizer workspace with 0% platform commission.',
            uz: 'Tashkilotchilar kabinetda 0% komissiya bilan volontyorlik tadbirlarini e’lon qilishlari mumkin.',
          })}
          action={
            <Link
              to="/organizer/hackathons"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#00E5A0] text-[#070710] hover:opacity-90 transition-opacity"
            >
              {pickText(lang, {
                ru: 'Создать мероприятие',
                en: 'Create event',
                uz: 'Tadbir yaratish',
              })}
              <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((h) => (
            <Link
              key={h.id}
              to={`/hackathons/${h.slug}`}
              className="group rounded-2xl overflow-hidden bg-[#101020] border border-[#00E5A0]/20 hover:border-[#00E5A0]/60 transition-colors flex flex-col"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#070710] relative">
                <ImageWithFallback
                  src={h.coverImage}
                  alt={h.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <Badge tone={getHackathonStatusTone(h.status)}>
                    {getHackathonStatusLabel(h.status, lang)}
                  </Badge>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#00E5A0]">
                    <span>{getVolunteerCategoryLabel(h.volunteerCategory || h.category, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getFormatLabel(h.format, lang)}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white group-hover:text-[#00E5A0] transition-colors leading-snug">
                    {h.title}
                  </h2>
                  <p className="text-xs text-[#B9B5CC] line-clamp-2">{h.tagline || h.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B9B5CC]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#00E5A0]" />
                      {formatDateRange(h.startDate, h.endDate, lang)}
                    </span>
                    {h.volunteerHours ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-white">
                        <Clock className="w-3.5 h-3.5 text-[#00E5FF]" />
                        {h.volunteerHours} {pickText(lang, { ru: 'ч.', en: 'hrs', uz: 'soat' })}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5 truncate max-w-[180px]">
                      <MapPin className="w-3.5 h-3.5 text-[#794BFF] shrink-0" />
                      {h.city || h.location}
                    </span>
                  </div>

                  <CapacityMeter hackathon={h} compact />

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#00E5A0] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Бесплатно · 0%', en: 'Free · 0%', uz: 'Bepul · 0%' })}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white group-hover:text-[#00E5A0] transition-colors">
                      <Users className="w-3.5 h-3.5" />
                      {pickText(lang, { ru: 'Подробнее', en: 'Details', uz: 'Batafsil' })}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
