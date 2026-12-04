import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Play,
  Trash2,
  FileCode2,
  Eye,
  Code2,
  AlertOctagon,
  ShieldAlert,
  Bug,
  Sparkles,
} from 'lucide-react';
import { renderHighlightedLine } from '../utils/syntaxHighlight.jsx';

const LANGUAGES = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'java', label: 'Java' },
  { value: 'sql', label: 'SQL' },
  { value: 'html', label: 'HTML' },
  { value: 'json', label: 'JSON' },
];

const ACCEPTED_EXTENSIONS = '.py,.js,.mjs,.cjs,.jsx,.ts,.tsx,.c,.h,.cpp,.cc,.hpp,.java,.sql,.html,.htm,.css,.json,.txt';

function getLineHighlightStyle(issuesOnLine) {
  if (!issuesOnLine || issuesOnLine.length === 0) return null;
  const hasCriticalOrSyntax = issuesOnLine.some(
    (i) => i.severity === 'critical' || i.category === 'syntax'
  );
  const hasSecurity = issuesOnLine.some((i) => i.category === 'security');
  const hasBug = issuesOnLine.some((i) => i.category === 'bug');

  if (hasCriticalOrSyntax) {
    return {
      row: 'bg-rose-500/18 border-l-2 border-rose-500',
      dot: 'bg-rose-500',
      pill: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    };
  }
  if (hasSecurity) {
    return {
      row: 'bg-orange-500/16 border-l-2 border-orange-500',
      dot: 'bg-orange-500',
      pill: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    };
  }
  if (hasBug) {
    return {
      row: 'bg-amber-500/14 border-l-2 border-amber-400',
      dot: 'bg-amber-400',
      pill: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    };
  }
  return {
    row: 'bg-sky-500/12 border-l-2 border-sky-400',
    dot: 'bg-sky-400',
    pill: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  };
}

function CategoryMiniIcon({ category }) {
  if (category === 'syntax') return <AlertOctagon className="h-3.5 w-3.5 text-rose-400" />;
  if (category === 'security') return <ShieldAlert className="h-3.5 w-3.5 text-orange-400" />;
  if (category === 'bug') return <Bug className="h-3.5 w-3.5 text-amber-400" />;
  return <Sparkles className="h-3.5 w-3.5 text-sky-400" />;
}

export default function CodeEditorPanel({
  code,
  onChangeCode,
  language,
  onChangeLanguage,
  filename,
  onUploadFile,
  onClear,
  onAnalyze,
  loading,
  issues,
  focusedLine,
  onSelectLine,
  explainMode,
}) {
  const [viewMode, setViewMode] = useState('editor');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);
  const backdropRef = useRef(null);
  const inspectorContainerRef = useRef(null);

  const lines = useMemo(() => code.split(/\r?\n/), [code]);

  const issuesByLine = useMemo(() => {
    const map = new Map();
    for (const issue of issues || []) {
      const start = Math.max(1, issue.line || 1);
      if (!map.has(start)) map.set(start, []);
      map.get(start).push(issue);
    }
    return map;
  }, [issues]);

  // Scroll to focusedLine whenever the user clicks an issue card
  useEffect(() => {
    if (!focusedLine) return;
    const targetTop = Math.max(0, (focusedLine - 4) * 24);
    if (viewMode === 'editor' && textareaRef.current) {
      textareaRef.current.scrollTo({ top: targetTop, behavior: 'smooth' });
    } else if (viewMode === 'annotated' && inspectorContainerRef.current) {
      const rowEl = inspectorContainerRef.current.querySelector(`[data-line="${focusedLine}"]`);
      if (rowEl) {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [focusedLine, viewMode]);

  function handleEditorScroll(e) {
    const { scrollTop, scrollLeft } = e.target;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
    if (backdropRef.current) {
      backdropRef.current.scrollTop = scrollTop;
      backdropRef.current.scrollLeft = scrollLeft;
    }
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onAnalyze();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = language === 'python' ? '    ' : '  ';
      const nextValue = code.slice(0, start) + indent + code.slice(end);
      onChangeCode(nextValue);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + indent.length;
      });
    }
  }

  function readUploadedFile(file) {
    if (!file) return;
    if (file.size > 350_000) {
      alert('File is larger than 350 KB. Please choose a smaller source file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onUploadFile(String(reader.result || ''), file.name);
    };
    reader.readAsText(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) readUploadedFile(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className="relative flex h-full min-h-[540px] flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 shadow-xl shadow-black/25"
    >
      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400 bg-slate-950/90 backdrop-blur-sm">
          <Upload className="h-10 w-10 text-indigo-400" />
          <p className="mt-2 text-sm font-semibold text-indigo-200">Drop your source code file here</p>
          <p className="text-xs text-slate-400">Supports .py, .js, .ts, .c, .cpp, .java, .sql, .html, .json</p>
        </div>
      )}

      {/* Editor top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-indigo-500"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) readUploadedFile(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5 text-indigo-400" />
            Upload File
          </button>

          {filename && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1 text-xs text-slate-300">
              <FileCode2 className="h-3.5 w-3.5 text-cyan-400" />
              {filename}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle Edit vs Annotated Inspector */}
          <div className="flex rounded-lg border border-slate-700/80 bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                viewMode === 'editor'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode('annotated')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                viewMode === 'annotated'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Annotated
            </button>
          </div>

          <button
            type="button"
            onClick={onClear}
            title="Clear code"
            className="rounded-lg border border-slate-700/80 p-1.5 text-slate-400 transition hover:border-slate-600 hover:bg-slate-800 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Editor or Annotated Inspector Area */}
      {viewMode === 'editor' ? (
        <div className="relative flex flex-1 overflow-hidden bg-slate-950/85">
          {/* Line number gutter with severity markers */}
          <div
            ref={gutterRef}
            className="w-14 shrink-0 select-none overflow-hidden border-r border-slate-800/80 bg-slate-950 py-3 text-right font-mono text-[12px] leading-[24px] text-slate-500"
          >
            {lines.map((_, idx) => {
              const lineNum = idx + 1;
              const lineIssues = issuesByLine.get(lineNum);
              const tone = getLineHighlightStyle(lineIssues);
              const isFocused = focusedLine === lineNum;
              return (
                <button
                  key={lineNum}
                  type="button"
                  onClick={() => onSelectLine(lineNum)}
                  title={
                    lineIssues
                      ? `${lineIssues.length} issue(s) on line ${lineNum}: ${lineIssues.map((i) => i.title).join('; ')}`
                      : `Line ${lineNum}`
                  }
                  className={`flex h-[24px] w-full items-center justify-end gap-1.5 pr-2 transition ${
                    isFocused ? 'bg-indigo-500/20 text-indigo-200 font-semibold' : 'hover:text-slate-300'
                  }`}
                >
                  {tone && <span className={`h-2 w-2 rounded-full ${tone.dot}`} />}
                  <span>{lineNum}</span>
                </button>
              );
            })}
          </div>

          {/* Synchronized highlight backdrop + editable textarea */}
          <div className="relative flex-1 overflow-hidden">
            <div
              ref={backdropRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden py-3"
            >
              <div className="min-w-full w-max">
                {lines.map((lineText, idx) => {
                  const lineNum = idx + 1;
                  const tone = getLineHighlightStyle(issuesByLine.get(lineNum));
                  const isFocused = focusedLine === lineNum;
                  return (
                    <div
                      key={lineNum}
                      className={`h-[24px] px-4 font-mono text-[13px] leading-[24px] whitespace-pre ${
                        tone ? tone.row : 'border-l-2 border-transparent'
                      } ${isFocused ? 'ring-1 ring-inset ring-indigo-400/70 bg-indigo-500/15' : ''}`}
                    >
                      {code ? renderHighlightedLine(lineText) : ' '}
                    </div>
                  );
                })}
              </div>
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onChangeCode(e.target.value)}
              onScroll={handleEditorScroll}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              placeholder="Paste your Python, JavaScript, TypeScript, C, C++, Java, SQL, HTML, or JSON code here — or drag & drop a file..."
              className="code-font relative z-10 h-full w-full resize-none overflow-auto bg-transparent px-4 py-3 text-[13px] leading-[24px] whitespace-pre text-transparent caret-indigo-400 selection:bg-indigo-500/35 outline-none placeholder:text-slate-600"
            />
          </div>
        </div>
      ) : (
        <div
          ref={inspectorContainerRef}
          className="flex-1 overflow-auto bg-slate-950/90 py-2 font-mono text-[13px]"
        >
          {lines.map((lineText, idx) => {
            const lineNum = idx + 1;
            const lineIssues = issuesByLine.get(lineNum) || [];
            const tone = getLineHighlightStyle(lineIssues);
            const isFocused = focusedLine === lineNum;

            return (
              <div key={lineNum} data-line={lineNum}>
                <div
                  onClick={() => lineIssues.length > 0 && onSelectLine(lineNum)}
                  className={`flex min-h-[24px] items-start px-3 py-0.5 ${
                    tone ? `${tone.row} cursor-pointer` : 'border-l-2 border-transparent'
                  } ${isFocused ? 'ring-1 ring-inset ring-indigo-400' : ''}`}
                >
                  <span className="w-10 shrink-0 select-none pr-3 text-right text-xs leading-6 text-slate-500">
                    {lineNum}
                  </span>
                  <pre className="flex-1 overflow-x-auto whitespace-pre leading-6 text-slate-200">
                    {renderHighlightedLine(lineText)}
                  </pre>
                </div>

                {lineIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`mx-4 my-1.5 rounded-xl border px-3 py-2 font-sans text-xs ${
                      tone?.pill || 'border-slate-700 bg-slate-900 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CategoryMiniIcon category={issue.category} />
                      <span>{issue.title}</span>
                      <span className="ml-auto rounded bg-black/25 px-1.5 py-0.5 text-[10px] uppercase">
                        {issue.severity}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-200/95">
                      {explainMode === 'simple' ? issue.simpleExplanation : issue.technicalExplanation}
                    </p>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/95 px-4 py-2.5">
        <div className="text-xs text-slate-400">
          {lines.length} lines • Tip: Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-300">Ctrl+Enter</kbd> to analyze
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={loading || !code.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:from-indigo-500 hover:to-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className={`h-3.5 w-3.5 ${loading ? 'animate-pulse' : ''}`} />
          {loading ? 'Analyzing Code...' : 'Analyze Code'}
        </button>
      </div>
    </div>
  );
}
