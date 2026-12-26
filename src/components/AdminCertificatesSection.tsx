import { useMemo, useState } from 'react';
import { Link } from './RouterLink.tsx';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  RefreshCcw,
  Search,
  ShieldX,
} from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { CERTIFICATE_TYPE_MAP, validateLatinLegalName } from '../lib/certificates.ts';
import type { CertificateRecord } from '../types/hackarena.ts';

export function AdminCertificatesSection() {
  const { certificates, certificateAuditLogs, revokeCertificate, reissueCertificate } = useData();
  const [tab, setTab] = useState<'list' | 'audit'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<CertificateRecord | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [reissueTarget, setReissueTarget] = useState<CertificateRecord | null>(null);
  const [reissueName, setReissueName] = useState('');

  const kpis = useMemo(() => {
    const total = certificates.length;
    const verified = certificates.filter((c) => c.status === 'VERIFIED').length;
    const revoked = certificates.filter((c) => c.status === 'REVOKED').length;
    const replaced = certificates.filter((c) => c.status === 'REPLACED').length;
    return { total, verified, revoked, replaced };
  }, [certificates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.certificateNumber.toLowerCase().includes(q) ||
        c.recipientFullName.toLowerCase().includes(q) ||
        c.organizerName.toLowerCase().includes(q) ||
        c.hackathonTitle.toLowerCase().includes(q)
      );
    });
  }, [certificates, search, statusFilter]);

  const handleRevoke = async () => {
    if (!revokeTarget || revokeReason.trim().length < 3) return;
    const res = await revokeCertificate(revokeTarget.id, revokeReason.trim());
    setFeedback(res.ok ? `Сертификат ${revokeTarget.certificateNumber} отозван.` : `Ошибка: ${res.error}`);
    if (res.ok) {
      setRevokeTarget(null);
      setRevokeReason('');
    }
  };

  const handleReissue = async () => {
    if (!reissueTarget) return;
    const latin = validateLatinLegalName(reissueName);
    if (!latin.ok) {
      setFeedback('Укажите корректное имя латиницей.');
      return;
    }
    const res = await reissueCertificate(reissueTarget.id, { recipientFullName: latin.normalized });
    setFeedback(
      res.ok
        ? `Перевыпущен новый сертификат ${res.data?.certificate.certificateNumber}.`
        : `Ошибка: ${res.error}`,
    );
    if (res.ok) setReissueTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic text-white flex items-center gap-3">
            <Award className="w-7 h-7 text-[#00F0FF]" />
            Реестр сертификатов
          </h2>
          <p className="text-sm text-[#B9B5CC] mt-1">
            Административный контроль подлинности, отзыв, перевыпуск и полный журнал аудита.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase cursor-pointer border ${
              tab === 'list'
                ? 'bg-[#00F0FF]/15 border-[#00F0FF]/50 text-[#00F0FF]'
                : 'bg-white/5 border-white/10 text-[#B9B5CC]'
            }`}
          >
            Сертификаты
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase cursor-pointer border inline-flex items-center gap-1.5 ${
              tab === 'audit'
                ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-white'
                : 'bg-white/5 border-white/10 text-[#B9B5CC]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Аудит ({certificateAuditLogs.length})
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-4">
          <p className="text-xs font-mono text-[#B9B5CC] uppercase">Всего выдано</p>
          <p className="font-mono text-3xl font-bold text-white mt-1">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-[#00E5A0]/30 bg-[#121020] p-4">
          <p className="text-xs font-mono text-[#00E5A0] uppercase">VERIFIED</p>
          <p className="font-mono text-3xl font-bold text-[#00E5A0] mt-1">{kpis.verified}</p>
        </div>
        <div className="rounded-2xl border border-[#FF416C]/30 bg-[#121020] p-4">
          <p className="text-xs font-mono text-[#FF416C] uppercase">REVOKED</p>
          <p className="font-mono text-3xl font-bold text-[#FF416C] mt-1">{kpis.revoked}</p>
        </div>
        <div className="rounded-2xl border border-[#FB923C]/30 bg-[#121020] p-4">
          <p className="text-xs font-mono text-[#FB923C] uppercase">REPLACED</p>
          <p className="font-mono text-3xl font-bold text-[#FB923C] mt-1">{kpis.replaced}</p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-4 py-3 text-sm text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00F0FF]" />
          {feedback}
        </div>
      )}

      {tab === 'list' ? (
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#00F0FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по номеру HA-..., получателю, организатору или хакатону"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
            >
              <option value="ALL">Все статусы</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="REVOKED">REVOKED</option>
              <option value="REPLACED">REPLACED</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-[#B9B5CC] py-6 text-center">Записи не найдены.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#B9B5CC] font-mono uppercase">
                    <th className="py-2.5 pr-4">Номер</th>
                    <th className="py-2.5 pr-4">Получатель</th>
                    <th className="py-2.5 pr-4">Событие / Организатор</th>
                    <th className="py-2.5 pr-4">Тип</th>
                    <th className="py-2.5 pr-4">Статус</th>
                    <th className="py-2.5 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-mono text-[#00F0FF] whitespace-nowrap">
                        {c.certificateNumber}
                      </td>
                      <td className="py-3 pr-4 text-white font-semibold">{c.recipientFullName}</td>
                      <td className="py-3 pr-4 text-[#B9B5CC]">
                        <div className="text-white">{c.hackathonTitle}</div>
                        <div className="text-[11px]">{c.organizerName}</div>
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
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          to={`/verify/${encodeURIComponent(c.publicVerificationId || c.certificateNumber)}`}
                          className="inline-flex items-center p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#00F0FF]"
                          title="Проверить"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <a
                          href={`/api/certificates/${encodeURIComponent(c.publicVerificationId || c.certificateNumber)}/pdf`}
                          className="inline-flex items-center p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#38BDF8]"
                          title="Скачать PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setReissueTarget(c);
                            setReissueName(c.correctionRequest?.requestedName || c.recipientFullName);
                          }}
                          className="inline-flex items-center p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white cursor-pointer"
                          title="Перевыпустить"
                        >
                          <RefreshCcw className="w-3.5 h-3.5" />
                        </button>
                        {c.status === 'VERIFIED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setRevokeTarget(c);
                              setRevokeReason('');
                            }}
                            className="inline-flex items-center p-1.5 rounded-lg bg-[#FF416C]/15 hover:bg-[#FF416C]/30 text-[#FF416C] cursor-pointer"
                            title="Отозвать"
                          >
                            <ShieldX className="w-3.5 h-3.5" />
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
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#121020] p-5 space-y-2">
          {certificateAuditLogs.length === 0 ? (
            <p className="text-sm text-[#B9B5CC] py-6 text-center">Журнал аудита пуст.</p>
          ) : (
            certificateAuditLogs.map((log) => (
              <div
                key={log.id}
                className="py-2.5 border-b border-white/5 flex flex-wrap justify-between gap-2 text-xs font-mono"
              >
                <div className="text-white">
                  <span className="text-[#00F0FF]">{log.action}</span> • {log.certificateNumber} •{' '}
                  <span className="text-[#B9B5CC]">{log.actorEmail}</span>
                  {log.reason && <span className="text-[#FB923C]"> ({log.reason})</span>}
                </div>
                <span className="text-[#B9B5CC]">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      )}

      {revokeTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#FF416C]/40 bg-[#121020] p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Отзыв сертификата</h3>
            <p className="text-xs text-[#B9B5CC]">
              Номер: <span className="font-mono text-white">{revokeTarget.certificateNumber}</span>
            </p>
            <textarea
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              rows={3}
              placeholder="Причина отзыва"
              className="w-full px-3 py-2 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white"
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
                disabled={revokeReason.trim().length < 3}
                onClick={() => void handleRevoke()}
                className="px-4 py-2 rounded-xl bg-[#FF416C] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Отозвать
              </button>
            </div>
          </div>
        </div>
      )}

      {reissueTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#00F0FF]/40 bg-[#121020] p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Перевыпуск сертификата</h3>
            <input
              type="text"
              value={reissueName}
              onChange={(e) => setReissueName(e.target.value)}
              placeholder="Full Name (Latin)"
              className="w-full px-3 py-2.5 rounded-xl bg-[#0D0918] border border-white/15 text-sm text-white"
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
                onClick={() => void handleReissue()}
                className="px-4 py-2 rounded-xl bg-[#00F0FF] text-[#07050F] text-xs font-bold cursor-pointer"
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
