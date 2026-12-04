import { CATEGORIES, SEVERITIES, makeIssue, getLineSnippet } from './schema.js';

const SECRET_ASSIGN_RE =
  /\b(password|passwd|pwd|secret|api_?key|auth_?token|private_?key)\s*=\s*"([^"]+)"/i;

/**
 * Checks structural delimiter balance (braces, parens, brackets, quotes, block comments).
 */
function checkBalancedDelimiters(code, lines, issues) {
  const stack = [];
  const pairs = { '(': ')', '[': ']', '{': '}' };
  const closing = { ')': '(', ']': '[', '}': '{' };

  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let blockCommentStartLine = 1;
  let lineNum = 1;
  let col = 0;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === '\n') {
      if (inSingle || inDouble) {
        issues.push(
          makeIssue({
            ruleId: 'GEN_UNCLOSED_STRING',
            category: CATEGORIES.SYNTAX,
            severity: SEVERITIES.CRITICAL,
            line: lineNum,
            column: col || 1,
            title: 'Unclosed string quote',
            simpleExplanation: `A text quote on line ${lineNum} was opened and never closed before the end of the line.`,
            technicalExplanation: 'Unterminated string literal before newline.',
            whyItMatters: 'Missing quotes break compilation or cause the rest of the file to parse incorrectly.',
            howToFix: 'Add the matching closing quote at the end of the string.',
            snippet: getLineSnippet(lines, lineNum),
          })
        );
        inSingle = false;
        inDouble = false;
      }
      lineNum += 1;
      col = 0;
      continue;
    }

    col += 1;

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
        col += 1;
      }
      continue;
    }

    if (inSingle) {
      if (ch === '\\') {
        i += 1;
        col += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      if (ch === '\\') {
        i += 1;
        col += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i + 1 < code.length && code[i + 1] !== '\n') {
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      blockCommentStartLine = lineNum;
      i += 1;
      col += 1;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }

    if (pairs[ch]) {
      stack.push({ ch, line: lineNum, col });
    } else if (closing[ch]) {
      if (stack.length === 0 || stack[stack.length - 1].ch !== closing[ch]) {
        issues.push(
          makeIssue({
            ruleId: 'GEN_UNMATCHED_CLOSING',
            category: CATEGORIES.SYNTAX,
            severity: SEVERITIES.CRITICAL,
            line: lineNum,
            column: col,
            title: `Unexpected closing '${ch}'`,
            simpleExplanation: `Found '${ch}' on line ${lineNum} with no matching opening '${closing[ch]}'.`,
            technicalExplanation: `Unmatched closing delimiter '${ch}'.`,
            whyItMatters: 'Mismatched brackets or braces prevent the compiler/parser from building the program.',
            howToFix: `Remove the extra '${ch}' or add the missing '${closing[ch]}' earlier.`,
            snippet: getLineSnippet(lines, lineNum),
          })
        );
      } else {
        stack.pop();
      }
    }
  }

  if (inBlockComment) {
    issues.push(
      makeIssue({
        ruleId: 'GEN_UNCLOSED_COMMENT',
        category: CATEGORIES.SYNTAX,
        severity: SEVERITIES.HIGH,
        line: blockCommentStartLine,
        title: 'Unclosed /* comment */ block',
        simpleExplanation: `A block comment opened with '/*' on line ${blockCommentStartLine} was never closed with '*/'.`,
        technicalExplanation: 'Unterminated multi-line block comment.',
        whyItMatters: 'Everything after /* gets treated as a comment and ignored by the compiler.',
        howToFix: "Add '*/' where the comment is meant to end.",
        snippet: getLineSnippet(lines, blockCommentStartLine),
      })
    );
  }

  for (const leftover of stack) {
    issues.push(
      makeIssue({
        ruleId: 'GEN_UNCLOSED_BRACKET',
        category: CATEGORIES.SYNTAX,
        severity: SEVERITIES.CRITICAL,
        line: leftover.line,
        column: leftover.col,
        title: `Unclosed '${leftover.ch}'`,
        simpleExplanation: `'${leftover.ch}' opened on line ${leftover.line} is missing its matching '${pairs[leftover.ch]}'.`,
        technicalExplanation: `Unclosed delimiter '${leftover.ch}' opened at line ${leftover.line}.`,
        whyItMatters: 'All opened brackets and braces must be closed for the program to parse.',
        howToFix: `Add '${pairs[leftover.ch]}' at the end of the matching block or expression.`,
        snippet: getLineSnippet(lines, leftover.line),
      })
    );
  }
}

function analyzeJson(code, lines) {
  const issues = [];
  let improvedCode = code;
  const appliedFixes = [];

  try {
    const parsed = JSON.parse(code);
    const formatted = JSON.stringify(parsed, null, 2);
    if (formatted !== code.trim()) {
      improvedCode = formatted;
      appliedFixes.push('Formatted JSON cleanly with 2-space indentation.');
    }
  } catch (err) {
    const msg = err.message || 'Invalid JSON syntax';
    const posMatch = msg.match(/position\s+(\d+)/i);
    let line = 1;
    let column = 1;
    if (posMatch) {
      const pos = Number(posMatch[1]);
      const slice = code.slice(0, pos);
      const parts = slice.split(/\r?\n/);
      line = parts.length;
      column = parts[parts.length - 1].length + 1;
    }

    issues.push(
      makeIssue({
        ruleId: 'JSON_SYNTAX_ERROR',
        category: CATEGORIES.SYNTAX,
        severity: SEVERITIES.CRITICAL,
        line,
        column,
        title: 'Invalid JSON syntax',
        simpleExplanation: `JSON could not be parsed near line ${line}: ${msg}.`,
        technicalExplanation: msg,
        whyItMatters: 'JSON is strict — trailing commas, single quotes, or missing quotes cause parsers to reject the whole file.',
        howToFix: 'Use double quotes " around all keys and text values, and remove any trailing commas.',
        snippet: getLineSnippet(lines, line),
      })
    );
  }

  return {
    issues,
    metrics: {
      lines: lines.length,
      nonEmptyLines: lines.filter((l) => l.trim().length > 0).length,
      functions: 0,
      classes: 0,
      maxNesting: 0,
    },
    improvedCode,
    appliedFixes,
  };
}

/**
 * Analyzes C, C++, Java, SQL, HTML, CSS, and JSON files.
 */
export function analyzeGenericLanguage(code, language = 'c') {
  const lines = code.split(/\r?\n/);
  if (language === 'json') {
    return analyzeJson(code, lines);
  }

  const issues = [];
  const appliedFixes = [];
  const outLines = [...lines];

  if (['c', 'cpp', 'java', 'css'].includes(language)) {
    checkBalancedDelimiters(code, lines, issues);
  }

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('--')) return;

    // Shared hardcoded secret detection
    const secMatch = trimmed.match(SECRET_ASSIGN_RE);
    if (secMatch && secMatch[2].toLowerCase() !== 'changeme') {
      issues.push(
        makeIssue({
          ruleId: 'GEN_HARDCODED_SECRET',
          category: CATEGORIES.SECURITY,
          severity: SEVERITIES.CRITICAL,
          line: lineNum,
          title: `Hardcoded credential in '${secMatch[1]}'`,
          simpleExplanation: `A password or secret key is hardcoded on line ${lineNum}.`,
          technicalExplanation: `Sensitive literal assigned to '${secMatch[1]}'.`,
          whyItMatters: 'Hardcoded credentials can be extracted directly from source code or compiled binaries.',
          howToFix: 'Load secrets from environment variables or a secure configuration vault.',
          snippet: trimmed,
        })
      );
    }

    if (language === 'c' || language === 'cpp') {
      if (/\bgets\s*\(/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'C_GETS_OVERFLOW',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.CRITICAL,
            line: lineNum,
            title: 'Critical buffer overflow risk: gets()',
            simpleExplanation: `Line ${lineNum} uses gets(), which has no limit on how many characters it reads.`,
            technicalExplanation: 'gets() performs unbounded writes into a stack/heap buffer (removed in C11).',
            whyItMatters: 'Typing more characters than the buffer holds crashes the program or lets attackers hijack execution.',
            howToFix: 'Use fgets(buffer, sizeof(buffer), stdin) instead.',
            snippet: trimmed,
            autoFixable: true,
          })
        );
        outLines[idx] = outLines[idx].replace(/\bgets\s*\(\s*([A-Za-z_]\w*)\s*\)/g, 'fgets($1, sizeof($1), stdin)');
        if (outLines[idx] !== rawLine) {
          appliedFixes.push(`Line ${lineNum}: replaced unsafe gets() with bounded fgets().`);
        }
      }

      if (/\b(strcpy|strcat|sprintf)\s*\(/.test(trimmed)) {
        const fn = trimmed.match(/\b(strcpy|strcat|sprintf)\b/)[1];
        issues.push(
          makeIssue({
            ruleId: 'C_UNSAFE_STRING_FN',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.HIGH,
            line: lineNum,
            title: `Unsafe C string function '${fn}()'`,
            simpleExplanation: `Line ${lineNum} uses ${fn}(), which copies text without checking the destination buffer size.`,
            technicalExplanation: `Unbounded string copy via ${fn}() can overflow destination memory.`,
            whyItMatters: 'Buffer overflows corrupt nearby variables, crash the app, and create serious security exploits.',
            howToFix: `Use size-bounded alternatives like snprintf() or strncpy() / strncat().`,
            snippet: trimmed,
          })
        );
      }

      if (/\bsystem\s*\(/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'C_SYSTEM_CMD',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.HIGH,
            line: lineNum,
            title: "Shell command execution via 'system()'",
            simpleExplanation: `Line ${lineNum} invokes a system shell using system().`,
            technicalExplanation: 'system() spawns a command shell and is vulnerable to command injection and PATH hijacking.',
            whyItMatters: 'User-controlled inputs or environment variables can run unexpected programs.',
            howToFix: 'Use native C/C++ library functions or execve() with fixed arguments instead of system().',
            snippet: trimmed,
          })
        );
      }

      if (/\b(if|while)\s*\(\s*[A-Za-z_]\w*\s*=\s*[^=]/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'C_ASSIGN_IN_COND',
            category: CATEGORIES.BUG,
            severity: SEVERITIES.HIGH,
            line: lineNum,
            title: "Used '=' instead of '==' in condition",
            simpleExplanation: `Line ${lineNum} uses a single '=' inside an if/while check, assigning a value instead of comparing.`,
            technicalExplanation: 'Assignment operator inside boolean conditional expression.',
            whyItMatters: 'The condition evaluates the assigned value instead of testing equality, causing logic bugs.',
            howToFix: "Replace '=' with '==' when comparing two values.",
            snippet: trimmed,
            autoFixable: true,
          })
        );
        outLines[idx] = outLines[idx].replace(/(\b(?:if|while)\s*\(\s*[A-Za-z_]\w*\s*)=(?!=)/, '$1==');
        if (outLines[idx] !== rawLine) {
          appliedFixes.push(`Line ${lineNum}: replaced '=' with '==' in conditional check.`);
        }
      }
    }

    if (language === 'java') {
      if (/\bexecuteQuery\s*\(.*\+|executeUpdate\s*\(.*\+/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'JAVA_SQLI',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.CRITICAL,
            line: lineNum,
            title: 'SQL Injection via string concatenation',
            simpleExplanation: `Line ${lineNum} builds a SQL query using '+' string joining instead of PreparedStatement parameters.`,
            technicalExplanation: 'Dynamic SQL string concatenation inside JDBC Statement execution.',
            whyItMatters: 'Attackers can alter the SQL command through user input to read or destroy database data.',
            howToFix: 'Use PreparedStatement with ? placeholders and setString()/setInt().',
            snippet: trimmed,
          })
        );
      }

      if (/\b[A-Za-z_]\w*\s*==\s*"[^"]*"|"[^"]*"\s*==\s*[A-Za-z_]\w*/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'JAVA_STRING_EQ',
            category: CATEGORIES.BUG,
            severity: SEVERITIES.HIGH,
            line: lineNum,
            title: "Comparing Java Strings with '=='",
            simpleExplanation: `Line ${lineNum} compares text with '==', which checks if two strings are the exact same object in memory rather than having matching letters.`,
            technicalExplanation: 'Reference equality operator == used on java.lang.String.',
            whyItMatters: 'Strings created from user input or files will fail == checks even when the characters are identical.',
            howToFix: 'Use "literal".equals(variable) instead.',
            snippet: trimmed,
            autoFixable: true,
          })
        );
        outLines[idx] = outLines[idx].replace(/([A-Za-z_]\w*)\s*==\s*("[^"]*")/g, '$2.equals($1)');
        if (outLines[idx] !== rawLine) {
          appliedFixes.push(`Line ${lineNum}: replaced String '==' comparison with .equals().`);
        }
      }

      if (/catch\s*\([^)]+\)\s*\{\s*\}/.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'JAVA_EMPTY_CATCH',
            category: CATEGORIES.BUG,
            severity: SEVERITIES.MEDIUM,
            line: lineNum,
            title: 'Empty catch block swallows exception',
            simpleExplanation: `The catch block on line ${lineNum} catches an exception and ignores it.`,
            technicalExplanation: 'Empty catch block suppresses exceptions.',
            whyItMatters: 'Failures happen silently without stack traces or error handling.',
            howToFix: 'Log the exception or wrap and rethrow it cleanly.',
            snippet: trimmed,
          })
        );
      }
    }

    if (language === 'sql') {
      if (/^\s*(DELETE\s+FROM|UPDATE\s+\w+)\b/i.test(trimmed) && !/\bWHERE\b/i.test(code)) {
        issues.push(
          makeIssue({
            ruleId: 'SQL_NO_WHERE',
            category: CATEGORIES.BUG,
            severity: SEVERITIES.CRITICAL,
            line: lineNum,
            title: 'DELETE/UPDATE without WHERE clause',
            simpleExplanation: `Line ${lineNum} modifies or deletes rows without a WHERE filter, affecting EVERY row in the table!`,
            technicalExplanation: 'Destructive DML statement lacks a WHERE predicate.',
            whyItMatters: 'Running this accidentally wipes or overwrites the entire database table.',
            howToFix: 'Add a specific WHERE condition (e.g., WHERE id = ?) before running.',
            snippet: trimmed,
          })
        );
      }
      if (/SELECT\s+\*/i.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'SQL_SELECT_STAR',
            category: CATEGORIES.QUALITY,
            severity: SEVERITIES.LOW,
            line: lineNum,
            title: 'Avoid SELECT * in queries',
            simpleExplanation: `Line ${lineNum} selects every column with '*', even columns you may not need.`,
            technicalExplanation: 'SELECT * couples code to table schema and fetches extra data.',
            whyItMatters: 'It slows down queries and can accidentally expose sensitive columns like password hashes.',
            howToFix: 'List only the specific columns you need (e.g., SELECT id, name, email).',
            snippet: trimmed,
          })
        );
      }
    }

    if (language === 'html') {
      if (/\bon\w+\s*=/i.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'HTML_INLINE_HANDLER',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.MEDIUM,
            line: lineNum,
            title: 'Inline event handler attribute',
            simpleExplanation: `Line ${lineNum} embeds JavaScript directly inside an HTML attribute (like onclick=...).`,
            technicalExplanation: 'Inline DOM event handler violates strict Content Security Policy (CSP).',
            whyItMatters: 'Inline scripts make XSS protections harder to enforce and mix logic with markup.',
            howToFix: 'Move the click logic into an external script using element.addEventListener(...).',
            snippet: trimmed,
          })
        );
      }

      if (/target\s*=\s*["']_blank["']/i.test(trimmed) && !/rel\s*=\s*["'][^"']*noopener/i.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'HTML_TABNABBING',
            category: CATEGORIES.SECURITY,
            severity: SEVERITIES.MEDIUM,
            line: lineNum,
            title: 'External link missing rel="noopener noreferrer"',
            simpleExplanation: `Line ${lineNum} opens a new tab with target="_blank" without rel="noopener noreferrer".`,
            technicalExplanation: 'Link with target="_blank" lacks noopener isolation.',
            whyItMatters: 'Older browsers let the opened site access window.opener and redirect your original tab.',
            howToFix: 'Add rel="noopener noreferrer" alongside target="_blank".',
            snippet: trimmed,
            autoFixable: true,
          })
        );
        outLines[idx] = outLines[idx].replace(
          /(target\s*=\s*["']_blank["'])/i,
          '$1 rel="noopener noreferrer"'
        );
        if (outLines[idx] !== rawLine) {
          appliedFixes.push(`Line ${lineNum}: added rel="noopener noreferrer" to target="_blank" link.`);
        }
      }

      if (/<img\b/i.test(trimmed) && !/\balt\s*=/i.test(trimmed)) {
        issues.push(
          makeIssue({
            ruleId: 'HTML_MISSING_ALT',
            category: CATEGORIES.QUALITY,
            severity: SEVERITIES.LOW,
            line: lineNum,
            title: 'Image tag missing alt description',
            simpleExplanation: `The <img> tag on line ${lineNum} has no alt="..." description.`,
            technicalExplanation: 'Image element lacks alt attribute for accessibility.',
            whyItMatters: 'Screen readers rely on alt text for visually impaired users, and it displays if the image fails to load.',
            howToFix: 'Add alt="short description of image" (or alt="" if purely decorative).',
            snippet: trimmed,
          })
        );
      }
    }
  });

  const improvedCode = outLines.join('\n');
  return {
    issues,
    metrics: {
      lines: lines.length,
      nonEmptyLines: lines.filter((l) => l.trim().length > 0).length,
      functions: 0,
      classes: 0,
      maxNesting: 0,
    },
    improvedCode,
    appliedFixes,
  };
}
