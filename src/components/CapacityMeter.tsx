import { Users, Infinity as InfinityIcon } from 'lucide-react';
import { computeCapacitySnapshot, getRuSeatsWord, type CapacityTone } from '../lib/capacity.ts';
import { useI18n } from '../context/I18nContext.tsx';
import type { Hackathon } from '../types/hackarena.ts';

interface CapacityMeterProps {
  hackathon: Pick<
    Hackathon,
    | 'maxParticipants'
    | 'unlimitedParticipants'
    | 'registeredCount'
    | 'reservedCount'
    | 'maxTeams'
    | 'registeredTeamsCount'
  >;
  compact?: boolean;
  className?: string;
}

const TONE_STYLES: Record<
  CapacityTone,
  {
    bar: string;
    text: string;
    border: string;
    glow: string;
  }
> = {
  cyan: {
    bar: 'bg-[#00F0FF]',
    text: 'text-[#00F0FF]',
    border: 'border-[#00F0FF]/35',
    glow: 'shadow-[0_0_12px_rgba(0,240,255,0.45)]',
  },
  orange: {
    bar: 'bg-[#FB923C]',
    text: 'text-[#FB923C]',
    border: 'border-[#FB923C]/40',
    glow: 'shadow-[0_0_12px_rgba(251,146,60,0.45)]',
  },
  pink: {
    bar: 'bg-[#FF008C]',
    text: 'text-[#FF008C]',
    border: 'border-[#FF008C]/40',
    glow: 'shadow-[0_0_12px_rgba(255,0,140,0.5)]',
  },
  red: {
    bar: 'bg-[#FF416C]',
    text: 'text-[#FF416C]',
    border: 'border-[#FF416C]/45',
    glow: 'shadow-[0_0_12px_rgba(255,65,108,0.5)]',
  },
  unlimited: {
    bar: 'bg-[#00E5A0]',
    text: 'text-[#00E5A0]',
    border: 'border-[#00E5A0]/35',
    glow: 'shadow-[0_0_10px_rgba(0,229,160,0.35)]',
  },
};

export function CapacityMeter({ hackathon, compact = false, className = '' }: CapacityMeterProps) {
  const { lang: language } = useI18n();
  const snap = computeCapacitySnapshot({
    maxParticipants: hackathon.maxParticipants,
    unlimitedParticipants: hackathon.unlimitedParticipants,
    registeredCount: hackathon.registeredCount || 0,
    reservedCount: hackathon.reservedCount || 0,
    maxTeams: hackathon.maxTeams,
    registeredTeamsCount: hackathon.registeredTeamsCount || 0,
  });

  const tone = TONE_STYLES[snap.tone];

  if (snap.unlimited) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="flex items-center justify-between gap-2 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 text-[#B9B5CC]">
            <Users className="w-3.5 h-3.5 text-[#00E5A0]" />
            {language === 'ru'
              ? `Участники: ${snap.occupied}`
              : language === 'uz'
                ? `Ishtirokchilar: ${snap.occupied}`
                : `Participants: ${snap.occupied}`}
          </span>
          <span className="inline-flex items-center gap-1 text-[#00E5A0] font-semibold">
            <InfinityIcon className="w-3.5 h-3.5" />
            {language === 'ru' ? 'Без ограничений' : language === 'uz' ? 'Cheksiz' : 'Unlimited'}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-[#00E5A0]/70 via-[#00F0FF]/70 to-[#00E5A0]/70" />
        </div>
      </div>
    );
  }

  const remaining = snap.remaining ?? 0;

  const headerLabel =
    language === 'ru'
      ? `Участники: ${snap.occupied} / ${snap.maxParticipants}`
      : language === 'uz'
        ? `Ishtirokchilar: ${snap.occupied} / ${snap.maxParticipants}`
        : `Participants: ${snap.occupied} / ${snap.maxParticipants}`;

  const leftLabel = snap.isFull
    ? language === 'ru'
      ? 'Все места заняты'
      : language === 'uz'
        ? 'Barcha joylar band'
        : 'All seats taken'
    : language === 'ru'
      ? `Осталось ${remaining} ${getRuSeatsWord(remaining)}`
      : language === 'uz'
        ? `${remaining} ta joy qoldi`
        : `${remaining} seats left`;

  const fillLabel =
    language === 'ru'
      ? `Заполнено ${snap.percent}%`
      : language === 'uz'
        ? `${snap.percent}% band`
        : `${snap.percent}% filled`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs font-mono">
        <span className="inline-flex items-center gap-1.5 text-white font-medium">
          <Users className={`w-3.5 h-3.5 ${tone.text}`} />
          {headerLabel}
        </span>
        <span className={`font-semibold ${tone.text}`}>{snap.percent}%</span>
      </div>

      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${tone.bar} ${tone.glow}`}
          style={{ width: `${Math.max(snap.occupied > 0 ? 3 : 0, snap.percent)}%` }}
        />
      </div>

      <div className={`flex items-center justify-between gap-2 font-mono ${compact ? 'text-[11px]' : 'text-xs'}`}>
        <span className={snap.isFull ? 'text-[#FF416C] font-semibold' : 'text-[#B9B5CC]'}>
          {leftLabel}
        </span>
        <span className="text-[#B9B5CC]">{fillLabel}</span>
      </div>

      {!compact && hackathon.maxTeams && hackathon.maxTeams > 0 ? (
        <div className="text-[11px] font-mono text-[#B9B5CC] pt-0.5">
          {language === 'ru'
            ? `Команды: ${hackathon.registeredTeamsCount || 0} / ${hackathon.maxTeams}`
            : language === 'uz'
              ? `Jamoalar: ${hackathon.registeredTeamsCount || 0} / ${hackathon.maxTeams}`
              : `Teams: ${hackathon.registeredTeamsCount || 0} / ${hackathon.maxTeams}`}
          {snap.reservedCount > 0 ? (
            <span className="ml-2 text-[#FB923C]">
              {language === 'ru'
                ? `(в резерве: ${snap.reservedCount})`
                : language === 'uz'
                  ? `(band: ${snap.reservedCount})`
                  : `(held: ${snap.reservedCount})`}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
