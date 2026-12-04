import React from 'react';

const KEYWORDS = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally',
  'with', 'as', 'import', 'from', 'pass', 'break', 'continue', 'raise', 'in', 'is', 'not',
  'and', 'or', 'True', 'False', 'None', 'async', 'await', 'lambda', 'yield',
  'function', 'const', 'let', 'var', 'export', 'default', 'switch', 'case', 'throw',
  'catch', 'new', 'typeof', 'instanceof', 'true', 'false', 'null', 'undefined',
  'public', 'private', 'protected', 'static', 'void', 'int', 'char', 'float', 'double',
  'boolean', 'struct', 'include', 'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE',
  'SET', 'DELETE', 'CREATE', 'TABLE', 'AND', 'OR', 'NOT', 'NULL', 'VALUES',
  'select', 'from', 'where', 'insert', 'into', 'update', 'set', 'delete', 'create', 'table',
]);

const BUILTINS = new Set([
  'print', 'len', 'range', 'open', 'dict', 'list', 'set', 'str', 'int', 'float', 'Exception',
  'console', 'document', 'window', 'Number', 'Math', 'JSON', 'Promise', 'Array', 'Object',
  'process', 'os', 'ast', 'logging', 'sqlite3', 'printf', 'fgets', 'gets', 'strcpy', 'system',
  'PreparedStatement', 'Statement', 'Connection', 'ResultSet', 'String',
]);

const TOKEN_COLORS = {
  comment: 'text-slate-500',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  keyword: 'text-violet-300',
  builtin: 'text-cyan-300',
  tag: 'text-sky-300',
  plain: 'text-slate-100',
};

const LINE_TOKEN_RE =
  /(#.*$|\/\/.*$|--\s.*$|f?(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|<\/?[A-Za-z][A-Za-z0-9-]*\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

/**
 * Splits a single line into color-coded spans without altering font metrics or character widths.
 */
export function renderHighlightedLine(lineText = '') {
  if (!lineText) return ' ';

  const parts = [];
  let lastIndex = 0;
  LINE_TOKEN_RE.lastIndex = 0;
  let match;

  while ((match = LINE_TOKEN_RE.exec(lineText)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: lineText.slice(lastIndex, match.index),
        type: 'plain',
      });
    }

    const token = match[0];
    let type = 'plain';
    if (token.startsWith('#') || token.startsWith('//') || token.startsWith('--')) {
      type = 'comment';
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`') ||
      token.startsWith('f"') ||
      token.startsWith("f'")
    ) {
      type = 'string';
    } else if (token.startsWith('<')) {
      type = 'tag';
    } else if (/^\d/.test(token)) {
      type = 'number';
    } else if (KEYWORDS.has(token)) {
      type = 'keyword';
    } else if (BUILTINS.has(token)) {
      type = 'builtin';
    }

    parts.push({ text: token, type });
    lastIndex = match.index + token.length;
  }

  if (lastIndex < lineText.length) {
    parts.push({ text: lineText.slice(lastIndex), type: 'plain' });
  }

  return parts.map((part, idx) => (
    <span key={idx} className={TOKEN_COLORS[part.type]}>
      {part.text}
    </span>
  ));
}
