import { useEffect, useState } from 'react';
import {
  Award,
  Clock,
  ExternalLink,
  FolderGit2,
  HeartHandshake,
  MapPin,
  Share2,
  Trophy,
  User,
} from 'lucide-react';
import { Link } from './RouterLink.tsx';
import { Badge, Button, Card, EmptyState, SkeletonLoader, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { CERTIFICATE_TYPE_MAP } from '../lib/certificates.ts';
import { formatShortDate, pickText } from '../lib/i18nHelpers.ts';
import type { CertificateType } from '../types/hackarena.ts';

interface PublicPortfolioData {
  username: string;
  displayName: string;
  photoURL: string;
  country: string;
  city: string;
  bio: string;
  skills: string[];
  githubUrl: string;
  linkedin: string;
  portfolioUrl: string;
  hackathons: Array<{ title: string; status: string; date: string }>;
  winsCount: number;
  volunteering: Array<{ title: string; verified: boolean; hours: number; date: string }>;
  verifiedHours: number | null;
  completedVolunteeringCount: number;
  certificates: Array<{
    certificateNumber: string;
    publicVerificationId: string;
    type: CertificateType;
    hackathonTitle: string;
    organizerName: string;
    verifiedDuration: string;
    issueDate: string;
  }>;
  projects: Array<{
    title: string;
    summary: string;
    hackathonTitle: string;
    repoUrl: string;
    demoUrl: string;
    status: string;
    averageScore: number;
  }>;
}

export function PublicProfilePage({ username }: { username: string }) {
  const { lang } = useI18n();
  const { showToast } = useToast();
  const [data, setData] = useState<PublicPortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorCode(null);
    fetch(`/api/profiles/${encodeURIComponent(username)}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setErrorCode(json.error || `HTTP_${res.status}`);
          setData(null);
          return;
        }
        setData(json as PublicPortfolioData);
      })
      .catch(() => {
        if (active) setErrorCode('NETWORK_ERROR');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        pickText(lang, {
          ru: 'Ссылка на портфолио скопирована.',
          en: 'Portfolio link copied.',
          uz: 'Portfolio havolasi nusxalandi.',
        }),
        'success',
      );
    } catch {
      showToast(url, 'info');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <SkeletonLoader rows={5} />
      </div>
    );
  }

  if (errorCode || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<User className="w-10 h-10 text-[#00E5FF]" />}
          title={
            errorCode === 'PROFILE_PRIVATE'
              ? pickText(lang, { ru: 'Профиль скрыт пользователем', en: 'This profile is private', uz: 'Profil yopiq' })
              : errorCode === 'ADMIN_SDK_UNCONFIGURED'
                ? pickText(lang, { ru: 'Серверная загрузка профилей не настроена', en: 'Public profiles require server Admin SDK', uz: 'Server Admin SDK sozlanmagan' })
                : pickText(lang, { ru: 'Профиль не найден', en: 'Profile not found', uz: 'Profil topilmadi' })
          }
          description={
            errorCode === 'ADMIN_SDK_UNCONFIGURED'
              ? pickText(lang, {
                  ru: 'Для публичных портфолио без раскрытия персональных данных требуется переменная окружения FIREBASE_SERVICE_ACCOUNT_JSON на сервере.',
                  en: 'Set FIREBASE_SERVICE_ACCOUNT_JSON on the server to serve zero-PII public portfolios.',
                  uz: 'Ochiq portfoliolar uchun serverda FIREBASE_SERVICE_ACCOUNT_JSON sozlanishi kerak.',
                })
              : pickText(lang, {
                  ru: 'Проверьте имя пользователя в ссылке или вернитесь на главную.',
                  en: 'Check the username in the URL or return home.',
                  uz: 'Havoladagi foydalanuvchi nomini tekshiring.',
                })
          }
          action={
            <Link to="/" className="neon-btn-secondary px-5 py-2 text-xs font-semibold rounded-lg">
              {pickText(lang, { ru: 'На главную', en: 'Go home', uz: 'Bosh sahifa' })}
            </Link>
          }
        />
      </div>
    );
  }

  const initials = (data.displayName || data.username || 'U').slice(0, 2).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Header Card */}
      <Card className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0">
          {data.photoURL ? (
            <img
              src={data.photoURL}
              alt={data.displayName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover border border-[#00E5FF]/35 shrink-0"
            />
          ) : (
            <span className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#FF008A] to-[#794BFF] text-white text-2xl font-bold flex items-center justify-center shrink-0">
              {initials}
            </span>
          )}
          <div className="space-y-2 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {data.displayName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#B9B5CC]">
              <span className="font-mono text-[#00E5FF]">@{data.username}</span>
              {(data.city || data.country) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {[data.city, data.country].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
            {data.bio && <p className="text-sm text-[#B9B5CC] max-w-2xl leading-relaxed">{data.bio}</p>}
            {data.skills.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-[#00E5FF]">
                {data.skills.map((s) => (
                  <span key={s}>{s}</span>
                )).reduce<React.ReactNode[]>((acc, el, i) => (i === 0 ? [el] : [...acc, <span key={`sep-${i}`} className="text-white/25">·</span>, el]), [])}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              {data.githubUrl && (
                <a href={data.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#00E5FF] hover:underline">
                  GitHub <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {data.linkedin && (
                <a href={data.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#00E5FF] hover:underline">
                  LinkedIn <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {data.portfolioUrl && (
                <a href={data.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#00E5FF] hover:underline">
                  Portfolio <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={handleShare}>
          <Share2 className="w-3.5 h-3.5" />
          {pickText(lang, { ru: 'Поделиться', en: 'Share', uz: 'Ulashish' })}
        </Button>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="text-xs text-[#B9B5CC] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#FF008A]" />
            {pickText(lang, { ru: 'Победы', en: 'Wins', uz: "G‘alabalar" })}
          </div>
          <div className="font-mono text-2xl font-bold text-[#FF008A] tabular-nums mt-1">{data.winsCount}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-[#B9B5CC] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#00E5A0]" />
            {pickText(lang, { ru: 'Часы волонтёрства', en: 'Volunteer Hours', uz: 'Volontyorlik soatlari' })}
          </div>
          <div className="font-mono text-2xl font-bold text-[#00E5A0] tabular-nums mt-1">
            {data.verifiedHours !== null ? data.verifiedHours : '—'}
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-[#B9B5CC] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#00E5FF]" />
            {pickText(lang, { ru: 'Сертификаты', en: 'Certificates', uz: 'Sertifikatlar' })}
          </div>
          <div className="font-mono text-2xl font-bold text-[#00E5FF] tabular-nums mt-1">{data.certificates.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-[#B9B5CC] flex items-center gap-1.5">
            <FolderGit2 className="w-3.5 h-3.5 text-[#C4B5FD]" />
            {pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' })}
          </div>
          <div className="font-mono text-2xl font-bold text-[#C4B5FD] tabular-nums mt-1">{data.projects.length}</div>
        </Card>
      </div>

      {/* Certificates */}
      {data.certificates.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            {pickText(lang, { ru: 'Подтверждённые сертификаты', en: 'Verified Certificates', uz: 'Tasdiqlangan sertifikatlar' })}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.certificates.map((cert) => {
              const meta = CERTIFICATE_TYPE_MAP[cert.type];
              return (
                <Card key={cert.publicVerificationId} className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#00E5FF]">{cert.certificateNumber}</span>
                    <Badge tone="success">
                      {pickText(lang, { ru: 'Действителен', en: 'Verified', uz: 'Tasdiqlangan' })}
                    </Badge>
                  </div>
                  <div className="font-display font-bold text-white">
                    {lang === 'ru' ? meta?.labelRu : lang === 'uz' ? meta?.labelUz : meta?.labelEn}
                  </div>
                  <div className="text-xs text-[#B9B5CC]">
                    {cert.hackathonTitle} · {cert.organizerName}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                    <span className="text-[#B9B5CC]">{formatShortDate(cert.issueDate, lang)}</span>
                    <Link to={`/verify/${cert.publicVerificationId}`} className="text-[#00E5FF] hover:underline">
                      {pickText(lang, { ru: 'Проверить →', en: 'Verify →', uz: 'Tekshirish →' })}
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Volunteering */}
      {data.volunteering.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[#00E5A0]" />
            {pickText(lang, { ru: 'Волонтёрский опыт', en: 'Volunteering Experience', uz: 'Volontyorlik tajribasi' })}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.volunteering.map((v, idx) => (
              <Card key={`${v.title}-${idx}`} className="p-5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">{v.title}</div>
                  <div className="text-xs text-[#B9B5CC] mt-0.5">{formatShortDate(v.date, lang)}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-[#00E5A0] tabular-nums">
                    {v.verified ? `${v.hours} ${pickText(lang, { ru: 'ч.', en: 'hrs', uz: 'soat' })}` : '—'}
                  </div>
                  <div className="text-[11px] text-[#B9B5CC]">
                    {v.verified
                      ? pickText(lang, { ru: 'Подтверждено', en: 'Verified', uz: 'Tasdiqlangan' })
                      : pickText(lang, { ru: 'В процессе', en: 'Pending', uz: 'Jarayonda' })}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {data.projects.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            {pickText(lang, { ru: 'Проекты', en: 'Projects', uz: 'Loyihalar' })}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map((p, idx) => (
              <Card key={`${p.title}-${idx}`} className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-white">{p.title}</h3>
                  <span className="font-mono text-xs text-[#00E5FF] tabular-nums">
                    {p.averageScore.toFixed(1)}/100
                  </span>
                </div>
                <p className="text-xs text-[#B9B5CC] line-clamp-2">{p.summary}</p>
                <div className="text-[11px] text-[#B9B5CC]">{p.hackathonTitle}</div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
