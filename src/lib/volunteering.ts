import type { LanguageCode } from '../types/hackarena.ts';

export type VolunteerCategoryId =
  | 'ECOLOGY'
  | 'EDUCATION'
  | 'CHARITY'
  | 'SPORTS'
  | 'CULTURE'
  | 'IT_TECH'
  | 'ANIMAL_WELFARE'
  | 'SOCIAL_AID'
  | 'INTERNATIONAL'
  | 'OTHER';

export interface VolunteerCategoryMeta {
  id: VolunteerCategoryId;
  ru: string;
  en: string;
  uz: string;
}

export const VOLUNTEER_CATEGORIES: VolunteerCategoryMeta[] = [
  { id: 'ECOLOGY', ru: 'Экология', en: 'Ecology', uz: 'Ekologiya' },
  { id: 'EDUCATION', ru: 'Образование', en: 'Education', uz: "Ta’lim" },
  { id: 'CHARITY', ru: 'Благотворительность', en: 'Charity', uz: 'Xayriya' },
  { id: 'SPORTS', ru: 'Спорт', en: 'Sports', uz: 'Sport' },
  { id: 'CULTURE', ru: 'Культура', en: 'Culture', uz: 'Madaniyat' },
  { id: 'IT_TECH', ru: 'IT и технологии', en: 'IT & Technology', uz: 'IT va texnologiyalar' },
  { id: 'ANIMAL_WELFARE', ru: 'Помощь животным', en: 'Animal Welfare', uz: 'Hayvonlarga yordam' },
  { id: 'SOCIAL_AID', ru: 'Социальная помощь', en: 'Social Aid', uz: 'Ijtimoiy yordam' },
  { id: 'INTERNATIONAL', ru: 'Международные мероприятия', en: 'International Events', uz: 'Xalqaro tadbirlar' },
  { id: 'OTHER', ru: 'Другое', en: 'Other', uz: 'Boshqa' },
];

export function getVolunteerCategoryLabel(
  category: string | undefined,
  lang: LanguageCode,
): string {
  if (!category) return VOLUNTEER_CATEGORIES[9][lang];
  const found = VOLUNTEER_CATEGORIES.find(
    (c) =>
      c.id === category ||
      c.ru.toLowerCase() === category.toLowerCase() ||
      c.en.toLowerCase() === category.toLowerCase() ||
      c.uz.toLowerCase() === category.toLowerCase(),
  );
  return found ? found[lang] : category;
}

export function validateVolunteerHoursInput(hours: number): { ok: boolean; sanitized: number; error?: string } {
  if (!Number.isFinite(hours) || hours < 0) {
    return { ok: false, sanitized: 0, error: 'INVALID_HOURS' };
  }
  if (hours > 500) {
    return { ok: false, sanitized: 0, error: 'HOURS_LIMIT_EXCEEDED' };
  }
  return { ok: true, sanitized: Math.round(hours * 10) / 10 };
}

export function computeVerifiedVolunteerTotals(
  registrations: Array<{
    eventType?: 'HACKATHON' | 'VOLUNTEERING';
    attendedVerified?: boolean;
    verifiedHours?: number;
    status: string;
  }>,
): { totalHours: number; completedEvents: number; activeApplications: number } {
  let totalHours = 0;
  let completedEvents = 0;
  let activeApplications = 0;

  for (const r of registrations) {
    if (r.eventType !== 'VOLUNTEERING') continue;
    if (r.status === 'CONFIRMED' || r.status === 'PENDING_APPROVAL') {
      activeApplications += 1;
    }
    if (r.attendedVerified) {
      completedEvents += 1;
      totalHours += Math.max(0, Number(r.verifiedHours || 0));
    }
  }

  return {
    totalHours: Math.round(totalHours * 10) / 10,
    completedEvents,
    activeApplications,
  };
}
