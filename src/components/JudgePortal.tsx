import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, ClipboardCheck, ExternalLink, ShieldAlert } from 'lucide-react';
import { DashboardShell } from './DashboardShell.tsx';
import { Badge, Button, Card, EmptyState, Textarea, useToast } from './ui/index.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateWeightedEvaluationScore } from '../lib/pricing.ts';
import { getSubmissionStatusLabel, pickText } from '../lib/i18nHelpers.ts';

export function JudgePortal() {
  const { lang } = useI18n();
  const { submissions, evaluations, submitEvaluation } = useData();
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { showToast } = useToast();

  const uid = firebaseUser?.uid || '';
  const [selectedId, setSelectedId] = useState(submissions[0]?.id || '');
  const [innovation, setInnovation] = useState(20);
  const [technical, setTechnical] = useState(20);
  const [ux, setUx] = useState(20);
  const [impact, setImpact] = useState(20);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const active = useMemo(
    () => submissions.find((s) => s.id === selectedId) || submissions[0],
    [submissions, selectedId],
  );

  const existingEval = useMemo(
    () =>
      active
        ? evaluations.find((ev) => ev.submissionId === active.id && ev.judgeId === uid)
        : undefined,
    [evaluations, active, uid],
  );

  useEffect(() => {
    if (!active) return;
    if (existingEval) {
      setInnovation(existingEval.innovation);
      setTechnical(existingEval.technical);
      setUx(existingEval.ux);
      setImpact(existingEval.impact);
      setComment(existingEval.comment || '');
    } else {
      setInnovation(20);
      setTechnical(20);
      setUx(20);
      setImpact(20);
      setComment('');
    }
  }, [active, existingEval]);

  const isOwnProject = Boolean(active && active.authorId === uid);
  const isFinalized = Boolean(active && (active.status === 'FINALIST' || active.status === 'WINNER') && !isAdmin);
  const totalScore = calculateWeightedEvaluationScore({ innovation, technical, ux, impact });

  const criteria = [
    { label: pickText(lang, { ru: 'Инновационность', en: 'Innovation', uz: 'Innovatsiya' }), value: innovation, setter: setInnovation },
    { label: pickText(lang, { ru: 'Техническая реализация', en: 'Technical Depth', uz: 'Texnik sifat' }), value: technical, setter: setTechnical },
    { label: pickText(lang, { ru: 'Дизайн и UX', en: 'Design & UX', uz: 'Dizayn va UX' }), value: ux, setter: setUx },
    { label: pickText(lang, { ru: 'Практическая ценность', en: 'Practical Impact', uz: 'Amaliy qiymat' }), value: impact, setter: setImpact },
  ];

  return (
    <DashboardShell
      workspaceTitle={pickText(lang, { ru: 'Жюри', en: 'Judge', uz: 'Hakam' })}
      breadcrumb={pickText(lang, { ru: 'Оценка проектов', en: 'Evaluations', uz: 'Baholash' })}
      navItems={[
        {
          to: '/judge',
          label: pickText(lang, { ru: 'Очередь проектов', en: 'Submissions Queue', uz: 'Loyihalar navbati' }),
          icon: <ClipboardCheck className="w-4 h-4" />,
        },
      ]}
    >
      {submissions.length === 0 ? (
        <EmptyState
          icon={<Award className="w-10 h-10" />}
          title={pickText(lang, { ru: 'Нет проектов на проверку', en: 'No submissions in queue', uz: "Baholash uchun loyihalar yo‘q" })}
          description={pickText(lang, {
            ru: 'Когда участники отправят проекты, они появятся здесь для оценивания по 4 критериям.',
            en: 'Once participants submit projects, they will appear here for evaluation.',
            uz: 'Ishtirokchilar loyiha yuborganida, ular shu yerda ko‘rinadi.',
          })}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-xl font-bold text-white">
                {pickText(lang, { ru: 'Очередь проектов', en: 'Submissions Queue', uz: 'Loyihalar navbati' })}
              </h1>
              <span className="font-mono text-xs text-[#B9B5CC]">{submissions.length}</span>
            </div>

            {submissions.map((sub) => {
              const scoredByMe = evaluations.some((ev) => ev.submissionId === sub.id && ev.judgeId === uid);
              const selected = active?.id === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedId(sub.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-r from-[#FF008C]/15 to-[#8B5CF6]/15 border-[#FF008C]/60 text-white'
                      : 'bg-[#121020]/90 border-[#8B5CF6]/20 text-[#B9B5CC] hover:border-[#00F0FF]/45'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-white truncate">{sub.title}</span>
                    <span className="font-mono text-xs text-[#00F0FF] tabular-nums shrink-0">
                      {sub.averageScore.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-[#B9B5CC]">
                    <span className="truncate">
                      {sub.teamName} · {sub.evaluationCount}{' '}
                      {pickText(lang, { ru: 'оц.', en: 'rev.', uz: 'baho' })}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {scoredByMe && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00E5A0]" aria-label="Scored" />
                      )}
                      {sub.authorId === uid && (
                        <Badge tone="warning">
                          {pickText(lang, { ru: 'Свой', en: 'Own', uz: "O‘zingizniki" })}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {active && (
            <Card className="lg:col-span-7 p-6 space-y-5">
              <div className="space-y-2 border-b border-white/10 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#00F0FF]">{active.hackathonTitle}</span>
                  <Badge tone="cyan">{getSubmissionStatusLabel(active.status, lang)}</Badge>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">{active.title}</h2>
                <p className="text-sm text-[#B9B5CC] leading-relaxed">{active.summary}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs">
                  {active.repoUrl && (
                    <a
                      href={active.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#00F0FF] hover:underline"
                    >
                      GitHub <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {active.demoUrl && (
                    <a
                      href={active.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#FF008C] hover:underline"
                    >
                      Demo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {isOwnProject && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {pickText(lang, {
                      ru: 'Вы не можете оценивать собственный проект (защита от конфликта интересов).',
                      en: 'You cannot judge your own submission (conflict-of-interest safeguard).',
                      uz: "O‘z loyihangizni baholay olmaysiz (manfaatlar to‘qnashuvi cheklovi).",
                    })}
                  </span>
                </div>
              )}

              {isFinalized && !isOwnProject && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3.5 text-xs text-[#C4B5FD]">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {pickText(lang, {
                      ru: 'Итоги по этому проекту уже зафиксированы. Изменить оценку может только администратор.',
                      en: 'Results for this project are finalized. Only an admin can adjust scores.',
                      uz: 'Bu loyiha natijalari tasdiqlangan. Faqat admin o‘zgartirishi mumkin.',
                    })}
                  </span>
                </div>
              )}

              {existingEval && (
                <div className="text-xs text-[#00E5A0] bg-[#00E5A0]/10 border border-[#00E5A0]/35 rounded-lg px-3.5 py-2">
                  {pickText(lang, {
                    ru: `Вы уже оценивали этот проект (${existingEval.totalScore}/100). Сохранение обновит вашу оценку без дубликата.`,
                    en: `You already scored this project (${existingEval.totalScore}/100). Saving will update your evaluation without creating a duplicate.`,
                    uz: `Siz ushbu loyihani baholagansiz (${existingEval.totalScore}/100). Saqlash mavjud bahoni yangilaydi.`,
                  })}
                </div>
              )}

              <form
                className="space-y-5"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (isOwnProject || isFinalized) return;
                  setSaving(true);
                  try {
                    await submitEvaluation({
                      submissionId: active.id,
                      hackathonId: active.hackathonId,
                      judgeId: uid,
                      judgeName: profile?.displayName || firebaseUser?.email || 'Judge',
                      innovation,
                      technical,
                      ux,
                      impact,
                      totalScore,
                      comment: comment.trim(),
                    });
                    showToast(
                      pickText(lang, {
                        ru: `Оценка ${totalScore}/100 сохранена для «${active.title}».`,
                        en: `Score ${totalScore}/100 recorded for "${active.title}".`,
                        uz: `«${active.title}» uchun ${totalScore}/100 ball saqlandi.`,
                      }),
                      'success',
                    );
                  } catch {
                    showToast(
                      pickText(lang, {
                        ru: 'Не удалось сохранить оценку.',
                        en: 'Could not save evaluation.',
                        uz: 'Bahoni saqlab bo‘lmadi.',
                      }),
                      'error',
                    );
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {criteria.map((c) => (
                    <label key={c.label} className="block space-y-2 rounded-xl bg-[#0D0918] border border-white/10 p-3.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#B9B5CC]">{c.label} (0–25)</span>
                        <span className="font-mono font-bold text-[#00F0FF] tabular-nums">{c.value}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="25"
                        disabled={isOwnProject || isFinalized}
                        value={c.value}
                        onChange={(e) => c.setter(Number(e.target.value))}
                        className="w-full accent-[#FF008C] cursor-pointer disabled:opacity-40"
                      />
                    </label>
                  ))}
                </div>

                <Textarea
                  rows={3}
                  disabled={isOwnProject || isFinalized}
                  label={pickText(lang, { ru: 'Комментарий жюри', en: 'Judge Feedback', uz: 'Hakam izohi' })}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={pickText(lang, {
                    ru: 'Структурированный отзыв об архитектуре, UX и потенциале проекта...',
                    en: 'Structured feedback on architecture, execution, and feasibility...',
                    uz: 'Loyiha sifati va arxitekturasi bo‘yicha fikr...',
                  })}
                />

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
                  <div>
                    <div className="text-xs text-[#B9B5CC]">
                      {pickText(lang, { ru: 'Итоговый балл', en: 'Total Score', uz: 'Umumiy ball' })}
                    </div>
                    <div className="font-mono text-3xl font-bold text-white tabular-nums">
                      <span className="text-[#FF008C]">{totalScore}</span>
                      <span className="text-lg text-[#B9B5CC]"> / 100</span>
                    </div>
                  </div>
                  <Button type="submit" loading={saving} disabled={isOwnProject || isFinalized}>
                    {existingEval
                      ? pickText(lang, { ru: 'Обновить оценку', en: 'Update Score', uz: 'Bahoni yangilash' })
                      : pickText(lang, { ru: 'Сохранить оценку', en: 'Submit Evaluation', uz: 'Bahoni saqlash' })}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
