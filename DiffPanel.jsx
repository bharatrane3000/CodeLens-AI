import React, { useState } from 'react';
import { Check, Copy, Download, Sparkles, Wand2, Columns2, FileDiff, FileCheck2 } from 'lucide-react';
import { renderHighlightedLine } from '../utils/syntaxHighlight.jsx';

const EXT_MAP = {
  python: 'py',
  javascript: 'js',
  typescript: 'ts',
  c: 'c',
  cpp: 'cpp',
  java: 'java',
  sql: 'sql',
  html: 'html',
  json: 'json',
};

export default function DiffPanel({ result, originalCode, filename, onApplyFix }) {
  const [viewMode, setViewMode] = useState('unified');
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const { improvedCode, appliedFixes = [], diff = [], hasImprovements, language } = result;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(improvedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  function handleDownload() {
    const ext = EXT_MAP[language] || 'txt';
    const outName = filename ? `improved_${filename}` : `improved_code.${ext}`;
    const blob = new Blob([improvedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = outName;
    link.click();
    URL.revokeObjectURL(url);
  }

  const origLines = originalCode.split(/\r?\n/);
  const nextLines = improvedCode.split(/\r?\n/);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex rounded-lg border border-slate-700/80 bg-slate-950 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('unified')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
              viewMode === 'unified'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileDiff className="h-3.5 w-3.5" />
            Diff
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
              viewMode === 'split'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setViewMode('clean')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
              viewMode === 'clean'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Improved Code
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>

          {hasImprovements && (
            <button
              type="button"
              onClick={() => onApplyFix(improvedCode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-500"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Apply Fix & Re-Score
            </button>
          )}
        </div>
      </div>

      {/* Summary of applied fixes */}
      {appliedFixes.length > 0 ? (
        <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Improvements Included ({appliedFixes.length})
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {appliedFixes.map((fix, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{fix}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
          {result.issues.length === 0
            ? 'No changes needed — your submitted code is already clean.'
            : 'Remaining findings require your domain logic or intent (see "How to fix" in the Issues tab, or connect a Gemini/OpenAI key in Engine Settings for full AI rewriting).'}
        </div>
      )}

      {/* Code / Diff surface */}
      <div className="mt-3 flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 font-mono text-[12px] leading-6">
        {viewMode === 'unified' && (
          <div className="min-w-max py-2">
            {diff.map((op, idx) => {
              const rowClass =
                op.type === 'added'
                  ? 'bg-emerald-500/12 text-emerald-200'
                  : op.type === 'removed'
                    ? 'bg-rose-500/12 text-rose-200'
                    : 'text-slate-400';
              const prefix = op.type === 'added' ? '+' : op.type === 'removed' ? '-' : ' ';
              return (
                <div key={idx} className={`flex px-3 ${rowClass}`}>
                  <span className="w-8 shrink-0 select-none text-right text-slate-600">
                    {op.oldLine ?? ''}
                  </span>
                  <span className="w-8 shrink-0 select-none text-right text-slate-600">
                    {op.newLine ?? ''}
                  </span>
                  <span className="w-5 shrink-0 select-none text-center font-bold">{prefix}</span>
                  <span className="whitespace-pre">{op.content}</span>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'split' && (
          <div className="grid min-h-full grid-cols-1 divide-y divide-slate-800 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="overflow-x-auto py-2">
              <div className="border-b border-slate-800 px-3 pb-1.5 font-sans text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                Original Code
              </div>
              {origLines.map((line, i) => (
                <div key={i} className="flex px-3 text-slate-400">
                  <span className="w-8 shrink-0 select-none pr-2 text-right text-slate-600">{i + 1}</span>
                  <span className="whitespace-pre">{renderHighlightedLine(line)}</span>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto py-2">
              <div className="border-b border-slate-800 px-3 pb-1.5 font-sans text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                Suggested Improved Code
              </div>
              {nextLines.map((line, i) => (
                <div
                  key={i}
                  className={`flex px-3 ${
                    origLines[i] !== line ? 'bg-emerald-500/10 text-emerald-200' : 'text-slate-300'
                  }`}
                >
                  <span className="w-8 shrink-0 select-none pr-2 text-right text-slate-600">{i + 1}</span>
                  <span className="whitespace-pre">{renderHighlightedLine(line)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {viewMode === 'clean' && (
          <div className="min-w-max py-2">
            {nextLines.map((line, i) => (
              <div key={i} className="flex px-3 text-slate-200">
                <span className="w-9 shrink-0 select-none pr-3 text-right text-slate-600">{i + 1}</span>
                <span className="whitespace-pre">{renderHighlightedLine(line)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
