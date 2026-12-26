import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  History,
  RefreshCcw,
  Send,
  ShieldX,
  Upload,
  Users,
} from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { CertificateDocument } from './CertificateDocument.tsx';
import {
  CERTIFICATE_REQUIREMENT_LABELS,
  CERTIFICATE_TYPES,
  CERTIFICATE_TYPE_MAP,
  validateLatinLegalName,
} from '../lib/certificates.ts';
import type {
  CertificateRecord,
  CertificateRequirement,
  CertificateType,
} from '../types/hackarena.ts';

const ALL_REQUIREMENTS: CertificateRequirement[] = [
  'CHECKED_IN',
  'PROJECT_SUBMITTED',
  'EVENT_COMPLETED',
  'FINALIST',
  'WINNER',
  'MANUAL_APPROVAL',
];

export function OrganizerCertificatesSection() {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const {
    hackathons,
    registrations,
    submissions,
    certificates,
    certificateAuditLogs,
    systemCapabilities,
    issueCertificate,
    bulkIssueCertificates,
    revokeCertificate,
    reissueCertificate,
  } = useData();

  const myHackathons = useMemo(
    () => (isAdmin ? hackathons : hackathons.filter((h) => h.organizerId === firebaseUser?.uid)),
    [hackathons, firebaseUser?.uid, isAdmin],
  );

  const [selectedHackId, setSelectedHackId] = useState<string>(myHackathons[0]?.id || '');
  const activeHack = useMemo(
    () => myHackathons.find((h) => h.id === selectedHackId) || myHackathons[0] || null,
    [myHackathons, selectedHackId],
  );

  // Template / Issuance Settings
  const [defaultType, setDefaultType] = useState<CertificateType>('PARTICIPATION');
  const [requirements, setRequirements] = useState<CertificateRequirement[]>([
    'CHECKED_IN',
    'PROJECT_SUBMITTED',
    'EVENT_COMPLETED',
  ]);
  const [orgName, setOrgName] = useState(activeHack?.organizerName || profile?.displayName || 'HackArena');
  const [orgLogoUrl, setOrgLogoUrl] = useState('');
  const [signatoryName, setSignatoryName] = useState(profile?.displayName || '');
  const [signatoryTitle, setSignatoryTitle] = useState('Event Organizer');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [signatureConsent, setSignatureConsent] = useState(false);
  const [verifiedDuration, setVerifiedDuration] = useState('48 hours');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [publishRecipientName, setPublishRecipientName] = useState(true);
  const [publishProjectName, setPublishProjectName] = useState(true);

  // Manual issuance helper fields
  const [customRecipientUid, setCustomRecipientUid] = useState('');
  const [customRecipientName, setCustomRecipientName] = useState('');
  const [customProjectName, setCustomProjectName] = useState('');
  const [manualOverride, setManualOverride] = useState(false);

  // Action feedback
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<CertificateRecord | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [reissueTarget, setReissueTarget] = useState<CertificateRecord | null>(null);
  const [reissueName, setReissueName] = useState('');

  const handleToggleReq = (req: CertificateRequirement) => {
    setRequirements((prev) =>
      prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req],
    );
  };

  const handleImageFile = (e: ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 180_000) {
      setFeedback({ type: 'err', text: 'Файл изображения должен быть меньше 180 КБ.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const hackRegs = useMemo(
    () =>
      activeHack
        ? registrations.filter((r) => r.hackathonId === activeHack.id && r.status !== 'CANCELLED')
        : [],
    [registrations, activeHack],
  );

  const hackCerts = useMemo(
    () => (activeHack ? certificates.filter((c) => c.hackathonId === activeHack.id) : []),
    [certificates, activeHack],
  );

  const hackLogs = useMemo(
    () => (activeHack ? certificateAuditLogs.filter((l) => l.hackathonId === activeHack.id) : []),
    [certificateAuditLogs, activeHack],
  );

  const handleIssueOne = async (params: {
    userId: string;
    fullName: string;
    projectName?: string;
    type?: CertificateType;
    manual?: boolean;
  }) => {
    if (!activeHack) return;
    const latin = validateLatinLegalName(params.fullName);
    if (!latin.ok) {
      setFeedback({ type: 'err', text: 'Имя получателя должно быть написано латиницей (2–100 символов).' });
      return;
    }
    if (!signatoryName.trim()) {
      setFeedback({ type: 'err', text: 'Укажите ФИО подписанта.' });
      return;
    }
    if (signatureDataUrl && !signatureConsent) {
      setFeedback({
        type: 'err',
        text: 'Подтвердите согласие на использование загруженного изображения подписи.',
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await issueCertificate({
      hackathonId: activeHack.id,
      recipientUserId: params.userId,
      recipientFullName: latin.normalized,
      projectName: params.projectName,
      type: params.type || defaultType,
      authorizedSignatoryName: signatoryName.trim(),
      authorizedSignatoryTitle: signatoryTitle.trim() || 'Event Organizer',
      organizationName: orgName.trim() || activeHack.organizerName,
      organizationLogoUrl: orgLogoUrl.trim() || undefined,
      signatureImageUrl: signatureDataUrl || undefined,
      verifiedDuration: verifiedDuration.trim() || undefined,
      issueDate,
      publishRecipientName,
      publishProjectName,
      manualApproval: Boolean(params.manual),
      requirements,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({
        type: 'err',
        text:
          res.error === 'ADMIN_SDK_UNCONFIGURED'
            ? 'Требуется переменная FIREBASE_SERVICE_ACCOUNT_JSON на сервере.'
            : res.error === 'ELIGIBILITY_NOT_MET'
              ? 'Участник не соответствует условиям выдачи сертификата (нельзя выдавать только за регистрацию).'
              : res.error === 'DUPLICATE_CERTIFICATE'
                ? 'Участнику уже выдан действующий сертификат этого типа.'
                : `Ошибка выдачи: ${res.error || 'UNKNOWN'}`,
      });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `Сертификат ${res.data?.certificate.certificateNumber} успешно выдан (${latin.normalized})!`,
    });
  };

  const handleBulkIssue = async () => {
    if (!activeHack || hackRegs.length === 0) return;
    if (!signatoryName.trim()) {
      setFeedback({ type: 'err', text: 'Укажите ФИО подписанта перед массовым выпуском.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const recipients = hackRegs
      .map((r) => {
        const sub = submissions.find((s) => s.hackathonId === activeHack.id && s.authorId === r.userId);
        const nameCandidate = (r.legalNameLatin || r.userName || '').trim();
        return {
          hackathonId: activeHack.id,
          recipientUserId: r.userId,
          recipientFullName: nameCandidate,
          projectName: sub?.title,
          type: defaultType,
          authorizedSignatoryName: signatoryName.trim(),
          authorizedSignatoryTitle: signatoryTitle.trim() || 'Event Organizer',
          organizationName: orgName.trim() || activeHack.organizerName,
          organizationLogoUrl: orgLogoUrl.trim() || undefined,
          signatureImageUrl: signatureDataUrl && signatureConsent ? signatureDataUrl : undefined,
          verifiedDuration: verifiedDuration.trim() || undefined,
          issueDate,
          publishRecipientName,
          publishProjectName,
          manualApproval: manualOverride,
          requirements,
        };
      })
      .filter((item) => validateLatinLegalName(item.recipientFullName).ok);

    if (recipients.length === 0) {
      setBusy(false);
      setFeedback({ type: 'err', text: 'Нет участников с корректным именем латиницей.' });
      return;
    }

    const res = await bulkIssueCertificates(recipients);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: `Ошибка массового выпуска: ${res.error || 'UNKNOWN'}` });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `Выпущено: ${res.data?.issuedCount ?? 0}, пропущено: ${res.data?.skipped?.length ?? 0}.`,
    });
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget || revokeReason.trim().length < 3) return;
    setBusy(true);
    const res = await revokeCertificate(revokeTarget.id, revokeReason.trim());
    setBusy(false);
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Сертификат ${revokeTarget.certificateNumber} отозван.` });
      setRevokeTarget(null);
      setRevokeReason('');
    } else {
      setFeedback({ type: 'err', text: `Ошибка отзыва: ${res.error || 'UNKNOWN'}` });
    }
  };

  const handleConfirmReissue = async () => {
    if (!reissueTarget) return;
    const latin = validateLatinLegalName(reissueName);
    if (!latin.ok) {
      setFeedback({ type: 'err', text: 'Введите корректное имя латиницей.' });
      return;
    }
    setBusy(true);
    const res = await reissueCertificate(reissueTarget.id, { recipientFullName: latin.normalized });
    setBusy(false);
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `Перевыпущен: ${res.data?.certificate.certificateNumber} (старый помечен REPLACED).`,
      });
      setReissueTarget(null);
    } else {
      setFeedback({ type: 'err', text: `Ошибка перевыпуска: ${res.error || 'UNKNOWN'}` });
    }
  };

  if (myHackathons.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#121020] p-10 text-center space-y-2">
        <Award className="w-8 h-8 text-[#00F0FF] mx-auto" />
        <h3 className="font-display text-xl font-bold text-white">Сначала создайте хакатон</h3>
        <p className="text-sm text-[#B9B5CC]">
          Настройка и выпуск международных сертификатов доступны для ваших мероприятий.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white flex items-center gap-3">
            <Award className="w-7 h-7 text-[#FF008C]" />
            Сертификаты мероприятия
          </h2>
          <p className="text-sm text-[#B9B5CC] mt-1">
            Официальный международный шаблон Design #03 (A4 Landscape, английский язык, реальный QR-код).
          </p>
        </div>
        <select
          value={activeHack?.id || ''}
          onChange={(e) => {
            setSelectedHackId(e.target.value);
            const h = myHackathons.find((x) => x.id === e.target.value);
            if (h) setOrgName(h.organizerName);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
        >
          {myHackathons.map((h) => (
            <option key={h.id} value={h.id}>
              {h.title}
            </option>
          ))}
        </select>
      </div>

      {systemCapabilities && !systemCapabilities.adminSdkConfigured && (
        <div className="rounded-xl border border-[#FB923C]/40 bg-[#FB923C]/10 p-4 flex items-start gap-3 text-xs text-[#FB923C]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Для выпуска, массовой генерации, отзыва и перевыпуска сертификатов задайте переменную{' '}
            <code className="font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code> на сервере (Render / Node.js).
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-[#00E5A0]/40 bg-[#00E5A0]/10 text-[#00E5A0]'
              : 'border-[#FF416C]/40 bg-[#FF416C]/10 text-[#FF416C]'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {feedback.text}
        </div>
      )}

      {/* Settings + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-white">Настройки выпуска</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Тип сертификата (11 видов)</span>
              <select
                value={defaultType}
                onChange={(e) => setDefaultType(e.target.value as CertificateType)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.labelRu}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Дата выдачи</span>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Организация</span>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Длительность (optional)</span>
              <input
                type="text"
                value={verifiedDuration}
                onChange={(e) => setVerifiedDuration(e.target.value)}
                placeholder="48 hours"
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Подписант (Latin ФИО)</span>
              <input
                type="text"
                value={signatoryName}
                onChange={(e) => setSignatoryName(e.target.value)}
                placeholder="Azizbek Rakhimov"
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Должность подписанта</span>
              <input
                type="text"
                value={signatoryTitle}
                onChange={(e) => setSignatoryTitle(e.target.value)}
                placeholder="Program Director"
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Логотип организатора (URL или файл)</span>
              <input
                type="url"
                value={orgLogoUrl}
                onChange={(e) => setOrgLogoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-[#0D0918] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-mono text-[#B9B5CC]">Подпись (PNG/JPG до 180 КБ)</span>
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0D0918] border border-dashed border-white/20 text-xs text-[#B9B5CC] cursor-pointer hover:border-[#00F0FF]">
                <Upload className="w-3.5 h-3.5 text-[#00F0FF]" />
                {signatureDataUrl ? 'Подпись загружена' : 'Загрузить файл'}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => handleImageFile(e, setSignatureDataUrl)}
                />
              </label>
            </label>
          </div>

          {signatureDataUrl && (
            <label className="flex items-start gap-2 text-xs text-[#B9B5CC] cursor-pointer">
              <input
                type="checkbox"
                checked={signatureConsent}
                onChange={(e) => setSignatureConsent(e.target.checked)}
                className="mt-0.5 accent-[#00F0FF]"
              />
              <span>Подтверждаю полномочия и согласие на использование этой подписи в сертификатах.</span>
            </label>
          )}

          <div className="space-y-2 pt-2 border-t border-white/10">
            <span className="text-xs font-mono text-[#B9B5CC] uppercase">
              Условия выдачи (обычная регистрация НЕ даёт права на сертификат)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_REQUIREMENTS.map((req) => (
                <label
                  key={req}
                  className="flex items-center gap-2 text-xs text-white bg-[#0D0918] border border-white/10 rounded-lg px-3 py-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={requirements.includes(req)}
                    onChange={() => handleToggleReq(req)}
                    className="accent-[#00F0FF]"
                  />
                  <span>{CERTIFICATE_REQUIREMENT_LABELS[req].ru}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-[#B9B5CC] pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publishRecipientName}
                onChange={(e) => setPublishRecipientName(e.target.checked)}
                className="accent-[#00F0FF]"
              />
              Показывать имя на /verify
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publishProjectName}
                onChange={(e) => setPublishProjectName(e.target.checked)}
                className="accent-[#00F0FF]"
              />
              Показывать проект на /verify
            </label>
          </div>
        </div>

        {/* Live Design #03 Preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#00F0FF]">
              Живой предпросмотр — Design #03
            </span>
            <span className="text-[11px] font-mono text-[#B9B5CC]">A4 Landscape (297 × 210 мм)</span>
          </div>
          {activeHack && (
            <CertificateDocument
              data={{
                certificateNumber: 'HA-PREVIEW-ID',
                recipientFullName: customRecipientName.trim() || 'Recipient Legal Name',
                type: defaultType,
                hackathonTitle: activeHack.title,
                organizerName: orgName.trim() || activeHack.organizerName,
                organizationLogoUrl: orgLogoUrl.trim() || undefined,
                projectName: customProjectName.trim() || undefined,
                recipientRole: CERTIFICATE_TYPE_MAP[defaultType].defaultRole,
                city: activeHack.city || activeHack.location,
                country: activeHack.country,
                startDate: activeHack.startDate,
                endDate: activeHack.endDate,
                verifiedDuration: verifiedDuration.trim() || undefined,
                issueDate,
                authorizedSignatoryName: signatoryName.trim() || 'Authorized Signatory',
                authorizedSignatoryTitle: signatoryTitle.trim() || 'Event Organizer',
                signatureImageUrl: signatureDataUrl || undefined,
                verificationUrl: `${window.location.origin}/verify/HA-PREVIEW-ID`,
              }}
            />
          )}

          {/* Individual issue form */}
          <div className="rounded-2xl border border-white/10 bg-[#121020] p-4 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-[#00F0FF]" />
              Выдать индивидуально
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={customRecipientUid}
                onChange={(e) => setCustomRecipientUid(e.target.value)}
                placeholder="Firebase UID"
                className="px-3 py-2 rounded-lg bg-[#0D0918] border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
              />
              <input
                type="text"
                value={customRecipientName}
                onChange={(e) => setCustomRecipientName(e.target.value)}
                placeholder="Full Name (Latin)"
                className="px-3 py-2 rounded-lg bg-[#0D0918] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              />
              <input
                type="text"
                value={customProjectName}
                onChange={(e) => setCustomProjectName(e.target.value)}
                placeholder="Project (optional)"
                className="px-3 py-2 rounded-lg bg-[#0D0918] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#B9B5CC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualOverride}
                  onChange={(e) => setManualOverride(e.target.checked)}
                  className="accent-[#FF008C]"
                />
                Ручное подтверждение организатором
              </label>
              <button
                type="button"
                disabled={busy || !customRecipientUid.trim()}
                onClick={() =>
                  void handleIssueOne({
                    userId: customRecipientUid.trim(),
                    fullName: customRecipientName,
                    projectName: customProjectName || undefined,
                    manual: manualOverride,
                  })
                }
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF008C] to-[#8B5CF6] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Выдать сертификат
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Registered participants table + Bulk issue */}
      <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00F0FF]" />
            Участники мероприятия ({hackRegs.length})
          </h3>
          <button
            type="button"
            disabled={busy || hackRegs.length === 0}
            onClick={() => void handleBulkIssue()}
            className="px-4 py-2 rounded-xl border border-[#00F0FF]/45 bg-[#00F0FF]/10 text-[#00F0FF] text-xs font-mono uppercase tracking-wider hover:bg-[#00F0FF]/20 cursor-pointer disabled:opacity-40"
          >
            Массовый выпуск (для подходящих)
          </button>
        </div>

        {hackRegs.length === 0 ? (
          <p className="text-sm text-[#B9B5CC]">Нет подтверждённых регистраций для выбранного хакатона.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#B9B5CC] font-mono uppercase">
                  <th className="py-2.5 pr-4">Участник</th>
                  <th className="py-2.5 pr-4">Статус</th>
                  <th className="py-2.5 pr-4">Check-in</th>
                  <th className="py-2.5 pr-4">Проект</th>
                  <th className="py-2.5 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {hackRegs.map((r) => {
                  const sub = submissions.find(
                    (s) => s.hackathonId === activeHack?.id && s.authorId === r.userId,
                  );
                  return (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 text-white">
                        <div className="font-semibold">{r.legalNameLatin || r.userName}</div>
                        <div className="text-[11px] font-mono text-[#B9B5CC]">{r.userId}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[#B9B5CC]">{r.status}</td>
                      <td className="py-3 pr-4">
                        <span className={r.checkedIn ? 'text-[#00E5A0] font-mono' : 'text-[#B9B5CC] font-mono'}>
                          {r.checkedIn ? 'Да' : 'Нет'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[#B9B5CC]">
                        {sub ? `${sub.title} (${sub.status})` : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleIssueOne({
                              userId: r.userId,
                              fullName: r.legalNameLatin || r.userName,
                              projectName: sub?.title,
                              manual: manualOverride,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#155EEF]/30 border border-[#38BDF8]/40 text-white hover:bg-[#155EEF]/50 cursor-pointer disabled:opacity-40"
                        >
                          Выдать
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issued Certificates List */}
      <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-4">
        <h3 className="font-display text-lg font-bold text-white">
          Выданные сертификаты ({hackCerts.length})
        </h3>
        {hackCerts.length === 0 ? (
          <p className="text-sm text-[#B9B5CC]">Для этого мероприятия сертификаты ещё не выдавались.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#B9B5CC] font-mono uppercase">
                  <th className="py-2.5 pr-4">Номер</th>
                  <th className="py-2.5 pr-4">Получатель</th>
                  <th className="py-2.5 pr-4">Тип</th>
                  <th className="py-2.5 pr-4">Статус</th>
                  <th className="py-2.5 text-right">Управление</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {hackCerts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-mono text-[#00F0FF]">{c.certificateNumber}</td>
                    <td className="py-3 pr-4 text-white">
                      {c.recipientFullName}
                      {c.correctionRequest?.status === 'PENDING' && (
                        <div className="text-[11px] text-[#FB923C]">
                          Запрос: {c.correctionRequest.requestedName}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-[#B9B5CC]">
                      {CERTIFICATE_TYPE_MAP[c.type]?.labelRu || c.type}
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      <span
                        className={
                          c.status === 'VERIFIED'
                            ? 'text-[#00E5A0]'
                            : c.status === 'REVOKED'
                              ? 'text-[#FF416C]'
                              : 'text-[#FB923C]'
                        }
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setReissueTarget(c);
                          setReissueName(c.correctionRequest?.requestedName || c.recipientFullName);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white cursor-pointer"
                      >
                        <RefreshCcw className="w-3 h-3 text-[#00F0FF]" />
                        Перевыпуск
                      </button>
                      {c.status === 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRevokeTarget(c);
                            setRevokeReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF416C]/15 hover:bg-[#FF416C]/25 text-[#FF416C] cursor-pointer"
                        >
                          <ShieldX className="w-3 h-3" />
                          Отозвать
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit History */}
      {hackLogs.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-3">
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#8B5CF6]" />
            Журнал выпуска и изменений
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {hackLogs.map((l) => (
              <div key={l.id} className="text-xs font-mono flex flex-wrap justify-between gap-2 py-2 border-b border-white/5">
                <span className="text-white">
                  <span className="text-[#00F0FF]">{l.action}</span> • {l.certificateNumber} — {l.actorEmail}
                  {l.reason ? ` (${l.reason})` : ''}
                </span>
                <span className="text-[#B9B5CC]">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revoke Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#FF416C]/40 bg-[#121020] p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Отзыв сертификата</h3>
            <p className="text-xs text-[#B9B5CC]">
              Сертификат <span className="font-mono text-white">{revokeTarget.certificateNumber}</span> будет
              помечен как <span className="text-[#FF416C] font-mono">REVOKED</span> на публичной странице проверки.
            </p>
            <textarea
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              rows={3}
              placeholder="Укажите причину отзыва (минимум 3 символа)"
              className="w-full px-3 py-2 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#FF416C]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs text-[#B9B5CC] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={busy || revokeReason.trim().length < 3}
                onClick={() => void handleConfirmRevoke()}
                className="px-4 py-2 rounded-xl bg-[#FF416C] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Подтвердить отзыв
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reissue Modal */}
      {reissueTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#00F0FF]/40 bg-[#121020] p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Перевыпуск сертификата</h3>
            <p className="text-xs text-[#B9B5CC]">
              Будет создан новый сертификат с новым номером, а старый ({reissueTarget.certificateNumber})
              получит статус <span className="text-[#FB923C] font-mono">REPLACED</span> со ссылкой на актуальный.
            </p>
            <input
              type="text"
              value={reissueName}
              onChange={(e) => setReissueName(e.target.value)}
              placeholder="Имя и фамилия латиницей"
              className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReissueTarget(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs text-[#B9B5CC] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmReissue()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#155EEF] text-[#07050F] text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                Перевыпустить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
