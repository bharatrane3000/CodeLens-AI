import React from 'react';
import {
  ShieldAlert,
  Bug,
  AlertOctagon,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  Wand2,
  Undo2,
  FileDown,
} from 'lucide-react';

function getScoreTone(score) {
  if (score >= 85) {
    return {
      stroke: '#10b981',
      text: 'text-emerald-400',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      label: 'Excellent',
    };
  }
  if (score >= 68) {
    return {
      stroke: '#f59e0b',
      text: 'text-amber-400',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      label: 'Needs Polish',
    };
  }
  return {
    stroke: '#f43f5e',
    text: 'text-rose-400',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    label: 'At Risk',
  };
}

function barColor(val) {
  if (val >= 85) return 'bg-emerald-500';
  if (val >= 65) return 'bg-amber-500';
  return 'bg-rose-500';
}

export default function ScoreGauge({
  result,
  previousScore = null,
  canUndo = false,
  onApplyFix,
  onUndoFix,
  onExportReport,
}) {
  if (!result) {
    return (
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 text-center">
        <p className="text-sm text-slate-400">
          Paste or upload code and click <span className="font-semibold text-indigo-300">Analyze Code</span> to generate your quality score and issue breakdown.
        </p>
      </div>
    );
  }

  const { score, summary, metrics, language, engineUsed } = result;
  const overall = score?.overall ?? 0;
  const tone = getScoreTone(overall);

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (overall / 100) * circumference;

  const pillars = [
    { label: 'Syntax & Validity', value: score.breakdown.syntax },
    { label: 'Bug Resistance', value: score.breakdown.bugs },
    { label: 'Security Posture', value: score.breakdown.security },
    { label: 'Readability', value: score.breakdown.readability },
  ];

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl shadow-black/20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Radial gauge */}
        <div className="relative flex shrink-0 items-center justify-center self-center sm:self-auto">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#1e293b"
              strokeWidth="9"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke={tone.stroke}
              strokeWidth="9"
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className={`text-2xl font-bold tracking-tight ${tone.text}`}>{overall}</span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Grade {score.grade}
            </span>
          </div>
        </div>

        {/* Sub-scores & counts */}
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone.badge}`}>
                {tone.label}
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium uppercase text-slate-300">
                {language}
              </span>
              <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
                {engineUsed === 'static-ast' ? 'Static + AST' : 'Hybrid AI'}
              </span>
            </div>
            <span className="text-xs text-slate-400">
              {metrics?.lines ?? 0} lines{metrics?.functions ? ` • ${metrics.functions} fn` : ''}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {pillars.map((p) => (
              <div key={p.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-slate-300">{p.label}</span>
                  <span className="font-semibold text-slate-200">{p.value}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(p.value)}`}
                    style={{ width: `${p.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plain-English summary & category chips */}
      <div className="mt-3.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
        <p className="text-xs leading-relaxed text-slate-300">{summary}</p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {previousScore !== null && overall > previousScore && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                +{overall - previousScore} pts
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-2 py-0.5 text-rose-300">
              <AlertOctagon className="h-3.5 w-3.5" />
              {score.counts.syntax} Syntax
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-0.5 text-orange-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              {score.counts.security} Security
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-amber-300">
              <Bug className="h-3.5 w-3.5" />
              {score.counts.bug} Bugs
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              {score.counts.quality} Quality
            </span>
            {score.counts.total === 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All checks passed
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canUndo && onUndoFix && (
              <button
                type="button"
                onClick={onUndoFix}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700"
              >
                <Undo2 className="h-3 w-3" />
                Undo Fix
              </button>
            )}
            {result.hasImprovements && onApplyFix && (
              <button
                type="button"
                onClick={() => onApplyFix(result.improvedCode)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
              >
                <Wand2 className="h-3 w-3" />
                Auto-Fix ({result.appliedFixes?.length || 1})
              </button>
            )}
            {onExportReport && (
              <button
                type="button"
                onClick={onExportReport}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                <FileDown className="h-3 w-3 text-cyan-400" />
                Export .md
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
