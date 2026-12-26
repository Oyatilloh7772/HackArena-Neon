import { useEffect, useState } from 'react';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { Link } from './RouterLink.tsx';
import type { Hackathon } from '../types/hackarena.ts';

function parseEventStartMs(h: Hackathon): number {
  if (!h.startDate) return NaN;
  // Preserve explicit ISO timestamp with timezone if provided
  if (h.startDate.includes('T')) {
    return Date.parse(h.startDate);
  }
  // Treat date-only strings as midnight in event timezone (UTC fallback)
  if (h.timezone && /^[+-]\d{2}:\d{2}$/.test(h.timezone)) {
    return Date.parse(`${h.startDate}T00:00:00${h.timezone}`);
  }
  return Date.parse(`${h.startDate}T00:00:00Z`);
}

export function Countdown({ targetHackathon, compact = false }: { targetHackathon?: Hackathon; compact?: boolean }) {
  const { lang } = useI18n();
  const { hackathons } = useData();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const upcoming = targetHackathon
    ? parseEventStartMs(targetHackathon) > now
      ? targetHackathon
      : null
    : hackathons
        .filter((h) => ['REGISTRATION_OPEN', 'PUBLISHED'].includes(h.status) && parseEventStartMs(h) > now)
        .sort((a, b) => parseEventStartMs(a) - parseEventStartMs(b))[0] || null;

  if (!upcoming) return null;

  const targetMs = parseEventStartMs(upcoming);
  const seconds = Math.max(0, Math.floor((targetMs - now) / 1000));
  if (seconds <= 0) return null;

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const mins = Math.floor(seconds / 60) % 60;
  const secs = seconds % 60;

  const labels = {
    ru: { heading: 'До старта', units: ['Дней', 'Часов', 'Мин', 'Сек'] },
    uz: { heading: 'Boshlanishiga', units: ['Kun', 'Soat', 'Daq', 'Son'] },
    en: { heading: 'Starts in', units: ['Days', 'Hours', 'Min', 'Sec'] },
  }[lang];

  const parts = [days, hours, mins, secs];

  if (compact) {
    return (
      <div className="neon-timer-box rounded-xl px-4 py-3 inline-flex flex-wrap items-center gap-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#B9B5CC] whitespace-nowrap">
          {labels.heading}
        </div>
        <div role="timer" aria-label={labels.heading} className="flex items-center gap-2 font-mono font-bold tabular-nums text-lg sm:text-xl">
          {parts.map((n, i) => (
            <span key={labels.units[i]} className="inline-flex items-baseline gap-1">
              <span className={i % 2 === 0 ? 'neon-timer-digit-pink' : 'neon-timer-digit-cyan'}>
                {String(n).padStart(2, '0')}
              </span>
              {i < 3 && <span className="text-[#B9B5CC]/50">:</span>}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      to={`/hackathons/${upcoming.slug}`}
      className="group block w-full max-w-[420px] neon-timer-box rounded-xl px-4 sm:px-5 py-3.5 hover:border-[#00F0FF]/55 transition-colors"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#B9B5CC] mb-2.5">
        <span className="text-[#00F0FF]">{labels.heading}</span>
        <span className="truncate max-w-[230px] text-right group-hover:text-white transition-colors">
          {upcoming.title} ↗
        </span>
      </div>
      <div role="timer" aria-label={`${labels.heading}: ${upcoming.title}`} className="grid grid-cols-4 gap-1 sm:gap-2">
        {parts.map((n, i) => (
          <div key={labels.units[i]} className="relative text-center">
            {i > 0 && (
              <span
                aria-hidden="true"
                className="absolute -left-1.5 sm:-left-2 top-1 text-[#B9B5CC]/40 font-mono text-lg sm:text-2xl"
              >
                :
              </span>
            )}
            <div
              className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums leading-none ${
                i % 2 === 0 ? 'neon-timer-digit-pink' : 'neon-timer-digit-cyan'
              }`}
            >
              {String(n).padStart(2, '0')}
            </div>
            <div className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#B9B5CC] mt-1.5">
              {labels.units[i]}
            </div>
          </div>
        ))}
      </div>
    </Link>
  );
}
