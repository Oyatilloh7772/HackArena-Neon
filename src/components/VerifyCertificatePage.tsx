import { useEffect, useState, type FormEvent } from 'react';
import { Link, useRouter } from './RouterLink.tsx';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
} from 'lucide-react';
import { CertificateDocument } from './CertificateDocument.tsx';
import { CERTIFICATE_TYPE_MAP, formatCertDateEn, formatCertDateRangeEn } from '../lib/certificates.ts';
import type { PublicCertificateVerification } from '../types/hackarena.ts';

export function VerifyCertificatePage({ certificateId }: { certificateId?: string }) {
  const { navigate } = useRouter();

  const [queryInput, setQueryInput] = useState(certificateId || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicCertificateVerification | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(certificateId || '');
    if (!certificateId) {
      setResult(null);
      setErrorCode(null);
      return;
    }

    let active = true;
    setLoading(true);
    setErrorCode(null);

    fetch(`/api/certificates/verify/${encodeURIComponent(certificateId.trim())}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as PublicCertificateVerification & {
          error?: string;
        };
        if (!active) return;
        if (res.status === 503 && body.error === 'ADMIN_SDK_UNCONFIGURED') {
          setErrorCode('ADMIN_SDK_UNCONFIGURED');
          setResult(null);
        } else if (!res.ok || body.status === 'NOT_FOUND') {
          setResult({ status: 'NOT_FOUND' });
        } else {
          setResult(body);
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorCode('NETWORK_ERROR');
        setResult(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [certificateId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = queryInput.trim();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  const typeMeta = result?.type ? CERTIFICATE_TYPE_MAP[result.type] : undefined;

  return (
    <div className="min-h-screen bg-[#07050F] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[#00F0FF]">
            <ShieldCheck className="w-4 h-4" />
            <span>HackArena Verification Registry</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold italic tracking-tight">
            Проверка подлинности{' '}
            <span className="bg-gradient-to-r from-[#00F0FF] via-[#8B5CF6] to-[#FF008C] bg-clip-text text-transparent">
              сертификата
            </span>
          </h1>
          <p className="text-sm sm:text-base text-[#B9B5CC] max-w-2xl mx-auto">
            Введите уникальный номер сертификата (например,{' '}
            <span className="font-mono text-white">HA-2026-A7K9M2PX</span>) или отсканируйте QR-код на
            документе. Вход в аккаунт не требуется. Персональные данные (email, телефон) не раскрываются.
          </p>
        </div>

        {/* Search form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#121020]/90 backdrop-blur-md p-4 sm:p-6 shadow-[0_0_40px_rgba(0,240,255,0.08)]"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#00F0FF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="HA-2026-XXXXXXXX или v_..."
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-[#0D0918] border border-white/15 text-white font-mono text-sm placeholder:text-[#B9B5CC]/50 focus:outline-none focus:border-[#00F0FF] transition-colors"
                aria-label="Certificate ID"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF008C] to-[#8B5CF6] text-white font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer shrink-0"
            >
              Проверить
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Loading state */}
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-[#121020] p-12 flex flex-col items-center gap-3 text-[#B9B5CC]">
            <Loader2 className="w-8 h-8 text-[#00F0FF] animate-spin" />
            <p className="text-sm font-mono">Сверка записи в реестре HackArena...</p>
          </div>
        )}

        {/* Service configuration notice */}
        {!loading && errorCode === 'ADMIN_SDK_UNCONFIGURED' && (
          <div className="rounded-2xl border border-[#FB923C]/40 bg-[#121020] p-6 sm:p-8 flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-[#FB923C] shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white">
                Серверная проверка сертификатов ожидает настройки
              </h2>
              <p className="text-sm text-[#B9B5CC]">
                Для безопасной публичной проверки записей из защищённой базы Firestore без раскрытия личных
                данных на сервере необходимо задать переменную окружения{' '}
                <code className="font-mono text-[#00F0FF]">FIREBASE_SERVICE_ACCOUNT_JSON</code>.
              </p>
            </div>
          </div>
        )}

        {!loading && errorCode === 'NETWORK_ERROR' && (
          <div className="rounded-2xl border border-[#FF416C]/40 bg-[#121020] p-6 flex items-center gap-3 text-[#FF416C]">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span className="text-sm">Не удалось связаться с сервером проверки. Попробуйте ещё раз.</span>
          </div>
        )}

        {/* NOT FOUND */}
        {!loading && result?.status === 'NOT_FOUND' && (
          <div className="rounded-2xl border border-white/15 bg-[#121020] p-8 sm:p-10 text-center space-y-3">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-white/5 border border-white/15 flex items-center justify-center">
              <ShieldX className="w-7 h-7 text-[#B9B5CC]" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">Сертификат не найден</h2>
            <p className="text-sm text-[#B9B5CC] max-w-md mx-auto">
              Запись с идентификатором{' '}
              <span className="font-mono text-white">{certificateId}</span> отсутствует в официальном
              реестре HackArena. Проверьте правильность номера.
            </p>
          </div>
        )}

        {/* VERIFIED / REVOKED / REPLACED */}
        {!loading && result && result.status !== 'NOT_FOUND' && (
          <div className="space-y-6">
            {/* Status banner */}
            <div
              className={`rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                result.status === 'VERIFIED'
                  ? 'border-[#00E5A0]/45 bg-[#00E5A0]/10'
                  : result.status === 'REVOKED'
                    ? 'border-[#FF416C]/50 bg-[#FF416C]/10'
                    : 'border-[#FB923C]/50 bg-[#FB923C]/10'
              }`}
            >
              <div className="flex items-start gap-4">
                {result.status === 'VERIFIED' ? (
                  <CheckCircle2 className="w-8 h-8 text-[#00E5A0] shrink-0" />
                ) : result.status === 'REVOKED' ? (
                  <ShieldX className="w-8 h-8 text-[#FF416C] shrink-0" />
                ) : (
                  <RefreshCcw className="w-8 h-8 text-[#FB923C] shrink-0" />
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`font-mono text-xs uppercase tracking-[0.18em] font-bold ${
                        result.status === 'VERIFIED'
                          ? 'text-[#00E5A0]'
                          : result.status === 'REVOKED'
                            ? 'text-[#FF416C]'
                            : 'text-[#FB923C]'
                      }`}
                    >
                      {result.status === 'VERIFIED'
                        ? 'VERIFIED — ПОДТВЕРЖДЁН'
                        : result.status === 'REVOKED'
                          ? 'REVOKED — ОТОЗВАН'
                          : 'REPLACED — ПЕРЕВЫПУЩЕН'}
                    </span>
                    <span className="font-mono text-xs text-[#B9B5CC]">{result.certificateNumber}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {result.recipientName}
                  </h2>
                  <p className="text-sm text-[#B9B5CC]">
                    {typeMeta?.labelRu || result.typeHeading} • {result.hackathonTitle}
                  </p>
                  {result.status === 'REVOKED' && result.revokedReason && (
                    <p className="text-xs text-[#FF416C] pt-1">
                      Причина отзыва: {result.revokedReason}
                    </p>
                  )}
                  {result.status === 'REPLACED' && result.replacedByPublicId && (
                    <Link
                      to={`/verify/${encodeURIComponent(result.replacedByPublicId)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[#FB923C] hover:underline pt-1"
                    >
                      Перейти к актуальной версии ({result.replacedByCertificateNumber})
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              {result.certificateNumber && (
                <a
                  href={`/api/certificates/${encodeURIComponent(
                    result.publicVerificationId || result.certificateNumber,
                  )}/pdf`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/15 transition-colors shrink-0"
                >
                  <Download className="w-4 h-4 text-[#00F0FF]" />
                  Скачать PDF
                </a>
              )}
            </div>

            {/* Metadata grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC] uppercase">Организатор</span>
                <p className="text-sm font-semibold text-white">{result.organizerName}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC] uppercase inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#00F0FF]" /> Даты события
                </span>
                <p className="text-sm font-semibold text-white">
                  {formatCertDateRangeEn(result.startDate, result.endDate) || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC] uppercase">Дата выдачи</span>
                <p className="text-sm font-semibold text-white">
                  {formatCertDateEn(result.issueDate) || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC] uppercase">Достижение</span>
                <p className="text-sm font-semibold text-white">{result.achievementText || '—'}</p>
              </div>
              {result.projectName && (
                <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                  <span className="text-xs font-mono text-[#B9B5CC] uppercase">Проект</span>
                  <p className="text-sm font-semibold text-white">{result.projectName}</p>
                </div>
              )}
              {(result.city || result.country) && (
                <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                  <span className="text-xs font-mono text-[#B9B5CC] uppercase inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF008C]" /> Локация
                  </span>
                  <p className="text-sm font-semibold text-white">
                    {[result.city, result.country].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}
              {result.authorizedSignatoryName && (
                <div className="rounded-xl border border-white/10 bg-[#121020] p-4 space-y-1">
                  <span className="text-xs font-mono text-[#B9B5CC] uppercase inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-[#00E5A0]" /> Подписант
                  </span>
                  <p className="text-sm font-semibold text-white">{result.authorizedSignatoryName}</p>
                  {result.authorizedSignatoryTitle && (
                    <p className="text-xs text-[#B9B5CC]">{result.authorizedSignatoryTitle}</p>
                  )}
                </div>
              )}
            </div>

            {/* Live crisp Design #03 preview */}
            {result.certificateNumber && result.type && result.hackathonTitle && (
              <div className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#B9B5CC]">
                  Предпросмотр официального документа (A4 Landscape • Design #03)
                </h3>
                <CertificateDocument
                  data={{
                    certificateNumber: result.certificateNumber,
                    recipientFullName: result.recipientName || 'Verified Recipient',
                    type: result.type,
                    hackathonTitle: result.hackathonTitle,
                    organizerName: result.organizerName || 'HackArena',
                    organizationLogoUrl: result.organizationLogoUrl,
                    projectName: result.projectName,
                    recipientRole: result.recipientRole,
                    city: result.city,
                    country: result.country,
                    startDate: result.startDate || '',
                    endDate: result.endDate || '',
                    verifiedDuration: result.verifiedDuration,
                    issueDate: result.issueDate || '',
                    authorizedSignatoryName: result.authorizedSignatoryName || 'Authorized Representative',
                    authorizedSignatoryTitle: result.authorizedSignatoryTitle,
                    verificationUrl:
                      result.verificationUrl ||
                      `${window.location.origin}/verify/${encodeURIComponent(
                        result.publicVerificationId || result.certificateNumber,
                      )}`,
                    status: result.status,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
