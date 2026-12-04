import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ShieldAlert,
  Bug,
  Sparkles,
  CheckCircle2,
  MapPin,
  Wrench,
  Lightbulb,
} from 'lucide-react';

const CATEGORY_META = {
  syntax: {
    label: 'Syntax Error',
    icon: AlertOctagon,
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  security: {
    label: 'Security',
    icon: ShieldAlert,
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  },
  bug: {
    label: 'Bug / Logic',
    icon: Bug,
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  quality: {
    label: 'Quality',
    icon: Sparkles,
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
};

const SEVERITY_STYLE = {
  critical: 'bg-rose-600/20 text-rose-300 border-rose-500/40',
  high: 'bg-orange-600/20 text-orange-300 border-orange-500/40',
  medium: 'bg-amber-600/20 text-amber-300 border-amber-500/40',
  low: 'bg-slate-700/60 text-slate-300 border-slate-600/60',
};

export default function IssuesPanel({
  issues = [],
  focusedLine,
  onSelectLine,
  explainMode,
  onChangeExplainMode,
}) {
  const [filter, setFilter] = useState('all');

  const filteredIssues = useMemo(() => {
    if (filter === 'all') return issues;
    return issues.filter((i) => i.category === filter);
  }, [issues, filter]);

  const filterCounts = useMemo(() => {
    const counts = { all: issues.length, syntax: 0, security: 0, bug: 0, quality: 0 };
    for (const item of issues) {
      if (counts[item.category] !== undefined) counts[item.category] += 1;
    }
    return counts;
  }, [issues]);

  return (
    <div className="flex h-full flex-col">
      {/* Filter & Explanation Mode Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', 'All'],
            ['syntax', 'Syntax'],
            ['security', 'Security'],
            ['bug', 'Bugs'],
            ['quality', 'Quality'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {label} ({filterCounts[key]})
            </button>
          ))}
        </div>

        <div className="flex rounded-lg border border-slate-700/80 bg-slate-950 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => onChangeExplainMode('simple')}
            className={`rounded-md px-2 py-1 font-medium transition ${
              explainMode === 'simple'
                ? 'bg-emerald-600/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Simple English
          </button>
          <button
            type="button"
            onClick={() => onChangeExplainMode('technical')}
            className={`rounded-md px-2 py-1 font-medium transition ${
              explainMode === 'technical'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Technical
          </button>
        </div>
      </div>

      {/* Issue cards list */}
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {filteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-10 text-center">
            <CheckCircle2 className="h-9 w-9 text-emerald-400" />
            <p className="mt-2 text-sm font-semibold text-emerald-200">
              {issues.length === 0
                ? 'No issues detected!'
                : `No ${filter} issues found`}
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              {issues.length === 0
                ? 'Your code passed syntax, security, bug, and readability checks cleanly.'
                : 'Try switching back to "All" to inspect findings in other categories.'}
            </p>
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const meta = CATEGORY_META[issue.category] || CATEGORY_META.quality;
            const Icon = meta.icon;
            const isActive = focusedLine === issue.line;

            return (
              <div
                key={issue.id}
                onClick={() => onSelectLine(issue.line)}
                className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-500/10 shadow-md shadow-indigo-950/30'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                  >
                    <Icon className="h-3 w-3" />
                    {meta.label}
                  </span>

                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      SEVERITY_STYLE[issue.severity] || SEVERITY_STYLE.low
                    }`}
                  >
                    {issue.severity}
                  </span>

                  {issue.source === 'ai' && (
                    <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-[10px] font-semibold text-purple-300">
                      AI Insight
                    </span>
                  )}

                  {issue.autoFixable && (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      Auto-fixable
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLine(issue.line);
                    }}
                    className="ml-auto inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-medium text-cyan-300 hover:bg-slate-700"
                  >
                    <MapPin className="h-3 w-3" />
                    Line {issue.line}
                  </button>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-slate-100">{issue.title}</h3>

                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {explainMode === 'simple'
                    ? issue.simpleExplanation
                    : issue.technicalExplanation}
                </p>

                {issue.snippet && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800/90 bg-slate-900/90 px-2.5 py-1.5 font-mono text-[11px] text-rose-200/90">
                    {issue.snippet}
                  </pre>
                )}

                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-900/75 p-2.5 text-[11px] leading-relaxed text-slate-300">
                    <div className="mb-1 flex items-center gap-1 font-semibold text-amber-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Why it matters
                    </div>
                    {issue.whyItMatters}
                  </div>
                  <div className="rounded-xl bg-slate-900/75 p-2.5 text-[11px] leading-relaxed text-slate-300">
                    <div className="mb-1 flex items-center gap-1 font-semibold text-emerald-300">
                      <Wrench className="h-3.5 w-3.5" />
                      How to fix
                    </div>
                    {issue.howToFix}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
