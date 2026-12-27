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
import { AlertCircle, Download, Wallet } from 'lucide-react';
import { Badge, Button, Card, DataTable, EmptyState, Input, Modal, Select, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatMoney, type CurrencyCode } from '../lib/pricing.ts';
import {
  buildFinanceTimeSeries,
  canRequestPayout,
  computeOrganizerBalance,
  getPayoutStatusLabel,
  getPayoutStatusTone,
  type FinanceMode,
  type FinancePeriod,
} from '../lib/finance.ts';
import { downloadCsvFile, formatShortDate, pickText } from '../lib/i18nHelpers.ts';
import type { Hackathon, PaymentRecord, PayoutItem } from '../types/hackarena.ts';

interface OrganizerFinanceSectionProps {
  hackathons: Hackathon[];
  payments: PaymentRecord[];
  payouts: PayoutItem[];
  defaultTab?: 'finance' | 'payouts';
}

export function OrganizerFinanceSection({
  hackathons,
  payments,
  payouts,
  defaultTab = 'finance',
}: OrganizerFinanceSectionProps) {
  const { t, lang } = useI18n();
  const { firebaseUser, profile } = useAuth();
  const { requestPayoutAtomic, createPayoutRequest, systemCapabilities, settings } = useData();
  const { showToast } = useToast();

  const [currency, setCurrency] = useState<CurrencyCode>('UZS');
  const [mode, setMode] = useState<FinanceMode>('TEST');
  const [period, setPeriod] = useState<FinancePeriod>('month');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [tab, setTab] = useState<'finance' | 'payouts'>(defaultTab);

  // Payout modal state
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmountMajor, setPayoutAmountMajor] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('Банковский перевод (UZ)');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (eventFilter !== 'ALL' && p.hackathonId !== eventFilter) return false;
      if (dateFrom && p.createdAt && p.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && p.createdAt && p.createdAt.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [payments, eventFilter, dateFrom, dateTo]);

  const balance = useMemo(
    () =>
      computeOrganizerBalance({
        payments: filteredPayments,
        payouts,
        currency,
        mode,
      }),
    [filteredPayments, payouts, currency, mode],
  );

  const series = useMemo(
    () => buildFinanceTimeSeries(filteredPayments, period, currency, mode),
    [filteredPayments, period, currency, mode],
  );

  const commissionDisplay = systemCapabilities?.commissionPct ?? settings.commissionPct ?? 4;
  const scopedPayouts = useMemo(
    () => payouts.filter((po) => (po.mode === 'LIVE' ? 'LIVE' : 'TEST') === mode),
    [payouts, mode],
  );

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountMinor = Math.round(Number(payoutAmountMajor || 0) * 100);
    const check = canRequestPayout({
      availableMinor: balance.availableMinor,
      requestedMinor: amountMinor,
    });
    if (!check.ok) {
      showToast(
        check.error === 'INSUFFICIENT_BALANCE'
          ? pickText(lang, {
              ru: 'Запрошенная сумма превышает доступный баланс.',
              en: 'Requested amount exceeds available balance.',
              uz: 'So‘ralgan summa mavjud balansdan oshib ketdi.',
            })
          : pickText(lang, {
              ru: 'Укажите корректную сумму выплаты.',
              en: 'Please enter a valid payout amount.',
              uz: "To‘g‘ri summa kiriting.",
            }),
        'error',
      );
      return;
    }

    setSubmitting(true);
    try {
      if (systemCapabilities?.adminSdkConfigured) {
        const res = await requestPayoutAtomic({
          currency,
          amountMinor,
          mode,
          method: payoutMethod.trim() || 'Bank Transfer',
          payoutDetailsSummary: payoutDetails.trim().slice(0, 120),
        });
        if (!res.ok) {
          showToast(
            pickText(lang, {
              ru: `Не удалось создать заявку: ${res.error}`,
              en: `Failed to submit payout: ${res.error}`,
              uz: `So‘rov yaratilmadi: ${res.error}`,
            }),
            'error',
          );
          return;
        }
      } else {
        await createPayoutRequest({
          organizerId: firebaseUser?.uid || '',
          organizerName: profile?.displayName || firebaseUser?.email || 'Organizer',
          currency,
          amountMinor,
          mode,
          method: payoutMethod.trim() || 'Bank Transfer',
          reference: `REQ-${Date.now().toString(36).toUpperCase()}`,
          payoutDetailsSummary: payoutDetails.trim().slice(0, 120),
        });
      }
      setPayoutOpen(false);
      setPayoutAmountMajor('');
      setPayoutDetails('');
      showToast(
        pickText(lang, {
          ru: 'Заявка создана. Сумма зарезервирована до проверки администратором.',
          en: 'Payout requested. Funds are reserved pending admin review.',
          uz: 'So‘rov yaratildi. Summa tekshiruvgacha band qilindi.',
        }),
        'success',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-white">
            {pickText(lang, {
              ru: 'Финансовый кабинет организатора',
              en: 'Organizer Finance',
              uz: 'Tashkilotchi moliyasi',
            })}
          </h1>
          <p className="text-xs text-[#B9B5CC]">
            {pickText(lang, {
              ru: `Комиссия платформы: ${commissionDisplay}% на платные хакатоны · 0% на бесплатные и волонтёрские мероприятия.`,
              en: `Platform fee: ${commissionDisplay}% for paid hackathons · 0% for free and volunteering events.`,
              uz: `Platforma komissiyasi: pullik xakatonlar uchun ${commissionDisplay}% · bepul va volontyorlik uchun 0%.`,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsvFile(`hackarena-finance-${mode.toLowerCase()}-${currency}.csv`, [
                ['Invoice', 'Event', 'Mode', 'Currency', 'Gross', 'FeePct', 'Commission', 'Net', 'Status', 'Date'],
                ...filteredPayments
                  .filter((p) => p.currency === currency && (p.mode === 'LIVE' ? 'LIVE' : 'TEST') === mode)
                  .map((p) => [
                    p.invoiceNumber,
                    p.hackathonTitle,
                    p.mode,
                    p.currency,
                    String(p.grossMinor),
                    String(p.commissionPctApplied ?? commissionDisplay),
                    String(p.commissionMinor),
                    String(p.netMinor),
                    p.status,
                    p.createdAt,
                  ]),
              ])
            }
          >
            <Download className="w-3.5 h-3.5" />
            {t.common.exportCsv}
          </Button>
          <Button size="sm" onClick={() => setPayoutOpen(true)}>
            <Wallet className="w-3.5 h-3.5" />
            {pickText(lang, {
              ru: 'Запросить выплату',
              en: 'Request Payout',
              uz: "To‘lov so‘rash",
            })}
          </Button>
        </div>
      </div>

      {/* Honest TEST vs LIVE separation notice */}
      {mode === 'TEST' && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <div>
            {pickText(lang, {
              ru: 'Режим TEST MODE: тестовые операции полностью отделены от реальных денег и реальных балансов. Онлайн-оплата скоро появится.',
              en: 'TEST MODE: sandbox transactions are strictly isolated from real funds and live balances. Online payments are coming soon.',
              uz: 'TEST MODE: sinov tranzaksiyalari haqiqiy mablag‘lardan alohida saqlanadi. Onlayn to‘lov tez kunda ishga tushadi.',
            })}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div className="flex items-center gap-1 bg-[#101020] border border-white/10 rounded-lg p-1">
          {(['TEST', 'LIVE'] as FinanceMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                mode === m
                  ? m === 'LIVE'
                    ? 'bg-[#00E5A0] text-[#070710]'
                    : 'bg-[#794BFF] text-white'
                  : 'text-[#B9B5CC] hover:text-white'
              }`}
            >
              {m === 'TEST' ? 'TEST MODE' : 'LIVE'}
            </button>
          ))}
        </div>

        <Select
          label={pickText(lang, { ru: 'Валюта', en: 'Currency', uz: 'Valyuta' })}
          value={currency}
          onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
        >
          <option value="UZS">UZS</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </Select>

        <Select
          label={pickText(lang, { ru: 'Мероприятие', en: 'Event', uz: 'Tadbir' })}
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
        >
          <option value="ALL">{pickText(lang, { ru: 'Все мероприятия', en: 'All events', uz: 'Barchasi' })}</option>
          {hackathons.map((h) => (
            <option key={h.id} value={h.id}>
              {h.title}
            </option>
          ))}
        </Select>

        <Input
          type="date"
          label={pickText(lang, { ru: 'Дата с', en: 'From', uz: 'Dan' })}
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <Input
          type="date"
          label={pickText(lang, { ru: 'Дата по', en: 'To', uz: 'Gacha' })}
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </div>

      {/* 7 KPI Widgets */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {[
          {
            label: pickText(lang, { ru: 'Общая выручка', en: 'Gross revenue', uz: 'Umumiy tushum' }),
            value: formatMoney(balance.grossMinor, currency),
            tone: 'text-[#00E5FF]',
          },
          {
            label: pickText(lang, { ru: 'Комиссия платформы', en: 'Platform fee', uz: 'Komissiya' }),
            value: formatMoney(balance.commissionMinor, currency),
            tone: 'text-[#C4B5FD]',
          },
          {
            label: pickText(lang, { ru: 'Чистый заработок', en: 'Net earned', uz: 'Sof daromad' }),
            value: formatMoney(balance.netEarnedMinor, currency),
            tone: 'text-[#00E5A0]',
          },
          {
            label: pickText(lang, { ru: 'Ожидает подтвержд.', en: 'Pending', uz: 'Kutilmoqda' }),
            value: formatMoney(balance.pendingConfirmationMinor, currency),
            tone: 'text-amber-300',
          },
          {
            label: pickText(lang, { ru: 'Доступно к выплате', en: 'Available', uz: 'Mavjud' }),
            value: formatMoney(balance.availableMinor, currency),
            tone: 'text-[#00E5A0]',
          },
          {
            label: pickText(lang, { ru: 'Уже выплачено', en: 'Paid out', uz: "To‘langan" }),
            value: formatMoney(balance.paidOutMinor, currency),
            tone: 'text-white',
          },
          {
            label: pickText(lang, { ru: 'Возвраты', en: 'Refunds', uz: 'Qaytarishlar' }),
            value: formatMoney(balance.refundedMinor, currency),
            tone: 'text-[#FF416C]',
          },
        ].map((k) => (
          <Card key={k.label} className="p-4 space-y-1">
            <div className="text-[11px] text-[#B9B5CC] leading-tight">{k.label}</div>
            <div className={`font-mono text-base font-bold tabular-nums truncate ${k.tone}`}>
              {k.value}
            </div>
          </Card>
        ))}
      </div>

      {balance.reservedForPayoutMinor > 0 && (
        <div className="text-xs text-[#C4B5FD] bg-[#794BFF]/10 border border-[#794BFF]/30 rounded-lg px-4 py-2.5">
          {pickText(lang, {
            ru: `Зарезервировано по активным заявкам на выплату: ${formatMoney(balance.reservedForPayoutMinor, currency)}.`,
            en: `Reserved across active payout requests: ${formatMoney(balance.reservedForPayoutMinor, currency)}.`,
            uz: `Faol so‘rovlar bo‘yicha band qilingan: ${formatMoney(balance.reservedForPayoutMinor, currency)}.`,
          })}
        </div>
      )}

      {/* Income Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-white">
            {pickText(lang, { ru: 'График доходов', en: 'Revenue Chart', uz: 'Daromad grafigi' })}
          </h2>
          <div className="flex items-center gap-1 bg-[#070710] border border-white/10 rounded-lg p-1">
            {(['day', 'week', 'month', 'year'] as FinancePeriod[]).map((per) => (
              <button
                key={per}
                type="button"
                onClick={() => setPeriod(per)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  period === per ? 'bg-[#FF008A] text-white' : 'text-[#B9B5CC] hover:text-white'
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
            title={pickText(lang, {
              ru: 'Подтверждённых платежей пока нет',
              en: 'No settled payments in this range',
              uz: "Ushbu davrda to‘lovlar yo‘q",
            })}
            description={pickText(lang, {
              ru: 'График строится только по реальным записям из базы данных.',
              en: 'Charts reflect database records only — zero demo numbers.',
              uz: 'Grafik faqat ma’lumotlar bazasidagi haqiqiy yozuvlardan tuziladi.',
            })}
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
                <Area type="monotone" dataKey="net" stroke="#00E5A0" fill="rgba(0,229,160,0.18)" strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="commission" stroke="#FF008A" fill="rgba(255,0,138,0.12)" strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Tabs: Transactions / Payout History */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        <button
          type="button"
          onClick={() => setTab('finance')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
            tab === 'finance' ? 'bg-[#794BFF]/25 text-white border border-[#794BFF]/50' : 'text-[#B9B5CC] hover:text-white'
          }`}
        >
          {pickText(lang, { ru: 'История транзакций', en: 'Transactions', uz: 'Tranzaksiyalar' })}
        </button>
        <button
          type="button"
          onClick={() => setTab('payouts')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
            tab === 'payouts' ? 'bg-[#794BFF]/25 text-white border border-[#794BFF]/50' : 'text-[#B9B5CC] hover:text-white'
          }`}
        >
          {pickText(lang, { ru: 'История выплат', en: 'Payout History', uz: "To‘lovlar tarixi" })}
        </button>
      </div>

      {tab === 'finance' ? (
        <DataTable
          rows={filteredPayments.filter(
            (p) => p.currency === currency && (p.mode === 'LIVE' ? 'LIVE' : 'TEST') === mode,
          )}
          emptyTitle={pickText(lang, { ru: 'Транзакций пока нет', en: 'No transactions yet', uz: "Tranzaksiyalar yo‘q" })}
          columns={[
            { key: 'inv', header: pickText(lang, { ru: 'Счёт', en: 'Invoice', uz: 'Hisob' }), render: (p) => <span className="font-mono text-xs text-white">{p.invoiceNumber}</span> },
            { key: 'event', header: pickText(lang, { ru: 'Мероприятие', en: 'Event', uz: 'Tadbir' }), render: (p) => <span className="text-[#B9B5CC]">{p.hackathonTitle}</span> },
            { key: 'prov', header: pickText(lang, { ru: 'Провайдер', en: 'Provider', uz: 'Provayder' }), render: (p) => <span className="text-xs text-[#B9B5CC]">{p.provider}</span> },
            { key: 'fee', header: pickText(lang, { ru: 'Комиссия', en: 'Fee', uz: 'Komissiya' }), align: 'right', render: (p) => <span className="font-mono text-xs text-[#C4B5FD]">{p.commissionPctApplied ?? commissionDisplay}% · {formatMoney(p.commissionMinor, p.currency)}</span> },
            { key: 'net', header: pickText(lang, { ru: 'Чистый доход', en: 'Net', uz: 'Sof' }), align: 'right', render: (p) => <span className="font-mono text-[#00E5A0]">{formatMoney(p.netMinor, p.currency)}</span> },
            { key: 'status', header: t.common.status, render: (p) => <Badge tone={p.status === 'SUCCEEDED' ? 'success' : p.status === 'REFUNDED' ? 'error' : 'warning'}>{p.status}</Badge> },
            { key: 'date', header: pickText(lang, { ru: 'Дата', en: 'Date', uz: 'Sana' }), render: (p) => <span className="text-xs font-mono text-[#B9B5CC]">{formatShortDate(p.createdAt, lang)}</span> },
          ]}
        />
      ) : (
        <DataTable
          rows={scopedPayouts}
          emptyTitle={pickText(lang, { ru: 'Заявок на выплату нет', en: 'No payout requests yet', uz: "So‘rovlar yo‘q" })}
          columns={[
            { key: 'ref', header: pickText(lang, { ru: 'Номер', en: 'Reference', uz: 'Raqam' }), render: (po) => <span className="font-mono text-xs text-white">{po.reference}</span> },
            { key: 'method', header: pickText(lang, { ru: 'Метод', en: 'Method', uz: 'Usul' }), render: (po) => <span className="text-[#B9B5CC]">{po.method}</span> },
            { key: 'tx', header: pickText(lang, { ru: '№ операции', en: 'Operation ID', uz: 'Operatsiya №' }), render: (po) => <span className="font-mono text-xs text-[#00E5FF]">{po.transactionNumber || '—'}</span> },
            { key: 'status', header: t.common.status, render: (po) => <Badge tone={getPayoutStatusTone(po.status)}>{getPayoutStatusLabel(po.status, lang)}</Badge> },
            { key: 'amount', header: pickText(lang, { ru: 'Сумма', en: 'Amount', uz: 'Summa' }), align: 'right', render: (po) => <span className="font-mono text-white">{formatMoney(po.amountMinor, po.currency)}</span> },
            { key: 'date', header: pickText(lang, { ru: 'Дата', en: 'Date', uz: 'Sana' }), render: (po) => <span className="text-xs font-mono text-[#B9B5CC]">{formatShortDate(po.createdAt, lang)}</span> },
          ]}
        />
      )}

      {/* Payout Modal */}
      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title={pickText(lang, { ru: 'Запросить выплату', en: 'Request Payout', uz: "To‘lov so‘rash" })}
      >
        <form onSubmit={handleRequestPayout} className="space-y-4">
          <div className="rounded-lg bg-[#070710] border border-white/10 p-3 text-xs text-[#B9B5CC] flex justify-between">
            <span>{pickText(lang, { ru: `Доступно (${mode} / ${currency}):`, en: `Available (${mode} / ${currency}):`, uz: `Mavjud (${mode} / ${currency}):` })}</span>
            <span className="font-mono font-bold text-[#00E5A0]">{formatMoney(balance.availableMinor, currency)}</span>
          </div>
          <Input
            required
            type="number"
            min="1"
            step="0.01"
            label={pickText(lang, { ru: `Сумма (${currency})`, en: `Amount (${currency})`, uz: `Summa (${currency})` })}
            value={payoutAmountMajor}
            onChange={(e) => setPayoutAmountMajor(e.target.value)}
          />
          <Input
            required
            label={pickText(lang, { ru: 'Способ получения', en: 'Payout method', uz: 'Olish usuli' })}
            value={payoutMethod}
            onChange={(e) => setPayoutMethod(e.target.value)}
          />
          <Input
            label={pickText(lang, {
              ru: 'Реквизиты (без CVV и полных номеров карт)',
              en: 'Payout summary (never enter CVV or full card numbers)',
              uz: 'Rekvizitlar (CVV va to‘liq karta raqami kiritmang)',
            })}
            value={payoutDetails}
            onChange={(e) => setPayoutDetails(e.target.value)}
            placeholder={pickText(lang, { ru: 'Напр.: р/с организации ****4821', en: 'e.g. Org bank account ****4821', uz: 'Mas.: tashkilot hisobi ****4821' })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setPayoutOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={submitting}>
              {pickText(lang, { ru: 'Отправить заявку', en: 'Submit Request', uz: 'Yuborish' })}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
