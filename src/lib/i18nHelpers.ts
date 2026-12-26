import type {
  AccountStatus,
  HackathonDifficulty,
  HackathonStatus,
  LanguageCode,
  SubmissionRecord,
  UserRole,
} from '../types/hackarena.ts';

export function pickText(lang: LanguageCode, copy: { ru: string; en: string; uz: string }): string {
  return copy[lang] || copy.ru;
}

export function getHackathonStatusLabel(status: HackathonStatus, lang: LanguageCode): string {
  const map: Record<HackathonStatus, { ru: string; en: string; uz: string }> = {
    DRAFT: { ru: 'Черновик', en: 'Draft', uz: 'Qoralama' },
    PENDING_APPROVAL: { ru: 'На модерации', en: 'Pending review', uz: 'Tekshiruvda' },
    PUBLISHED: { ru: 'Скоро', en: 'Coming soon', uz: 'Tez kunda' },
    REGISTRATION_OPEN: { ru: 'Регистрация открыта', en: 'Registration open', uz: "Ro‘yxatdan o‘tish ochiq" },
    REGISTRATION_CLOSED: { ru: 'Регистрация закрыта', en: 'Registration closed', uz: "Ro‘yxatdan o‘tish yopiq" },
    IN_PROGRESS: { ru: 'Идёт сейчас', en: 'In progress', uz: 'Jarayonda' },
    COMPLETED: { ru: 'Завершён', en: 'Completed', uz: 'Yakunlangan' },
    CANCELLED: { ru: 'Отменён', en: 'Cancelled', uz: 'Bekor qilingan' },
  };
  return map[status]?.[lang] ?? status;
}

export function getHackathonStatusTone(
  status: HackathonStatus,
): 'success' | 'cyan' | 'pink' | 'purple' | 'error' | 'warning' | 'neutral' {
  switch (status) {
    case 'REGISTRATION_OPEN':
      return 'success';
    case 'IN_PROGRESS':
      return 'pink';
    case 'PUBLISHED':
      return 'cyan';
    case 'COMPLETED':
      return 'purple';
    case 'CANCELLED':
      return 'error';
    case 'PENDING_APPROVAL':
    case 'REGISTRATION_CLOSED':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function getFormatLabel(format: 'Online' | 'Hybrid' | 'In-person', lang: LanguageCode): string {
  const map: Record<'Online' | 'Hybrid' | 'In-person', { ru: string; en: string; uz: string }> = {
    Online: { ru: 'Онлайн', en: 'Online', uz: 'Onlayn' },
    Hybrid: { ru: 'Гибридный', en: 'Hybrid', uz: 'Gibrid' },
    'In-person': { ru: 'Офлайн', en: 'In-person', uz: 'Oflayn' },
  };
  return map[format]?.[lang] ?? format;
}

export function getDifficultyLabel(difficulty: HackathonDifficulty | undefined, lang: LanguageCode): string {
  const key = difficulty || 'INTERMEDIATE';
  const map: Record<HackathonDifficulty, { ru: string; en: string; uz: string }> = {
    BEGINNER: { ru: 'Начальный', en: 'Beginner', uz: "Boshlang‘ich" },
    INTERMEDIATE: { ru: 'Средний', en: 'Intermediate', uz: "O‘rta" },
    ADVANCED: { ru: 'Продвинутый', en: 'Advanced', uz: 'Yuqori' },
  };
  return map[key][lang];
}

export function getSubmissionStatusLabel(status: SubmissionRecord['status'], lang: LanguageCode): string {
  const map: Record<SubmissionRecord['status'], { ru: string; en: string; uz: string }> = {
    DRAFT: { ru: 'Черновик', en: 'Draft', uz: 'Qoralama' },
    SUBMITTED: { ru: 'Отправлен', en: 'Submitted', uz: 'Yuborilgan' },
    UNDER_REVIEW: { ru: 'На проверке', en: 'Under review', uz: 'Tekshiruvda' },
    EVALUATED: { ru: 'Оценён', en: 'Evaluated', uz: 'Baholangan' },
    FINALIST: { ru: 'Финалист', en: 'Finalist', uz: 'Finalchi' },
    WINNER: { ru: 'Победитель', en: 'Winner', uz: 'G‘olib' },
  };
  return map[status]?.[lang] ?? status;
}

export function getRoleLabel(role: UserRole | undefined, lang: LanguageCode): string {
  const r = role || 'USER';
  const map: Record<UserRole, { ru: string; en: string; uz: string }> = {
    USER: { ru: 'Пользователь', en: 'User', uz: 'Foydalanuvchi' },
    PARTICIPANT: { ru: 'Участник', en: 'Participant', uz: 'Ishtirokchi' },
    ORGANIZER: { ru: 'Организатор', en: 'Organizer', uz: 'Tashkilotchi' },
    JUDGE: { ru: 'Жюри', en: 'Judge', uz: 'Hakam' },
    ADMIN: { ru: 'Администратор', en: 'Admin', uz: 'Admin' },
    SUPER_ADMIN: { ru: 'Суперадмин', en: 'Super Admin', uz: 'Super Admin' },
  };
  return map[r][lang];
}

export function getAccountStatusLabel(status: AccountStatus, lang: LanguageCode): string {
  const map: Record<AccountStatus, { ru: string; en: string; uz: string }> = {
    ACTIVE: { ru: 'Активен', en: 'Active', uz: 'Faol' },
    SUSPENDED: { ru: 'Приостановлен', en: 'Suspended', uz: 'To‘xtatilgan' },
    BANNED: { ru: 'Заблокирован', en: 'Banned', uz: 'Bloklangan' },
  };
  return map[status][lang];
}

export function getFriendlyAuthError(code: string, lang: LanguageCode): string {
  const map: Record<string, { ru: string; en: string; uz: string }> = {
    'auth/unauthorized-domain': {
      ru: 'Вход с этого домена временно недоступен. Владельцу проекта необходимо добавить домен сайта в настройках Firebase Authentication (Authorized domains).',
      en: 'Sign-in from this domain is currently unavailable. The project owner needs to add this domain to Firebase Authentication Authorized domains.',
      uz: "Bu domendan kirish vaqtincha mavjud emas. Loyiha egasi domenni Firebase Authentication (Authorized domains) sozlamalariga qo‘shishi kerak.",
    },
    'auth/popup-blocked': {
      ru: 'Браузер заблокировал всплывающее окно Google. Разрешите всплывающие окна для этого сайта и повторите попытку.',
      en: 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.',
      uz: "Brauzer Google oynasini blokladi. Qalqib chiquvchi oynalarga ruxsat bering va qayta urinib ko‘ring.",
    },
    'auth/popup-closed-by-user': {
      ru: 'Окно входа через Google было закрыто до завершения авторизации.',
      en: 'The Google sign-in window was closed before completing authentication.',
      uz: 'Google orqali kirish oynasi avtorizatsiya yakunlanmasdan yopildi.',
    },
    'auth/operation-not-allowed': {
      ru: 'Этот способ входа отключён в настройках проекта. Обратитесь к владельцу платформы.',
      en: 'This sign-in method is currently disabled in project settings. Please contact the platform owner.',
      uz: "Ushbu kirish usuli loyiha sozlamalarida o‘chirilgan. Platforma egasiga murojaat qiling.",
    },
    'auth/email-already-in-use': {
      ru: 'Аккаунт с такой электронной почтой уже существует. Попробуйте войти.',
      en: 'An account with this email already exists. Please sign in instead.',
      uz: 'Bu email manzil bilan hisob allaqachon mavjud. Kirishga harakat qiling.',
    },
    'auth/invalid-credential': {
      ru: 'Неверный email или пароль. Проверьте введённые данные.',
      en: 'Invalid email or password. Please check your credentials.',
      uz: 'Email yoki parol noto‘g‘ri. Ma’lumotlarni tekshiring.',
    },
    'auth/wrong-password': {
      ru: 'Неверный пароль. Попробуйте ещё раз или восстановите доступ.',
      en: 'Incorrect password. Please try again or reset your password.',
      uz: 'Parol noto‘g‘ri. Qayta urinib ko‘ring yoki parolni tiklang.',
    },
    'auth/user-not-found': {
      ru: 'Пользователь с таким email не найден.',
      en: 'No account found with this email address.',
      uz: 'Bu email manzil bilan foydalanuvchi topilmadi.',
    },
    'auth/weak-password': {
      ru: 'Слишком слабый пароль. Используйте не менее 6 символов, цифры и буквы разного регистра.',
      en: 'Password is too weak. Use at least 6 characters with mixed letters and numbers.',
      uz: "Parol juda zaif. Kamida 6 ta belgi, raqam va harflardan foydalaning.",
    },
    'auth/network-request-failed': {
      ru: 'Ошибка сети. Проверьте подключение к интернету и попробуйте снова.',
      en: 'Network error. Please check your internet connection and try again.',
      uz: "Tarmoq xatosi. Internet ulanishini tekshirib, qayta urinib ko‘ring.",
    },
    'auth/too-many-requests': {
      ru: 'Слишком много попыток входа. Пожалуйста, подождите несколько минут и попробуйте снова.',
      en: 'Too many attempts. Please wait a few minutes and try again.',
      uz: "Juda ko‘p urinish. Iltimos, bir necha daqiqa kuting va qayta urinib ko‘ring.",
    },
  };
  return (
    map[code]?.[lang] ??
    pickText(lang, {
      ru: 'Не удалось выполнить вход. Проверьте данные и попробуйте снова.',
      en: 'Authentication failed. Please check your details and try again.',
      uz: "Kirish amalga oshmadi. Ma’lumotlarni tekshirib, qayta urinib ko‘ring.",
    })
  );
}

export function formatShortDate(isoDate: string, lang: LanguageCode): string {
  if (!isoDate) return '—';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return isoDate;
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'uz' ? 'uz-UZ' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ts));
}

export function formatDateRange(startIso: string, endIso: string, lang: LanguageCode): string {
  if (!startIso) return '—';
  const startTs = Date.parse(startIso);
  const endTs = endIso ? Date.parse(endIso) : NaN;
  if (Number.isNaN(startTs)) return startIso;
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'uz' ? 'uz-UZ' : 'en-US';
  const start = new Date(startTs);
  if (Number.isNaN(endTs)) {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(start);
  }
  const end = new Date(endTs);
  if (start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()) {
    const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(end);
    return `${start.getUTCDate()}–${end.getUTCDate()} ${month}`;
  }
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function downloadCsvFile(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
