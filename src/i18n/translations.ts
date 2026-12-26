import type { LanguageCode } from '../types/hackarena.ts';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'EN',
  ru: 'RU',
  uz: 'UZ',
};

export const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  ru: 'Русский',
  uz: "O'zbekcha",
};

export interface Translations {
  nav: {
    hackathons: string;
    categories: string;
    leaderboard: string;
    organizers: string;
    pricing: string;
    about: string;
    signIn: string;
    dashboard: string;
    organizerPortal: string;
    judgePortal: string;
    adminPanel: string;
    signOut: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    statPrizePools: string;
    statBuilders: string;
    statEvents: string;
    statCountries: string;
  };
  home: {
    featuredTitle: string;
    featuredSubtitle: string;
    viewAll: string;
    capabilitiesTitle: string;
    capabilitiesSubtitle: string;
    cap1Title: string;
    cap1Desc: string;
    cap2Title: string;
    cap2Desc: string;
    cap3Title: string;
    cap3Desc: string;
    cap4Title: string;
    cap4Desc: string;
    paymentsTitle: string;
    paymentsDesc: string;
    ctaBandTitle: string;
    ctaBandDesc: string;
    ctaBandBtn: string;
  };
  common: {
    search: string;
    all: string;
    filter: string;
    free: string;
    prizePool: string;
    deadline: string;
    participants: string;
    teamSize: string;
    status: string;
    actions: string;
    save: string;
    cancel: string;
    create: string;
    edit: string;
    delete: string;
    close: string;
    exportCsv: string;
    loading: string;
    emptyTitle: string;
    emptyDesc: string;
    back: string;
    apply: string;
    verified: string;
    sandboxMode: string;
    liveMode: string;
    required: string;
    terms: string;
    privacy: string;
    copyright: string;
  };
  hackathons: {
    title: string;
    subtitle: string;
    registerNow: string;
    registrationClosed: string;
    individual: string;
    team: string;
    tierStandard: string;
    tierEarlyBird: string;
    tierVip: string;
    couponPlaceholder: string;
    paymentMethod: string;
    currencyLabel: string;
    basePrice: string;
    tierAdj: string;
    discount: string;
    platformFee: string;
    totalDue: string;
    completeRegistration: string;
    registrationSuccess: string;
    rulesHeading: string;
    overviewHeading: string;
    noResults: string;
    createHackathon: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    forgotTitle: string;
    forgotSubtitle: string;
    verifyTitle: string;
    verifySubtitle: string;
    email: string;
    password: string;
    fullName: string;
    continueGoogle: string;
    submitLogin: string;
    submitRegister: string;
    submitReset: string;
    noAccount: string;
    hasAccount: string;
    forgotLink: string;
    resendVerification: string;
  };
  dashboard: {
    overview: string;
    profile: string;
    myHackathons: string;
    teams: string;
    projects: string;
    payments: string;
    invoices: string;
    notifications: string;
    settings: string;
  };
  organizer: {
    overview: string;
    hackathons: string;
    participants: string;
    finance: string;
    payouts: string;
    grossRevenue: string;
    netEarnings: string;
    commissions: string;
    refunds: string;
    requestPayout: string;
  };
  admin: {
    overview: string;
    users: string;
    hackathons: string;
    categories: string;
    organizers: string;
    payments: string;
    refunds: string;
    payouts: string;
    coupons: string;
    content: string;
    analytics: string;
    auditLogs: string;
    settings: string;
    seedDatabase: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    nav: {
      hackathons: 'Hackathons',
      categories: 'Categories',
      leaderboard: 'Leaderboard',
      organizers: 'Organizers',
      pricing: 'Pricing',
      about: 'About',
      signIn: 'Sign In',
      dashboard: 'Dashboard',
      organizerPortal: 'Organizer',
      judgePortal: 'Judge',
      adminPanel: 'Admin',
      signOut: 'Sign Out',
    },
    hero: {
      eyebrow: 'Global Competition Infrastructure',
      title: 'Run and join international hackathons built to scale',
      subtitle:
        'HackArena brings together paid individual and team registrations, multi-currency checkout for Stripe and Uzbekistan gateways, structured judging, and complete financial oversight in one platform.',
      primaryCta: 'Explore Hackathons',
      secondaryCta: 'Host an Event',
      statPrizePools: 'Active Prize Pools',
      statBuilders: 'Registered Builders',
      statEvents: 'Global Events',
      statCountries: 'Countries Represented',
    },
    home: {
      featuredTitle: 'Featured Hackathons',
      featuredSubtitle: 'Open competitions accepting individual developers and formed teams.',
      viewAll: 'View all events',
      capabilitiesTitle: 'Built for serious competition operations',
      capabilitiesSubtitle:
        'Every layer from signed webhook verification to organizer payout ledgers is engineered for real-world events.',
      cap1Title: '01. Paid Registration & Checkout',
      cap1Desc:
        'Support free tiers, early-bird pricing, VIP tracks, team tickets, and discount coupons with server-side integer pricing math.',
      cap2Title: '02. Multi-Role Workspaces',
      cap2Desc:
        'Dedicated portals for participants, team leaders, judges, event organizers, and platform administrators with strict access boundaries.',
      cap3Title: '03. Structured Judging & Rankings',
      cap3Desc:
        'Collect repository, demo, and video submissions. Evaluate entries against weighted rubrics and generate live leaderboards automatically.',
      cap4Title: '04. Financial & Audit Controls',
      cap4Desc:
        'Track gross revenue, platform commissions, refunds, net organizer earnings, invoices, and immutable administrator audit logs.',
      paymentsTitle: 'Global and regional payment rails',
      paymentsDesc:
        'Extensible server-side adapter architecture for international cards and Uzbekistan merchant payment systems across USD, EUR, and UZS.',
      ctaBandTitle: 'Ready to launch your next hackathon?',
      ctaBandDesc:
        'Configure pricing tiers, invite judges, and accept multi-currency registrations in minutes.',
      ctaBandBtn: 'Open Organizer Portal',
    },
    common: {
      search: 'Search...',
      all: 'All',
      filter: 'Filter',
      free: 'Free',
      prizePool: 'Prize Pool',
      deadline: 'Deadline',
      participants: 'Participants',
      teamSize: 'Team Size',
      status: 'Status',
      actions: 'Actions',
      save: 'Save Changes',
      cancel: 'Cancel',
      create: 'Create',
      edit: 'Edit',
      delete: 'Delete',
      close: 'Close',
      exportCsv: 'Export CSV',
      loading: 'Loading...',
      emptyTitle: 'No records yet',
      emptyDesc: 'Records matching your filters will appear here.',
      back: 'Back',
      apply: 'Apply',
      verified: 'Verified',
      sandboxMode: 'Sandbox Mode',
      liveMode: 'Live Mode',
      required: 'Required',
      terms: 'Terms',
      privacy: 'Privacy',
      copyright: 'HackArena. International hackathon platform.',
    },
    hackathons: {
      title: 'Hackathons',
      subtitle: 'Discover upcoming AI, FinTech, Climate, and Cybersecurity competitions.',
      registerNow: 'Register Now',
      registrationClosed: 'Registration Closed',
      individual: 'Individual',
      team: 'Team',
      tierStandard: 'Standard',
      tierEarlyBird: 'Early Bird',
      tierVip: 'VIP Mentor Track',
      couponPlaceholder: 'Coupon code (e.g. EARLY20)',
      paymentMethod: 'Payment Provider',
      currencyLabel: 'Currency',
      basePrice: 'Base Fee',
      tierAdj: 'Tier Adjustment',
      discount: 'Coupon Discount',
      platformFee: 'Platform Commission',
      totalDue: 'Total Due',
      completeRegistration: 'Complete Registration',
      registrationSuccess: 'Registration confirmed and invoice generated.',
      rulesHeading: 'Competition Rules & Eligibility',
      overviewHeading: 'Event Overview',
      noResults: 'No hackathons match your search criteria.',
      createHackathon: 'Create Hackathon',
    },
    auth: {
      loginTitle: 'Sign in to HackArena',
      loginSubtitle: 'Access your registrations, teams, submissions, and dashboards.',
      registerTitle: 'Create your account',
      registerSubtitle: 'Join international hackathons as a builder, organizer, or judge.',
      forgotTitle: 'Reset password',
      forgotSubtitle: 'We will send a password recovery link to your email.',
      verifyTitle: 'Verify your email',
      verifySubtitle: 'Confirm your email address to unlock protected registrations and payouts.',
      email: 'Email address',
      password: 'Password',
      fullName: 'Full name',
      continueGoogle: 'Continue with Google',
      submitLogin: 'Sign In',
      submitRegister: 'Create Account',
      submitReset: 'Send Reset Link',
      noAccount: 'New to HackArena?',
      hasAccount: 'Already have an account?',
      forgotLink: 'Forgot password?',
      resendVerification: 'Resend verification email',
    },
    dashboard: {
      overview: 'Overview',
      profile: 'Profile',
      myHackathons: 'My Hackathons',
      teams: 'Teams',
      projects: 'Projects',
      payments: 'Payments',
      invoices: 'Invoices',
      notifications: 'Notifications',
      settings: 'Settings',
    },
    organizer: {
      overview: 'Overview',
      hackathons: 'Hackathons',
      participants: 'Participants',
      finance: 'Finance',
      payouts: 'Payouts',
      grossRevenue: 'Gross Revenue',
      netEarnings: 'Net Earnings',
      commissions: 'Platform Commission',
      refunds: 'Refunds',
      requestPayout: 'Request Payout',
    },
    admin: {
      overview: 'Overview',
      users: 'Users',
      hackathons: 'Hackathons',
      categories: 'Categories',
      organizers: 'Organizers',
      payments: 'Payments',
      refunds: 'Refunds',
      payouts: 'Payouts',
      coupons: 'Coupons',
      content: 'Content',
      analytics: 'Analytics',
      auditLogs: 'Audit Logs',
      settings: 'Settings',
      seedDatabase: 'Seed Initial Data',
    },
  },
  ru: {
    nav: {
      hackathons: 'Хакатоны',
      categories: 'Категории',
      leaderboard: 'Рейтинг',
      organizers: 'Организаторам',
      pricing: 'Тарифы',
      about: 'О нас',
      signIn: 'Войти',
      dashboard: 'Кабинет',
      organizerPortal: 'Организатор',
      judgePortal: 'Жюри',
      adminPanel: 'Админ',
      signOut: 'Выйти',
    },
    hero: {
      eyebrow: 'Международная инфраструктура хакатонов',
      title: 'Проводите и участвуйте в хакатонах мирового уровня',
      subtitle:
        'HackArena объединяет платную индивидуальную и командную регистрацию, мультивалютную оплату через Stripe и платёжные системы Узбекистана, судейство и финансовый контроль.',
      primaryCta: 'Смотреть хакатоны',
      secondaryCta: 'Создать событие',
      statPrizePools: 'Призовые фонды',
      statBuilders: 'Участников',
      statEvents: 'Активных событий',
      statCountries: 'Стран мира',
    },
    home: {
      featuredTitle: 'Избранные хакатоны',
      featuredSubtitle: 'Открытые соревнования для индивидуальных разработчиков и команд.',
      viewAll: 'Все хакатоны',
      capabilitiesTitle: 'Всё для масштабирования соревнований',
      capabilitiesSubtitle:
        'От проверки подписей вебхуков до учёта выплат организаторам — готово к реальным нагрузкам.',
      cap1Title: '01. Платная регистрация и оплата',
      cap1Desc:
        'Бесплатные места, early-bird цены, VIP-треки, командные билеты и промокоды с точным серверным расчётом в минимальных единицах валют.',
      cap2Title: '02. Ролевые рабочие пространства',
      cap2Desc:
        'Отдельные панели для участников, капитанов команд, жюри, организаторов и администраторов с жёсткой проверкой прав.',
      cap3Title: '03. Судейство и рейтинги',
      cap3Desc:
        'Приём GitHub-репозиториев, демо и видео. Оценка проектов по критериям с автоматическим расчётом таблицы лидеров.',
      cap4Title: '04. Финансы и аудит',
      cap4Desc:
        'Учёт валовой выручки, комиссий платформы, возвратов, чистой прибыли организаторов, инвойсов и неизменяемых журналов аудита.',
      paymentsTitle: 'Международные и региональные платежи',
      paymentsDesc:
        'Расширяемая архитектура адаптеров для международных карт и провайдеров Узбекистана в USD, EUR и UZS.',
      ctaBandTitle: 'Готовы запустить следующий хакатон?',
      ctaBandDesc:
        'Настройте тарифы, пригласите жюри и начните приём мультивалютных регистраций за минуты.',
      ctaBandBtn: 'Открыть панель организатора',
    },
    common: {
      search: 'Поиск...',
      all: 'Все',
      filter: 'Фильтр',
      free: 'Бесплатно',
      prizePool: 'Призовой фонд',
      deadline: 'Дедлайн',
      participants: 'Участники',
      teamSize: 'Размер команды',
      status: 'Статус',
      actions: 'Действия',
      save: 'Сохранить',
      cancel: 'Отмена',
      create: 'Создать',
      edit: 'Изменить',
      delete: 'Удалить',
      close: 'Закрыть',
      exportCsv: 'Экспорт CSV',
      loading: 'Загрузка...',
      emptyTitle: 'Пока нет записей',
      emptyDesc: 'Записи, соответствующие фильтрам, появятся здесь.',
      back: 'Назад',
      apply: 'Применить',
      verified: 'Подтверждено',
      sandboxMode: 'Тестовый режим',
      liveMode: 'Рабочий режим',
      required: 'Обязательно',
      terms: 'Условия',
      privacy: 'Конфиденциальность',
      copyright: 'HackArena. Международная платформа хакатонов.',
    },
    hackathons: {
      title: 'Хакатоны',
      subtitle: 'Соревнования по ИИ, FinTech, климату и кибербезопасности.',
      registerNow: 'Зарегистрироваться',
      registrationClosed: 'Регистрация закрыта',
      individual: 'Индивидуально',
      team: 'Команда',
      tierStandard: 'Стандарт',
      tierEarlyBird: 'Ранняя пташка',
      tierVip: 'VIP с ментором',
      couponPlaceholder: 'Промокод (напр. EARLY20)',
      paymentMethod: 'Платёжный провайдер',
      currencyLabel: 'Валюта',
      basePrice: 'Базовая цена',
      tierAdj: 'Тариф',
      discount: 'Скидка по промокоду',
      platformFee: 'Комиссия платформы',
      totalDue: 'Итого к оплате',
      completeRegistration: 'Завершить регистрацию',
      registrationSuccess: 'Регистрация подтверждена, счёт сформирован.',
      rulesHeading: 'Правила и требования',
      overviewHeading: 'Описание события',
      noResults: 'Хакатоны не найдены.',
      createHackathon: 'Создать хакатон',
    },
    auth: {
      loginTitle: 'Вход в HackArena',
      loginSubtitle: 'Управляйте регистрациями, командами, проектами и панелями.',
      registerTitle: 'Создание аккаунта',
      registerSubtitle: 'Участвуйте в международных хакатонах как разработчик, организатор или судья.',
      forgotTitle: 'Восстановление пароля',
      forgotSubtitle: 'Мы отправим ссылку для сброса пароля на ваш email.',
      verifyTitle: 'Подтвердите email',
      verifySubtitle: 'Подтвердите почту для доступа к платным регистрациям и выплатам.',
      email: 'Электронная почта',
      password: 'Пароль',
      fullName: 'Полное имя',
      continueGoogle: 'Войти через Google',
      submitLogin: 'Войти',
      submitRegister: 'Зарегистрироваться',
      submitReset: 'Отправить ссылку',
      noAccount: 'Впервые в HackArena?',
      hasAccount: 'Уже есть аккаунт?',
      forgotLink: 'Забыли пароль?',
      resendVerification: 'Отправить письмо повторно',
    },
    dashboard: {
      overview: 'Обзор',
      profile: 'Профиль',
      myHackathons: 'Мои хакатоны',
      teams: 'Команды',
      projects: 'Проекты',
      payments: 'Платежи',
      invoices: 'Счета',
      notifications: 'Уведомления',
      settings: 'Настройки',
    },
    organizer: {
      overview: 'Обзор',
      hackathons: 'Хакатоны',
      participants: 'Участники',
      finance: 'Финансы',
      payouts: 'Выплаты',
      grossRevenue: 'Валовая выручка',
      netEarnings: 'Чистая прибыль',
      commissions: 'Комиссия платформы',
      refunds: 'Возвраты',
      requestPayout: 'Запросить выплату',
    },
    admin: {
      overview: 'Обзор',
      users: 'Пользователи',
      hackathons: 'Хакатоны',
      categories: 'Категории',
      organizers: 'Организаторы',
      payments: 'Платежи',
      refunds: 'Возвраты',
      payouts: 'Выплаты',
      coupons: 'Промокоды',
      content: 'Контент',
      analytics: 'Аналитика',
      auditLogs: 'Журнал аудита',
      settings: 'Настройки',
      seedDatabase: 'Загрузить начальные данные',
    },
  },
  uz: {
    nav: {
      hackathons: 'Xakatonlar',
      categories: 'Kategoriyalar',
      leaderboard: 'Reyting',
      organizers: 'Tashkilotchilar',
      pricing: 'Tariflar',
      about: 'Biz haqimizda',
      signIn: 'Kirish',
      dashboard: 'Kabinet',
      organizerPortal: 'Tashkilotchi',
      judgePortal: 'Hakam',
      adminPanel: 'Admin',
      signOut: 'Chiqish',
    },
    hero: {
      eyebrow: 'Xalqaro musobaqalar infratuzilmasi',
      title: 'Xalqaro xakatonlarni tashkil eting va qatnashing',
      subtitle:
        "HackArena pullik yakka va jamoaviy ro'yxatdan o'tish, Stripe va O'zbekiston to'lov tizimlari, hakamlik baholash va moliyaviy boshqaruvni bitta platformada birlashtiradi.",
      primaryCta: "Xakatonlarni ko'rish",
      secondaryCta: 'Tadbir yaratish',
      statPrizePools: 'Mukofot jamgʻarmasi',
      statBuilders: "Ro'yxatdan o'tganlar",
      statEvents: 'Faol tadbirlar',
      statCountries: 'Mamlakatlar',
    },
    home: {
      featuredTitle: 'Tanlangan xakatonlar',
      featuredSubtitle: "Yakka dasturchilar va jamoalar uchun ochiq musobaqalar.",
      viewAll: 'Barcha tadbirlar',
      capabilitiesTitle: 'Jiddiy musobaqalar boshqaruvi uchun',
      capabilitiesSubtitle:
        "Imzolangan webhook tekshiruvidan tashkilotchi to'lovlarigacha — barchasi haqiqiy yuklama uchun yaratilgan.",
      cap1Title: "01. Pullik ro'yxatdan o'tish",
      cap1Desc:
        "Bepul tarif, early-bird narxlar, VIP yo'nalishlar, jamoaviy chiptalar va promo-kodlarni aniq server hisobi bilan qo'llab-quvvatlash.",
      cap2Title: '02. Rolga asoslangan kabinetlar',
      cap2Desc:
        "Ishtirokchilar, jamoa sardorlari, hakamlar, tashkilotchilar va administratorlar uchun alohida himoyalangan panellar.",
      cap3Title: '03. Hakamlik va reytinglar',
      cap3Desc:
        "GitHub, demo va video loyihalarni qabul qilish, mezonlar bo'yicha baholash va jonli reyting jadvalini shakllantirish.",
      cap4Title: '04. Moliya va audit nazorati',
      cap4Desc:
        "Umumiy daromad, platforma komissiyasi, qaytarishlar, sof foyda, hisob-fakturalar va o'zgarmas audit jurnali.",
      paymentsTitle: "Global va mahalliy to'lov tizimlari",
      paymentsDesc:
        "Xalqaro kartalar hamda Click, Payme va Uzum Bank integratsiyasi uchun kengaytiriladigan USD, EUR va UZS adapterlari.",
      ctaBandTitle: 'Keyingi xakatonni boshlashga tayyormisiz?',
      ctaBandDesc:
        "Narxlarni sozlang, hakamlarni taklif qiling va ko'p valyutali ro'yxatdan o'tishni bir necha daqiqada oching.",
      ctaBandBtn: 'Tashkilotchi panelini ochish',
    },
    common: {
      search: 'Qidirish...',
      all: 'Barchasi',
      filter: 'Filtr',
      free: 'Bepul',
      prizePool: 'Mukofot fondi',
      deadline: 'Muddat',
      participants: 'Ishtirokchilar',
      teamSize: 'Jamoa hajmi',
      status: 'Holat',
      actions: 'Amallar',
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      create: 'Yaratish',
      edit: 'Tahrirlash',
      delete: "O'chirish",
      close: 'Yopish',
      exportCsv: 'CSV eksport',
      loading: 'Yuklanmoqda...',
      emptyTitle: "Hozircha ma'lumot yo'q",
      emptyDesc: "Filtrlarga mos yozuvlar shu yerda ko'rinadi.",
      back: 'Orqaga',
      apply: "Qo'llash",
      verified: 'Tasdiqlangan',
      sandboxMode: 'Sinov rejimi',
      liveMode: 'Ishchi rejim',
      required: 'Majburiy',
      terms: 'Shartlar',
      privacy: 'Maxfiylik',
      copyright: 'HackArena. Xalqaro xakaton platformasi.',
    },
    hackathons: {
      title: 'Xakatonlar',
      subtitle: "AI, FinTech, iqlim texnologiyalari va kiberxavfsizlik bo'yicha musobaqalar.",
      registerNow: "Ro'yxatdan o'tish",
      registrationClosed: "Ro'yxatdan o'tish yopilgan",
      individual: 'Yakka tartibda',
      team: 'Jamoa',
      tierStandard: 'Standart',
      tierEarlyBird: 'Erta chegirma',
      tierVip: 'VIP mentor',
      couponPlaceholder: 'Promo-kod (mas. EARLY20)',
      paymentMethod: "To'lov provayderi",
      currencyLabel: 'Valyuta',
      basePrice: 'Asosiy narx',
      tierAdj: 'Tarif',
      discount: 'Promo-kod chegirmasi',
      platformFee: 'Platforma komissiyasi',
      totalDue: "Jami to'lov",
      completeRegistration: "Ro'yxatdan o'tishni yakunlash",
      registrationSuccess: "Ro'yxatdan o'tish tasdiqlandi va hisob-faktura yaratildi.",
      rulesHeading: 'Qoidalar va shartlar',
      overviewHeading: 'Tadbir haqida',
      noResults: 'Qidiruvga mos xakaton topilmadi.',
      createHackathon: 'Xakaton yaratish',
    },
    auth: {
      loginTitle: 'HackArena tizimiga kirish',
      loginSubtitle: "Ro'yxatlar, jamoalar, loyihalar va panellaringizni boshqaring.",
      registerTitle: 'Hisob yaratish',
      registerSubtitle: "Ishtirokchi, tashkilotchi yoki hakam sifatida qo'shiling.",
      forgotTitle: 'Parolni tiklash',
      forgotSubtitle: 'Email manzilingizga tiklash havolasini yuboramiz.',
      verifyTitle: 'Emailni tasdiqlang',
      verifySubtitle: "Pullik ro'yxatdan o'tish va to'lovlar uchun emailni tasdiqlang.",
      email: 'Email manzil',
      password: 'Parol',
      fullName: "To'liq ism",
      continueGoogle: 'Google orqali kirish',
      submitLogin: 'Kirish',
      submitRegister: "Ro'yxatdan o'tish",
      submitReset: 'Havola yuborish',
      noAccount: 'HackArena yangimisiz?',
      hasAccount: 'Hisobingiz bormi?',
      forgotLink: 'Parolni unutdingizmi?',
      resendVerification: 'Qayta yuborish',
    },
    dashboard: {
      overview: 'Umumiy',
      profile: 'Profil',
      myHackathons: 'Mening xakatonlarim',
      teams: 'Jamoalar',
      projects: 'Loyihalar',
      payments: "To'lovlar",
      invoices: 'Hisob-fakturalar',
      notifications: 'Bildirishnomalar',
      settings: 'Sozlamalar',
    },
    organizer: {
      overview: 'Umumiy',
      hackathons: 'Xakatonlar',
      participants: 'Ishtirokchilar',
      finance: 'Moliya',
      payouts: "To'lovlar",
      grossRevenue: 'Umumiy daromad',
      netEarnings: 'Sof foyda',
      commissions: 'Platforma komissiyasi',
      refunds: 'Qaytarishlar',
      requestPayout: "To'lov so'rash",
    },
    admin: {
      overview: 'Umumiy',
      users: 'Foydalanuvchilar',
      hackathons: 'Xakatonlar',
      categories: 'Kategoriyalar',
      organizers: 'Tashkilotchilar',
      payments: "To'lovlar",
      refunds: 'Qaytarishlar',
      payouts: "Chiqarishlar",
      coupons: 'Promo-kodlar',
      content: 'Kontent',
      analytics: 'Analitika',
      auditLogs: 'Audit jurnali',
      settings: 'Sozlamalar',
      seedDatabase: "Boshlang'ich ma'lumotlar",
    },
  },
};
