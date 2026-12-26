import { useMemo, useState } from 'react';
import { Link } from './RouterLink.tsx';
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileImage,
  Filter,
  Linkedin,
  PenLine,
  Search,
  Share2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { CertificateDocument, exportCertificatePng } from './CertificateDocument.tsx';
import {
  CERTIFICATE_TYPES,
  CERTIFICATE_TYPE_MAP,
  buildLinkedInAddCertUrl,
  formatCertDateEn,
  validateLatinLegalName,
} from '../lib/certificates.ts';
import type { CertificateRecord } from '../types/hackarena.ts';

export function UserCertificatesSection() {
  const { firebaseUser } = useAuth();
  const {
    certificates,
    systemCapabilities,
    requestCertificateCorrection,
    toggleCertificateInProfile,
  } = useData();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterYear, setFilterYear] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyPngId, setBusyPngId] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [correctionCert, setCorrectionCert] = useState<CertificateRecord | null>(null);
  const [requestedName, setRequestedName] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const myCerts = useMemo(
    () => certificates.filter((c) => c.recipientUserId === firebaseUser?.uid),
    [certificates, firebaseUser?.uid],
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    myCerts.forEach((c) => {
      const y = (c.issueDate || c.issuedAt || '').slice(0, 4);
      if (y) set.add(y);
    });
    return Array.from(set).sort().reverse();
  }, [myCerts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myCerts.filter((c) => {
      if (filterType !== 'ALL' && c.type !== filterType) return false;
      if (filterStatus !== 'ALL' && c.status !== filterStatus) return false;
      if (filterYear !== 'ALL' && !(c.issueDate || c.issuedAt || '').startsWith(filterYear)) {
        return false;
      }
      if (!q) return true;
      return (
        c.certificateNumber.toLowerCase().includes(q) ||
        c.hackathonTitle.toLowerCase().includes(q) ||
        c.recipientFullName.toLowerCase().includes(q)
      );
    });
  }, [myCerts, search, filterType, filterYear, filterStatus]);

  const getVerifyUrl = (c: CertificateRecord) =>
    c.verificationUrl ||
    `${window.location.origin}/verify/${encodeURIComponent(c.publicVerificationId || c.certificateNumber)}`;

  const handleCopyLink = async (c: CertificateRecord) => {
    const url = getVerifyUrl(c);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(c.id);
      showToast('Ссылка на проверку сертификата скопирована');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast(url);
    }
  };

  const handleShare = async (c: CertificateRecord) => {
    const url = getVerifyUrl(c);
    const meta = CERTIFICATE_TYPE_MAP[c.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${meta.labelEn} — ${c.hackathonTitle}`,
          text: `Verify my HackArena certificate (${c.certificateNumber}):`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await handleCopyLink(c);
  };

  const handleExportPng = async (c: CertificateRecord) => {
    setBusyPngId(c.id);
    const ok = await exportCertificatePng(
      {
        certificateNumber: c.certificateNumber,
        recipientFullName: c.recipientFullName,
        type: c.type,
        hackathonTitle: c.hackathonTitle,
        organizerName: c.organizerName,
        organizationLogoUrl: c.organizationLogoUrl,
        projectName: c.projectName,
        recipientRole: c.recipientRole,
        city: c.city,
        country: c.country,
        startDate: c.startDate,
        endDate: c.endDate,
        verifiedDuration: c.verifiedDuration,
        issueDate: c.issueDate,
        authorizedSignatoryName: c.authorizedSignatoryName,
        authorizedSignatoryTitle: c.authorizedSignatoryTitle,
        signatureImageUrl: c.signatureImageUrl,
        verificationUrl: getVerifyUrl(c),
        status: c.status,
      },
      `HackArena-${c.certificateNumber}.png`,
    );
    setBusyPngId(null);
    showToast(ok ? 'PNG (3508×2480 px) успешно сохранён' : 'Не удалось сформировать PNG');
  };

  const handleSubmitCorrection = async () => {
    if (!correctionCert) return;
    setCorrectionError(null);
    const check = validateLatinLegalName(requestedName);
    if (!check.ok) {
      setCorrectionError('Укажите корректное имя и фамилию латиницей (2–100 символов).');
      return;
    }
    setSubmittingCorrection(true);
    const res = await requestCertificateCorrection(
      correctionCert.id,
      check.normalized,
      correctionReason.trim() || 'Latin spelling correction',
    );
    setSubmittingCorrection(false);
    if (!res.ok) {
      setCorrectionError(
        res.error === 'ADMIN_SDK_UNCONFIGURED'
          ? 'Серверная обработка запросов требует настройки FIREBASE_SERVICE_ACCOUNT_JSON.'
          : `Ошибка отправки запроса: ${res.error || 'UNKNOWN'}`,
      );
      return;
    }
    showToast('Запрос на исправление имени отправлен организатору');
    setCorrectionCert(null);
    setRequestedName('');
    setCorrectionReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white flex items-center gap-3">
            <Award className="w-7 h-7 text-[#00F0FF]" />
            Мои сертификаты
          </h2>
          <p className="text-sm text-[#B9B5CC] mt-1">
            Международные электронные сертификаты HackArena (A4 Landscape • Design #03) с проверкой подлинности.
          </p>
        </div>
        <Link
          to="/verify"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#00F0FF]/40 text-[#00F0FF] text-xs font-mono uppercase tracking-wider hover:bg-[#00F0FF]/10 transition-colors shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
          Публичная проверка
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#00E5A0]/40 bg-[#00E5A0]/10 px-4 py-3 text-sm text-[#00E5A0] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {systemCapabilities && !systemCapabilities.adminSdkConfigured && (
        <div className="rounded-xl border border-[#FB923C]/40 bg-[#FB923C]/10 px-4 py-3 text-xs text-[#FB923C]">
          Примечание: для выпуска новых сертификатов, скачивания серверного PDF и отправки запросов на
          исправление на сервере требуется переменная <code className="font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code>.
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-white/10 bg-[#121020] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[#00F0FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по хакатону или номеру HA-..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:border-[#00F0FF]"
          />
        </div>
        <div className="relative">
          <Filter className="w-3.5 h-3.5 text-[#B9B5CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
          >
            <option value="ALL">Все типы</option>
            {CERTIFICATE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.labelRu}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
          >
            <option value="ALL">Все годы</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
          >
            <option value="ALL">Статус</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="REVOKED">REVOKED</option>
            <option value="REPLACED">REPLACED</option>
          </select>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-12 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center">
            <Award className="w-7 h-7 text-[#00F0FF]" />
          </div>
          <h3 className="font-display text-xl font-bold text-white">Пока нет выданных сертификатов</h3>
          <p className="text-sm text-[#B9B5CC] max-w-md mx-auto">
            Сертификаты выдаются организатором только после подтверждённого участия, сдачи проекта или
            победы в хакатоне. За обычную регистрацию аккаунта сертификат не выдаётся.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filtered.map((cert) => {
            const meta = CERTIFICATE_TYPE_MAP[cert.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;
            const verifyUrl = getVerifyUrl(cert);
            const linkedInUrl = buildLinkedInAddCertUrl({
              title: `${meta.labelEn} — ${cert.hackathonTitle}`,
              organizationName: cert.organizerName,
              issueDate: cert.issueDate,
              certificateNumber: cert.certificateNumber,
              verificationUrl: verifyUrl,
            });
            const statusColor =
              cert.status === 'VERIFIED'
                ? 'text-[#00E5A0] border-[#00E5A0]/40 bg-[#00E5A0]/10'
                : cert.status === 'REVOKED'
                  ? 'text-[#FF416C] border-[#FF416C]/40 bg-[#FF416C]/10'
                  : 'text-[#FB923C] border-[#FB923C]/40 bg-[#FB923C]/10';

            return (
              <article
                key={cert.id}
                className="rounded-2xl border border-white/10 bg-[#121020] overflow-hidden flex flex-col hover:border-[#00F0FF]/40 transition-colors"
              >
                {/* Crisp white/blue Design #03 thumbnail */}
                <div className="p-4 bg-[#0D0918] border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewCert(cert)}
                    className="block w-full text-left cursor-pointer group"
                    title="Открыть предпросмотр"
                  >
                    <CertificateDocument
                      data={{
                        certificateNumber: cert.certificateNumber,
                        recipientFullName: cert.recipientFullName,
                        type: cert.type,
                        hackathonTitle: cert.hackathonTitle,
                        organizerName: cert.organizerName,
                        organizationLogoUrl: cert.organizationLogoUrl,
                        projectName: cert.projectName,
                        recipientRole: cert.recipientRole,
                        city: cert.city,
                        country: cert.country,
                        startDate: cert.startDate,
                        endDate: cert.endDate,
                        verifiedDuration: cert.verifiedDuration,
                        issueDate: cert.issueDate,
                        authorizedSignatoryName: cert.authorizedSignatoryName,
                        authorizedSignatoryTitle: cert.authorizedSignatoryTitle,
                        signatureImageUrl: cert.signatureImageUrl,
                        verificationUrl: verifyUrl,
                        status: cert.status,
                      }}
                    />
                  </button>
                </div>

                {/* Card info + 9 actions */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#00F0FF]">{cert.certificateNumber}</span>
                      <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${statusColor}`}>
                        {cert.status}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">{cert.hackathonTitle}</h3>
                    <p className="text-sm text-[#B9B5CC]">
                      {meta.labelRu} • {cert.recipientFullName}
                    </p>
                    <p className="text-xs font-mono text-[#B9B5CC]">
                      Выдан: {formatCertDateEn(cert.issueDate)} • {cert.organizerName}
                    </p>
                    {cert.correctionRequest && (
                      <p className="text-xs text-[#FB923C] font-mono">
                        Запрос исправления: «{cert.correctionRequest.requestedName}» ({cert.correctionRequest.status})
                      </p>
                    )}
                  </div>

                  {/* All 9 actions */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#00F0FF]" />
                      Открыть
                    </button>
                    <a
                      href={`/api/certificates/${encodeURIComponent(cert.publicVerificationId || cert.certificateNumber)}/pdf`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#155EEF]/25 hover:bg-[#155EEF]/40 border border-[#38BDF8]/30 text-white text-xs font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
                      PDF
                    </a>
                    <button
                      type="button"
                      disabled={busyPngId === cert.id}
                      onClick={() => void handleExportPng(cert)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      <FileImage className="w-3.5 h-3.5 text-[#00E5A0]" />
                      {busyPngId === cert.id ? 'Экспорт...' : 'PNG'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyLink(cert)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium cursor-pointer"
                    >
                      {copiedId === cert.id ? (
                        <Check className="w-3.5 h-3.5 text-[#00E5A0]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#B9B5CC]" />
                      )}
                      Ссылка
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare(cert)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
                      Поделиться
                    </button>
                    <a
                      href={linkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium"
                    >
                      <Linkedin className="w-3.5 h-3.5 text-[#38BDF8]" />
                      LinkedIn
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        toggleCertificateInProfile(cert.id);
                        showToast(
                          cert.showInProfile
                            ? 'Сертификат скрыт из витрины профиля'
                            : 'Сертификат добавлен в профиль',
                        );
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer border ${
                        cert.showInProfile
                          ? 'bg-[#00E5A0]/15 border-[#00E5A0]/40 text-[#00E5A0]'
                          : 'bg-white/5 border-transparent hover:bg-white/10 text-white'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {cert.showInProfile ? 'В профиле' : 'В профиль'}
                    </button>
                    <Link
                      to={`/verify/${encodeURIComponent(cert.publicVerificationId || cert.certificateNumber)}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#00F0FF]" />
                      Проверить
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectionCert(cert);
                        setRequestedName(cert.recipientFullName);
                        setCorrectionReason('');
                        setCorrectionError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium cursor-pointer col-span-2 sm:col-span-1"
                    >
                      <PenLine className="w-3.5 h-3.5 text-[#FF008C]" />
                      Исправить имя
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl rounded-2xl border border-white/15 bg-[#121020] p-4 sm:p-6 space-y-4 max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#00F0FF]">{previewCert.certificateNumber}</p>
                <h3 className="font-display text-xl font-bold text-white">{previewCert.hackathonTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <CertificateDocument
              data={{
                certificateNumber: previewCert.certificateNumber,
                recipientFullName: previewCert.recipientFullName,
                type: previewCert.type,
                hackathonTitle: previewCert.hackathonTitle,
                organizerName: previewCert.organizerName,
                organizationLogoUrl: previewCert.organizationLogoUrl,
                projectName: previewCert.projectName,
                recipientRole: previewCert.recipientRole,
                city: previewCert.city,
                country: previewCert.country,
                startDate: previewCert.startDate,
                endDate: previewCert.endDate,
                verifiedDuration: previewCert.verifiedDuration,
                issueDate: previewCert.issueDate,
                authorizedSignatoryName: previewCert.authorizedSignatoryName,
                authorizedSignatoryTitle: previewCert.authorizedSignatoryTitle,
                signatureImageUrl: previewCert.signatureImageUrl,
                verificationUrl: getVerifyUrl(previewCert),
                status: previewCert.status,
              }}
            />
          </div>
        </div>
      )}

      {/* Name Correction Request Modal (NO passport upload!) */}
      {correctionCert && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#121020] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Запрос исправления имени</h3>
              <button
                type="button"
                onClick={() => setCorrectionCert(null)}
                className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#B9B5CC]">
              Укажите правильное написание имени и фамилии латиницей для международного сертификата{' '}
              <span className="font-mono text-white">{correctionCert.certificateNumber}</span>. Загрузка
              паспорта не требуется.
            </p>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC]">Имя и фамилия (Latin)</span>
                <input
                  type="text"
                  value={requestedName}
                  onChange={(e) => setRequestedName(e.target.value)}
                  placeholder="Alisher Karimov"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-white text-sm focus:outline-none focus:border-[#00F0FF]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-mono text-[#B9B5CC]">Причина / комментарий</span>
                <textarea
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  rows={3}
                  placeholder="Уточнение написания фамилии на латинице"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-white text-sm focus:outline-none focus:border-[#00F0FF]"
                />
              </label>
              {correctionError && (
                <p className="text-xs text-[#FF416C]">{correctionError}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectionCert(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-sm text-[#B9B5CC] hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={submittingCorrection}
                onClick={() => void handleSubmitCorrection()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF008C] to-[#8B5CF6] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {submittingCorrection ? 'Отправка...' : 'Отправить запрос'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
