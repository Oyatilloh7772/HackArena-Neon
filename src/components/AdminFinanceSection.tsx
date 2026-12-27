import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, ScrollText, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, DataTable, EmptyState, Input, Modal, Select, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { formatMoney, type CurrencyCode } from '../lib/pricing.ts';
import {
  buildFinanceTimeSeries,
  getPayoutStatusLabel,
  getPayoutStatusTone,
  type FinanceMode,
  type FinancePeriod,
} from '../lib/finance.ts';
import { downloadCsvFile, formatShortDate, pickText } from '../lib/i18nHelpers.ts';
import type { PayoutItem } from '../types/hackarena.ts';

export function AdminFinanceSection() {
  const { t, lang } = useI18n();
  const {
    payments,
    payouts,
    financialLedger,
    systemCapabilities,
    settings,
    updatePayoutStatus,
    updatePayoutStatusAtomic,
  } = useData();
  const { showToast } = useToast();

  const [currency, setCurrency] = useState<CurrencyCode>('UZS');
  const [mode, setMode] = useState<FinanceMode>('TEST');
  const [period, setPeriod] = useState<FinancePeriod>('month');
  const [activePayout, setActivePayout] = useState<PayoutItem | null>(null);
  const [actionKind, setActionKind] = useState<'PAID' | 'REJECTED' | null>(null);
  const [txNumber, setTxNumber] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const scopedPayments = useMemo(
    () =>
      payments.filter(
        (p) => p.currency === currency && (p.mode === 'LIVE' ? 'LIVE' : 'TEST') === mode,
      ),
    [payments, currency, mode],
  );
  const scopedPayouts = useMemo(
    () =>
      payouts.filter(
        (po) => po.currency === currency && (po.mode === 'LIVE' ? 'LIVE' : 'TEST') === mode,
      ),
    [payouts, currency, mode],
  );

  const totals = useMemo(() => {
    const succeeded = scopedPayments.filter((p) => p.status === 'SUCCEEDED');
    const refunded = scopedPayments.filter(
      (p) => p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED',
    );
    const gross = succeeded.reduce((s, p) => s + p.grossMinor, 0);
    const fee = succeeded.reduce((s, p) => s + p.commissionMinor, 0);
    const netEarned = succeeded.reduce((s, p) => s + p.netMinor, 0);
    const paidOut = scopedPayouts
      .filter((po) => po.status === 'PAID')
      .reduce((s, po) => s + po.amountMinor, 0);
    const obligations = Math.max(0, netEarned - paidOut);
    return {
      gross,
      fee,
      obligations,
      succeededCount: succeeded.length,
      refundedCount: refunded.length,
    };
  }, [scopedPayments, scopedPayouts]);

  const series = useMemo(
    () => buildFinanceTimeSeries(payments, period, currency, mode),
    [payments, period, currency, mode],
  );

  const commissionPct = systemCapabilities?.commissionPct ?? settings.commissionPct ?? 4;

  const handleTransition = async (po: PayoutItem, status: 'APPROVED' | 'PROCESSING' | 'PAID' | 'REJECTED', extra?: { transactionNumber?: string; rejectionReason?: string }) => {
    setBusy(true);
    try {
      if (systemCapabilities?.adminSdkConfigured) {
        const res = await updatePayoutStatusAtomic(po.id, { status, ...extra });
        if (!res.ok) {
          showToast(`Ошибка: ${res.error}`, 'error');
          return;
        }
      } else {
        await updatePayoutStatus(po.id, status);
      }
      showToast(
        pickText(lang, {
          ru: `Статус выплаты обновлён: ${getPayoutStatusLabel(status, lang)}.`,
          en: `Payout status updated: ${getPayoutStatusLabel(status, lang)}.`,
          uz: `Holat yangilandi: ${getPayoutStatusLabel(status, lang)}.`,
        }),
        'success',
      );
      setActivePayout(null);
      setActionKind(null);
      setTxNumber('');
      setRejectReason('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, {
              ru: 'Финансовая панель суперадмина',
              en: 'Platform Financial Control',
              uz: 'Platforma moliyaviy boshqaruvi',
            })}
          </h1>
          <p className="text-xs text-[#B9B5CC]">
            {pickText(lang, {
              ru: `Стандартная комиссия: ${commissionPct}% (бесплатные и волонтёрские — 0%). Режим платежей: ${systemCapabilities?.paymentMode?.toUpperCase() || 'TEST'}.`,
              en: `Standard commission: ${commissionPct}% (free & volunteering — 0%). Payment mode: ${systemCapabilities?.paymentMode?.toUpperCase() || 'TEST'}.`,
              uz: `Standart komissiya: ${commissionPct}% (bepul va volontyorlik — 0%). To‘lov rejimi: ${systemCapabilities?.paymentMode?.toUpperCase() || 'TEST'}.`,
            })}
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsvFile(`hackarena-admin-report-${mode.toLowerCase()}-${currency}.csv`, [
              ['Type', 'ID', 'Organizer', 'Currency', 'AmountMinor', 'Status', 'Date'],
              ...scopedPayments.map((p) => [
                'PAYMENT',
                p.invoiceNumber,
                p.organizerId || '',
                p.currency,
                String(p.grossMinor),
                p.status,
                p.createdAt,
              ]),
              ...scopedPayouts.map((po) => [
                'PAYOUT',
                po.reference,
                po.organizerName,
                po.currency,
                String(po.amountMinor),
                po.status,
                po.createdAt,
              ]),
            ])
          }
        >
          <Download className="w-3.5 h-3.5" />
          {pickText(lang, { ru: 'Финансовый отчёт CSV', en: 'Export Report CSV', uz: 'Hisobot CSV' })}
        </Button>
      </div>

      {/* Mode & Currency Switch */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 bg-[#101020] border border-white/10 rounded-lg p-1 w-48">
          {(['TEST', 'LIVE'] as FinanceMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === m ? (m === 'LIVE' ? 'bg-[#00E5A0] text-[#070710]' : 'bg-[#794BFF] text-white') : 'text-[#B9B5CC]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="w-32">
          <Select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
            <option value="UZS">UZS</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </Select>
        </div>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: pickText(lang, { ru: 'Общий оборот', en: 'Platform Turnover', uz: 'Umumiy aylanma' }), value: formatMoney(totals.gross, currency), tone: 'text-[#00E5FF]' },
          { label: pickText(lang, { ru: `Заработок HackArena (${commissionPct}%)`, en: `HackArena Revenue (${commissionPct}%)`, uz: `HackArena daromadi (${commissionPct}%)` }), value: formatMoney(totals.fee, currency), tone: 'text-[#FF008A]' },
          { label: pickText(lang, { ru: 'Обязательства организаторам', en: 'Organizer Liabilities', uz: 'Tashkilotchilar qarzi' }), value: formatMoney(totals.obligations, currency), tone: 'text-[#00E5A0]' },
          { label: pickText(lang, { ru: 'Успешных платежей', en: 'Successful Payments', uz: 'Muvaffaqiyatli' }), value: String(totals.succeededCount), tone: 'text-white' },
          { label: pickText(lang, { ru: 'Возвратов', en: 'Refunds', uz: 'Qaytarishlar' }), value: String(totals.refundedCount), tone: 'text-[#FF416C]' },
        ].map((k) => (
          <Card key={k.label} className="p-5">
            <div className="text-xs text-[#B9B5CC]">{k.label}</div>
            <div className={`font-mono text-xl font-bold mt-1.5 tabular-nums ${k.tone}`}>{k.value}</div>
          </Card>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-white">
            {pickText(lang, { ru: 'Оборот и комиссия', en: 'Turnover & Commission', uz: 'Aylanma va komissiya' })}
          </h2>
          <div className="flex items-center gap-1 bg-[#070710] border border-white/10 rounded-lg p-1">
            {(['day', 'week', 'month', 'year'] as FinancePeriod[]).map((per) => (
              <button
                key={per}
                type="button"
                onClick={() => setPeriod(per)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  period === per ? 'bg-[#00E5FF] text-[#070710]' : 'text-[#B9B5CC] hover:text-white'
                }`}
              >
                {per === 'day'
                  ? pickText(lang, { ru: 'День', en: 'Day', uz: 'Kun' })
                  : per === 'week'
                    ? pickText(lang, { ru: 'Неделя', en: 'Week', uz: 'Hafta' })
                    : per === 'month'
                      ? pickText(lang, { ru: 'Месяц', en: 'Month', uz: 'Oy' })
                      : pickText(lang, { ru: 'Год', en: 'Year', uz: 'Yil' })}
              </button>
            ))}
          </div>
        </div>
        {series.length === 0 ? (
          <EmptyState
            title={pickText(lang, { ru: 'Данных за выбранный период нет', en: 'No financial data yet', uz: "Ma’lumot yo‘q" })}
            description={pickText(lang, { ru: 'Отображаются только реальные записи из Firestore.', en: 'Live Firestore records only.', uz: 'Faqat haqiqiy yozuvlar.' })}
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(121,75,255,0.18)" vertical={false} />
                <XAxis dataKey="bucket" stroke="#B9B5CC" fontSize={12} />
                <YAxis stroke="#B9B5CC" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101020',
                    borderColor: 'rgba(0,229,255,0.35)',
                    color: '#FFFFFF',
                    borderRadius: '10px',
                  }}
                />
                <Area type="monotone" dataKey="gross" stroke="#00E5FF" fill="rgba(0,229,255,0.16)" strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="commission" stroke="#FF008A" fill="rgba(255,0,138,0.18)" strokeWidth={2} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Payout Requests Queue */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#00E5A0]" />
          {pickText(lang, { ru: 'Заявки на выплаты', en: 'Payout Requests', uz: "To‘lov so‘rovlari" })}
        </h2>
        <DataTable
          rows={scopedPayouts}
          emptyTitle={pickText(lang, { ru: 'Активных заявок нет', en: 'No payout requests', uz: "So‘rovlar yo‘q" })}
          columns={[
            { key: 'org', header: pickText(lang, { ru: 'Организатор', en: 'Organizer', uz: 'Tashkilotchi' }), render: (po) => <div><div className="font-semibold text-white">{po.organizerName}</div><div className="text-[11px] font-mono text-[#B9B5CC]">{po.reference}</div></div> },
            { key: 'method', header: pickText(lang, { ru: 'Метод', en: 'Method', uz: 'Usul' }), render: (po) => <span className="text-xs text-[#B9B5CC]">{po.method}</span> },
            { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (po) => <span className="font-mono font-bold text-white">{formatMoney(po.amountMinor, po.currency)}</span> },
            { key: 'status', header: t.common.status, render: (po) => <Badge tone={getPayoutStatusTone(po.status)}>{getPayoutStatusLabel(po.status, lang)}</Badge> },
            {
              key: 'actions',
              header: t.common.actions,
              align: 'right',
              render: (po) => (
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {po.status === 'PENDING' && (
                    <Button size="sm" variant="outline" loading={busy} onClick={() => void handleTransition(po, 'APPROVED')}>
                      {pickText(lang, { ru: 'Одобрить', en: 'Approve', uz: 'Tasdiqlash' })}
                    </Button>
                  )}
                  {(po.status === 'APPROVED' || po.status === 'PROCESSING') && (
                    <Button size="sm" variant="secondary" onClick={() => { setActivePayout(po); setActionKind('PAID'); }}>
                      {pickText(lang, { ru: 'Подтвердить перевод', en: 'Confirm Paid', uz: "To‘landi" })}
                    </Button>
                  )}
                  {(po.status === 'PENDING' || po.status === 'APPROVED' || po.status === 'PROCESSING') && (
                    <Button size="sm" variant="danger" onClick={() => { setActivePayout(po); setActionKind('REJECTED'); }}>
                      {pickText(lang, { ru: 'Отклонить', en: 'Reject', uz: 'Rad' })}
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Financial Ledger Audit Log */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-[#00E5FF]" />
          {pickText(lang, { ru: 'Финансовый журнал изменений', en: 'Financial Audit Ledger', uz: 'Moliyaviy audit jurnali' })}
        </h2>
        {financialLedger.length === 0 ? (
          <EmptyState
            title={pickText(lang, { ru: 'Финансовый журнал пуст', en: 'Ledger is empty', uz: 'Jurnal bo‘sh' })}
            description={pickText(lang, {
              ru: 'Записи создаются автоматически сервером при операциях с платежами и выплатами.',
              en: 'Entries are appended automatically by the server for payment and payout mutations.',
              uz: "Yozuvlar server tomonidan to‘lov va yechib olish amallarida avtomatik qo‘shiladi.",
            })}
          />
        ) : (
          <Card className="divide-y divide-white/5 text-xs">
            {financialLedger.slice(0, 30).map((entry) => (
              <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-mono text-[#00E5FF]">
                    {entry.eventType} · {entry.mode}
                  </div>
                  <div className="text-white">{entry.details}</div>
                  <div className="text-[#B9B5CC]">
                    {entry.actorEmail} · {formatMoney(entry.amountMinor, entry.currency)}
                  </div>
                </div>
                <div className="font-mono text-[#B9B5CC]/70 shrink-0">
                  {formatShortDate(entry.createdAt, lang)}
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>

      {/* Action Modal (Confirm Paid / Reject with Reason) */}
      <Modal
        open={Boolean(activePayout && actionKind)}
        onClose={() => { setActivePayout(null); setActionKind(null); }}
        title={
          actionKind === 'PAID'
            ? pickText(lang, { ru: 'Подтвердить фактический перевод', en: 'Confirm Payout Transfer', uz: "O‘tkazmani tasdiqlash" })
            : pickText(lang, { ru: 'Отклонить заявку на выплату', en: 'Reject Payout Request', uz: 'So‘rovni rad etish' })
        }
      >
        {activePayout && actionKind && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (actionKind === 'PAID') {
                if (!txNumber.trim()) return;
                await handleTransition(activePayout, 'PAID', { transactionNumber: txNumber.trim() });
              } else {
                if (!rejectReason.trim()) return;
                await handleTransition(activePayout, 'REJECTED', { rejectionReason: rejectReason.trim() });
              }
            }}
          >
            <div className="rounded-lg bg-[#070710] border border-white/10 p-3 text-xs text-[#B9B5CC] space-y-1">
              <div className="text-white font-semibold">{activePayout.organizerName}</div>
              <div>{activePayout.reference} · {formatMoney(activePayout.amountMinor, activePayout.currency)}</div>
            </div>
            {actionKind === 'PAID' ? (
              <Input
                required
                label={pickText(lang, { ru: 'Номер банковской операции', en: 'Bank transaction reference', uz: 'Operatsiya raqami' })}
                value={txNumber}
                onChange={(e) => setTxNumber(e.target.value)}
              />
            ) : (
              <Input
                required
                label={pickText(lang, { ru: 'Причина отклонения', en: 'Rejection reason', uz: 'Rad etish sababi' })}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" type="button" onClick={() => { setActivePayout(null); setActionKind(null); }}>
                {t.common.cancel}
              </Button>
              <Button type="submit" loading={busy} variant={actionKind === 'REJECTED' ? 'danger' : 'primary'}>
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
