import { useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Code2,
  HeartHandshake,
  Rocket,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Countdown } from './Countdown.tsx';
import { Link } from './RouterLink.tsx';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { Badge, EmptyState, SkeletonLoader } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { formatMoney, type CurrencyCode } from '../lib/pricing.ts';
import {
  formatDateRange,
  getHackathonStatusLabel,
  getHackathonStatusTone,
  pickText,
} from '../lib/i18nHelpers.ts';

function SectionHeading({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
      <div className="flex items-center gap-3">
        <span className="neon-logo-bars" aria-hidden="true">
          <i />
          <i />
        </span>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white tracking-tight">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function HomePage() {
  const { lang } = useI18n();
  const { hackathons, categories, teams, submissions, settings, loadingPublic } = useData();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleHeroMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setParallax({ x, y });
  };

  // Upcoming / featured hackathons from real Firestore state
  const upcomingHackathons = [...hackathons]
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return Date.parse(a.startDate || '') - Date.parse(b.startDate || '');
    })
    .slice(0, 3);

  // Real platform statistics (zero random numbers)
  const totalParticipants = hackathons.reduce((sum, h) => sum + (h.registeredCount || 0), 0);
  const prizeByCurrency = new Map<CurrencyCode, number>();
  for (const h of hackathons) {
    if (h.prizePoolMinor > 0) {
      prizeByCurrency.set(h.currency, (prizeByCurrency.get(h.currency) || 0) + h.prizePoolMinor);
    }
  }
  const prizeEntries = Array.from(prizeByCurrency.entries());

  // Real top submissions
  const topProjects = [...submissions]
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, 4);

  // Real unique organizers from Firestore hackathons
  const organizerMap = new Map<string, { id: string; name: string; count: number }>();
  for (const h of hackathons) {
    const prev = organizerMap.get(h.organizerId);
    if (prev) {
      prev.count += 1;
    } else {
      organizerMap.set(h.organizerId, { id: h.organizerId, name: h.organizerName, count: 1 });
    }
  }
  const organizers = Array.from(organizerMap.values()).slice(0, 6);

  const heroTitleText = pickText(lang, {
    ru: 'СОЗДАВАЙ. СОРЕВНУЙСЯ. МЕНЯЙ МИР.',
    en: 'BUILD. COMPETE. CHANGE THE WORLD.',
    uz: 'YARATING. BELLASHING. DUNYONI O‘ZGARTIRING.',
  });

  const howSteps = [
    {
      num: '01',
      title: pickText(lang, {
        ru: 'Выбери событие',
        en: 'Choose an event',
        uz: 'Tadbirni tanlang',
      }),
      desc: pickText(lang, {
        ru: 'Найди хакатон по направлению, формату и призовому фонду в каталоге.',
        en: 'Browse hackathons by track, format, and prize pool in the catalog.',
        uz: 'Katalogdan yo‘nalish, format va mukofot jamg‘armasi bo‘yicha xakaton toping.',
      }),
    },
    {
      num: '02',
      title: pickText(lang, {
        ru: 'Собери команду',
        en: 'Build a team',
        uz: 'Jamoa tuzing',
      }),
      desc: pickText(lang, {
        ru: 'Создай команду с инвайт-кодом или присоединяйся к разработчикам из своего трека.',
        en: 'Create a team with an invite code or join builders in your track.',
        uz: 'Taklif kodi bilan jamoa yarating yoki o‘z yo‘nalishingizdagi jamoaga qo‘shiling.',
      }),
    },
    {
      num: '03',
      title: pickText(lang, {
        ru: 'Отправь проект',
        en: 'Submit your project',
        uz: 'Loyihani yuboring',
      }),
      desc: pickText(lang, {
        ru: 'Добавь GitHub-репозиторий, демо-ссылку, видео и описание до дедлайна.',
        en: 'Attach your GitHub repo, live demo, video pitch, and summary before the deadline.',
        uz: 'Muddatdan oldin GitHub, demo havola, video va tavsifni yuklang.',
      }),
    },
    {
      num: '04',
      title: pickText(lang, {
        ru: 'Получи оценку жюри',
        en: 'Get judged & win',
        uz: 'Hakamlar bahosini oling',
      }),
      desc: pickText(lang, {
        ru: 'Жюри оценивает по 4 критериям (100 баллов), результаты попадают в общий рейтинг.',
        en: 'Judges score across 4 rubrics (100 pts) with transparent rankings.',
        uz: 'Hakamlar 4 mezon bo‘yicha (100 ball) baholaydi va natijalar reytingda ko‘rinadi.',
      }),
    },
  ];

  const faqs = [
    {
      q: pickText(lang, {
        ru: 'Как принять участие в хакатоне?',
        en: 'How do I join a hackathon?',
        uz: 'Xakatonda qanday ishtirok etish mumkin?',
      }),
      a: pickText(lang, {
        ru: 'Зарегистрируйтесь на платформе, откройте каталог хакатонов, выберите подходящее событие и подтвердите участие индивидуально или в составе команды.',
        en: 'Create an account, open the hackathons catalog, choose an event, and register individually or with a team.',
        uz: 'Ro‘yxatdan o‘ting, xakatonlar katalogini oching, tadbirni tanlang va yakka tartibda yoki jamoa bilan qatnashing.',
      }),
    },
    {
      q: pickText(lang, {
        ru: 'Можно ли участвовать без команды?',
        en: 'Can I participate solo?',
        uz: 'Jamoasiz ishtirok etish mumkinmi?',
      }),
      a: pickText(lang, {
        ru: 'Да. На многих хакатонах разрешено индивидуальное участие, а также вы можете найти команду в разделе «Команды» или по инвайт-коду.',
        en: 'Yes. Many events support solo participants, and you can also find teammates in the Teams section or join via invite code.',
        uz: 'Ha. Ko‘plab xakatonlarda yakka qatnashish mumkin yoki «Jamoalar» bo‘limida hamda taklif kodi orqali jamoa topishingiz mumkin.',
      }),
    },
    {
      q: pickText(lang, {
        ru: 'Как работают платные регистрации?',
        en: 'How do paid registrations work?',
        uz: 'Pullik ro‘yxatdan o‘tish qanday ishlaydi?',
      }),
      a: pickText(lang, {
        ru: 'Бесплатные хакатоны доступны сразу. Платная оплата через Stripe, PayPal, Click, Payme или Uzum активируется только после подключения ключей провайдера на сервере.',
        en: 'Free events confirm immediately. Paid checkout via Stripe, PayPal, Click, Payme, or Uzum activates only after server merchant credentials are configured.',
        uz: 'Bepul xakatonlar darhol tasdiqlanadi. Stripe, PayPal, Click, Payme yoki Uzum orqali to‘lov faqat server kalitlari ulanganidan keyin ishlaydi.',
      }),
    },
    {
      q: pickText(lang, {
        ru: 'Как оцениваются проекты?',
        en: 'How are submitted projects judged?',
        uz: 'Loyihalar qanday baholanadi?',
      }),
      a: pickText(lang, {
        ru: 'Каждый проект оценивается жюри по 100-балльной шкале: инновационность (25), техническая реализация (25), дизайн и UX (25) и практическая ценность (25).',
        en: 'Each project is scored on a 100-point rubric: Innovation (25), Technical Depth (25), Design & UX (25), and Practical Impact (25).',
        uz: 'Har bir loyiha 100 ballik mezon bo‘yicha baholanadi: innovatsiya (25), texnik sifat (25), dizayn va UX (25) hamda amaliy qiymat (25).',
      }),
    },
  ];

  const cardBorders = ['neon-card-pink', 'neon-card', 'neon-card'];

  return (
    <div className="relative overflow-hidden">
      {/* Announcement strip from Firestore settings */}
      {settings.announcement && (
        <div className="bg-gradient-to-r from-[#FF008C]/20 via-[#8B5CF6]/20 to-[#00F0FF]/20 border-b border-[#8B5CF6]/30 py-2 px-4 text-center text-xs font-mono tracking-wide text-white">
          {settings.announcement}
        </div>
      )}

      {/* HERO SECTION — Variant 1 Cyberpunk Neon */}
      <section
        onMouseMove={handleHeroMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        className="relative overflow-hidden border-b border-[#8B5CF6]/20"
        style={{
          background:
            'radial-gradient(ellipse 52% 65% at 78% 48%, rgba(255, 0, 140, 0.22), transparent 62%), radial-gradient(ellipse 46% 58% at 22% 35%, rgba(139, 92, 246, 0.16), transparent 65%), #07050F',
        }}
      >
        {/* Subtle geometric grid */}
        <div aria-hidden="true" className="absolute inset-0 neon-grid-bg opacity-45 pointer-events-none" />

        {/* Ambient restrained geometric particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="neon-particle hidden sm:block absolute top-[18%] right-[14%] w-3 h-3 border border-[#00F0FF]/70 rotate-45"
            style={{ animationDelay: '0s' }}
          />
          <span
            className="neon-particle hidden sm:block absolute top-[62%] right-[8%] w-4 h-4 bg-[#FF008C]/35"
            style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)', animationDelay: '1.6s' }}
          />
          <span
            className="neon-particle hidden sm:block absolute bottom-[22%] right-[34%] w-2.5 h-2.5 bg-[#00F0FF]/55"
            style={{ clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)', animationDelay: '3s' }}
          />
          <span
            className="neon-particle hidden md:block absolute top-[30%] right-[41%] w-2 h-2 rounded-full bg-[#FF008C]/70"
            style={{ animationDelay: '2.2s' }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 relative z-10 space-y-6 reveal-in">
              <div className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-mono uppercase tracking-[0.16em] text-[#00E5FF]">
                <span className="text-[#FF008A] font-bold">///</span>
                {pickText(lang, {
                  ru: 'Платформа хакатонов и волонтёрства',
                  en: 'Hackathons & Volunteering Platform',
                  uz: 'Xakaton va volontyorlik platformasi',
                })}
              </div>

              <h1
                data-text={heroTitleText}
                className="neon-hero-title text-[2.2rem] sm:text-5xl md:text-[3.4rem] lg:text-[3.8rem] max-w-2xl text-balance"
              >
                {heroTitleText}
              </h1>

              <p className="text-base sm:text-lg text-[#B9B5CC] max-w-xl leading-relaxed">
                {pickText(lang, {
                  ru: 'Участвуй в хакатонах, становись волонтёром, находи единомышленников и собирай достижения для своего будущего.',
                  en: 'Join hackathons, volunteer for real causes, meet teammates, and build verified achievements for your future.',
                  uz: 'Xakatonlarda qatnashing, volontyor bo‘ling, hamfikrlar toping va kelajagingiz uchun yutuqlarni jamlang.',
                })}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/hackathons"
                  className="neon-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-bold rounded-lg whitespace-nowrap"
                >
                  {pickText(lang, {
                    ru: 'Смотреть хакатоны',
                    en: 'Explore hackathons',
                    uz: 'Xakatonlarni ko‘rish',
                  })}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/volunteering"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-bold rounded-lg whitespace-nowrap bg-[#00E5A0]/15 border border-[#00E5A0]/60 text-[#00E5A0] hover:bg-[#00E5A0]/25 transition-colors"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  {pickText(lang, {
                    ru: 'Волонтёрство',
                    en: 'Volunteering',
                    uz: 'Volontyorlik',
                  })}
                </Link>
              </div>

              <div className="pt-2">
                <Countdown />
              </div>
            </div>

            {/* Right Seamless Android Illustration */}
            <div className="lg:col-span-5 relative flex items-center justify-center lg:justify-end">
              <img
                src="/arena.webp"
                alt="HackArena Neon Android"
                className="hero-android-img w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[540px] select-none pointer-events-none transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Two Primary Directions: Hackathons & Volunteering */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to="/hackathons"
            className="group rounded-2xl p-7 bg-[#101020] border border-[#FF008A]/35 hover:border-[#FF008A]/80 transition-colors flex flex-col justify-between gap-5"
          >
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#FF008A]">
                <Code2 className="w-4 h-4" />
                <span>{pickText(lang, { ru: 'Технологии и команды', en: 'Tech & Teams', uz: 'Texnologiya va jamoalar' })}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white group-hover:text-[#00E5FF] transition-colors">
                {pickText(lang, { ru: 'Хакатоны', en: 'Hackathons', uz: 'Xakatonlar' })}
              </h2>
              <p className="text-sm text-[#B9B5CC] leading-relaxed">
                {pickText(lang, {
                  ru: 'Собирай команду, решай реальные задачи, отправляй проекты и получай оценки жюри и призы.',
                  en: 'Build a squad, ship real solutions, get scored by judges, and win prizes.',
                  uz: 'Jamoa tuzing, amaliy loyihalar yarating, hakamlar bahosi va sovrinlarga ega bo‘ling.',
                })}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
              <span className="font-mono text-[#00E5FF] tabular-nums">
                {hackathons.filter((h) => h.eventType !== 'VOLUNTEERING').length}{' '}
                {pickText(lang, { ru: 'мероприятий', en: 'events', uz: 'tadbir' })}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                {pickText(lang, { ru: 'Открыть каталог', en: 'Browse', uz: 'Ochish' })}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
          </Link>

          <Link
            to="/volunteering"
            className="group rounded-2xl p-7 bg-[#101020] border border-[#00E5A0]/35 hover:border-[#00E5A0]/80 transition-colors flex flex-col justify-between gap-5"
          >
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#00E5A0]">
                <HeartHandshake className="w-4 h-4" />
                <span>{pickText(lang, { ru: 'Бесплатно · Комиссия 0%', en: 'Free · 0% fee', uz: 'Bepul · 0% komissiya' })}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white group-hover:text-[#00E5A0] transition-colors">
                {pickText(lang, { ru: 'Волонтёрство', en: 'Volunteering', uz: 'Volontyorlik' })}
              </h2>
              <p className="text-sm text-[#B9B5CC] leading-relaxed">
                {pickText(lang, {
                  ru: 'Участвуй в экологических, образовательных, культурных и социальных проектах — без команды и проекта, с подтверждёнными часами и сертификатами.',
                  en: 'Join ecology, education, culture, and social aid initiatives with verified hours and certificates.',
                  uz: 'Ekologiya, ta’lim, madaniyat va ijtimoiy loyihalarda qatnashib, tasdiqlangan soatlar va sertifikat oling.',
                })}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
              <span className="font-mono text-[#00E5A0] tabular-nums">
                {hackathons.filter((h) => h.eventType === 'VOLUNTEERING').length}{' '}
                {pickText(lang, { ru: 'мероприятий', en: 'events', uz: 'tadbir' })}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                {pickText(lang, { ru: 'Стать волонтёром', en: 'Explore', uz: "Ko‘rish" })}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 1. Upcoming Hackathons (exact Variant 1 bottom strip aesthetic) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Ближайшие хакатоны',
            en: 'Upcoming Hackathons',
            uz: 'Yaqinlashayotgan xakatonlar',
          })}
          action={
            <Link
              to="/hackathons"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00F0FF] hover:text-white transition-colors whitespace-nowrap"
            >
              {pickText(lang, { ru: 'Все хакатоны', en: 'View all', uz: 'Barchasi' })}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          }
        />

        {loadingPublic ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <SkeletonLoader key={i} rows={2} />
            ))}
          </div>
        ) : upcomingHackathons.length === 0 ? (
          <EmptyState
            icon={<Code2 className="w-10 h-10" />}
            title={pickText(lang, {
              ru: 'Пока нет опубликованных хакатонов',
              en: 'No published hackathons yet',
              uz: 'Hozircha e’lon qilingan xakatonlar yo‘q',
            })}
            description={pickText(lang, {
              ru: 'Как только организаторы опубликуют события в Firestore, они автоматически появятся здесь.',
              en: 'Published events from Firestore will appear here automatically.',
              uz: 'Tashkilotchilar tadbirlarni e’lon qilgach, ular shu yerda ko‘rinadi.',
            })}
            action={
              <Link to="/hackathons" className="neon-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg">
                {pickText(lang, { ru: 'Открыть каталог', en: 'Open catalog', uz: 'Katalogni ochish' })}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingHackathons.map((h, idx) => (
              <Link
                key={h.id}
                to={`/hackathons/${h.slug}`}
                className={`group rounded-2xl overflow-hidden neon-card ${cardBorders[idx % cardBorders.length]} flex flex-col`}
              >
                <div className="aspect-video w-full overflow-hidden bg-[#0D0918] relative">
                  <ImageWithFallback
                    src={h.coverImage}
                    alt={h.title}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge tone={getHackathonStatusTone(h.status)}>
                      {getHackathonStatusLabel(h.status, lang)}
                    </Badge>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-[#00F0FF] uppercase tracking-wider">
                      {h.category}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white group-hover:text-[#00F0FF] transition-colors leading-snug">
                      {h.title}
                    </h3>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#B9B5CC]">
                    <span className="inline-flex items-center gap-1.5 font-mono truncate">
                      <Calendar className="w-3.5 h-3.5 text-[#FF008C] shrink-0" aria-hidden="true" />
                      {formatDateRange(h.startDate, h.endDate, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-white whitespace-nowrap">
                      <Trophy className="w-3.5 h-3.5 text-[#00F0FF] shrink-0" aria-hidden="true" />
                      {h.prizePoolMinor > 0
                        ? formatMoney(h.prizePoolMinor, h.currency)
                        : pickText(lang, { ru: 'Бесплатно', en: 'Community', uz: 'Bepul' })}
                      <ArrowRight className="w-3.5 h-3.5 text-[#B9B5CC] group-hover:translate-x-0.5 transition-transform ml-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 2. Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Популярные категории',
            en: 'Popular Categories',
            uz: 'Ommabop kategoriyalar',
          })}
          action={
            <Link
              to="/categories"
              className="text-sm font-semibold text-[#00F0FF] hover:text-white transition-colors"
            >
              {pickText(lang, { ru: 'Все категории →', en: 'All categories →', uz: 'Barcha kategoriyalar →' })}
            </Link>
          }
        />

        {categories.length === 0 ? (
          <EmptyState
            title={pickText(lang, {
              ru: 'Категории пока не добавлены',
              en: 'No categories yet',
              uz: 'Kategoriyalar hali qo‘shilmagan',
            })}
            description={pickText(lang, {
              ru: 'Администратор может создать направления в панели управления.',
              en: 'Administrators can create tracks in the admin console.',
              uz: 'Administrator boshqaruv panelida yo‘nalishlar yaratishi mumkin.',
            })}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.slice(0, 6).map((cat, idx) => (
              <Link
                key={cat.id}
                to="/hackathons"
                className={`group rounded-xl p-5 neon-card ${idx % 2 === 0 ? 'neon-card-pink' : ''} space-y-2`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={idx % 2 === 0 ? 'text-[#FF008C]' : 'text-[#00F0FF]'}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[#B9B5CC]">
                    {hackathons.filter((h) => h.category === cat.name).length}{' '}
                    {pickText(lang, { ru: 'событий', en: 'events', uz: 'tadbir' })}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-white group-hover:text-[#00F0FF] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#B9B5CC] line-clamp-2">{cat.description}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Real Platform Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Статистика платформы',
            en: 'Platform Statistics',
            uz: 'Platforma statistikasi',
          })}
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: pickText(lang, { ru: 'Хакатоны', en: 'Hackathons', uz: 'Xakatonlar' }),
              value: String(hackathons.length),
              accent: 'text-[#00F0FF]',
            },
            {
              label: pickText(lang, { ru: 'Участники', en: 'Participants', uz: 'Ishtirokchilar' }),
              value: String(totalParticipants),
              accent: 'text-[#FF008C]',
            },
            {
              label: pickText(lang, { ru: 'Команды', en: 'Teams', uz: 'Jamoalar' }),
              value: String(teams.length),
              accent: 'text-[#C4B5FD]',
            },
            {
              label: pickText(lang, { ru: 'Проекты', en: 'Submissions', uz: 'Loyihalar' }),
              value: String(submissions.length),
              accent: 'text-[#00E5A0]',
            },
          ].map((stat) => (
            <div key={stat.label} className="neon-card rounded-xl p-5 space-y-1.5">
              <div className="text-xs font-medium text-[#B9B5CC]">{stat.label}</div>
              <div className={`font-mono text-3xl font-bold tabular-nums ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {prizeEntries.length > 0 && (
          <div className="mt-4 neon-card rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm font-semibold text-white">
              {pickText(lang, {
                ru: 'Общий призовой фонд по валютам',
                en: 'Total prize pools by currency',
                uz: 'Valyutalar bo‘yicha umumiy mukofot jamg‘armasi',
              })}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {prizeEntries.map(([cur, amt]) => (
                <span key={cur} className="font-mono text-base font-bold text-[#00F0FF] tabular-nums">
                  {formatMoney(amt, cur)}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Как это работает',
            en: 'How It Works',
            uz: 'Bu qanday ishlaydi',
          })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {howSteps.map((step, i) => (
            <div key={step.num} className="neon-card rounded-xl p-6 space-y-3">
              <span
                className={`font-mono text-sm font-bold ${
                  i % 2 === 0 ? 'text-[#FF008C]' : 'text-[#00F0FF]'
                }`}
              >
                // {step.num}
              </span>
              <h3 className="font-display text-lg font-bold text-white">{step.title}</h3>
              <p className="text-sm text-[#B9B5CC] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Find a Team Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-2xl p-8 sm:p-10 neon-dashboard-banner flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#00F0FF]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF008C]" />
              {pickText(lang, { ru: 'Командная игра', en: 'Team Collaboration', uz: 'Jamoaviy ishtirok' })}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white">
              {pickText(lang, {
                ru: 'Нужна сильная команда?',
                en: 'Looking for teammates?',
                uz: 'Kuchli jamoa qidiryapsizmi?',
              })}
            </h2>
            <p className="text-sm sm:text-base text-[#B9B5CC]">
              {pickText(lang, {
                ru: 'Создай команду, делись инвайт-кодом, общайтесь в чате и отправляйте проект вместе.',
                en: 'Form a squad, share an invite code, chat inside your team, and ship together.',
                uz: 'Jamoa tuzing, taklif kodi ulashing va loyihani birgalikda topshiring.',
              })}
            </p>
          </div>
          <Link
            to="/teams"
            className="neon-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold rounded-lg whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4" />
            {pickText(lang, { ru: 'Перейти к командам', en: 'Browse Teams', uz: 'Jamoalarga o‘tish' })}
          </Link>
        </div>
      </section>

      {/* 6. Top Projects / Participants */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Лучшие проекты и участники',
            en: 'Top Projects & Builders',
            uz: 'Eng yaxshi loyihalar',
          })}
          action={
            <Link to="/leaderboard" className="text-sm font-semibold text-[#00F0FF] hover:text-white">
              {pickText(lang, { ru: 'Весь рейтинг →', en: 'Full leaderboard →', uz: 'To‘liq reyting →' })}
            </Link>
          }
        />

        {topProjects.length === 0 ? (
          <EmptyState
            icon={<Trophy className="w-9 h-9" />}
            title={pickText(lang, {
              ru: 'Рейтинг пока пуст',
              en: 'Leaderboard is empty',
              uz: 'Reyting hozircha bo‘sh',
            })}
            description={pickText(lang, {
              ru: 'Здесь появятся реальные проекты участников после отправки и оценки жюри.',
              en: 'Submitted and evaluated projects from Firestore will appear here.',
              uz: 'Loyihalar topshirilib, hakamlar baholagach, shu yerda ko‘rinadi.',
            })}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {topProjects.map((sub, i) => (
              <div key={sub.id} className="neon-card rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={i === 0 ? 'text-[#FF008C] font-bold' : 'text-[#00F0FF]'}>
                    #{i + 1}
                  </span>
                  <span className="text-white font-bold tabular-nums">{sub.averageScore.toFixed(1)} / 100</span>
                </div>
                <h3 className="font-display font-bold text-white line-clamp-1">{sub.title}</h3>
                <p className="text-xs text-[#B9B5CC] line-clamp-2">{sub.summary}</p>
                <div className="pt-2 border-t border-white/10 text-[11px] text-[#B9B5CC] truncate">
                  {sub.teamName}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. Organizers & Partners */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Организаторы и партнёры',
            en: 'Organizers & Partners',
            uz: 'Tashkilotchilar va hamkorlar',
          })}
          action={
            <Link to="/organizers" className="text-sm font-semibold text-[#00F0FF] hover:text-white">
              {pickText(lang, { ru: 'Организаторам →', en: 'For organizers →', uz: 'Tashkilotchilarga →' })}
            </Link>
          }
        />

        {organizers.length === 0 ? (
          <EmptyState
            icon={<Shield className="w-9 h-9" />}
            title={pickText(lang, {
              ru: 'Список организаторов формируется',
              en: 'Organizers list is empty',
              uz: 'Tashkilotchilar ro‘yxati shakllanmoqda',
            })}
            description={pickText(lang, {
              ru: 'Организаторы появятся автоматически после публикации первых хакатонов.',
              en: 'Verified organizers appear automatically once events are published.',
              uz: 'Ilk xakatonlar e’lon qilingach, tashkilotchilar avtomatik paydo bo‘ladi.',
            })}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {organizers.map((org) => (
              <div key={org.id} className="neon-card rounded-xl p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-display font-bold text-white truncate">{org.name}</div>
                  <div className="text-xs text-[#B9B5CC] mt-0.5">
                    {org.count} {pickText(lang, { ru: 'хакатонов', en: 'events', uz: 'xakaton' })}
                  </div>
                </div>
                <Rocket className="w-5 h-5 text-[#00F0FF] shrink-0" aria-hidden="true" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#8B5CF6]/15">
        <SectionHeading
          title={pickText(lang, {
            ru: 'Часто задаваемые вопросы',
            en: 'Frequently Asked Questions',
            uz: 'Ko‘p beriladigan savollar',
          })}
        />
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="neon-card rounded-xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display font-semibold text-white text-sm sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#00F0FF] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-[#B9B5CC] leading-relaxed border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
