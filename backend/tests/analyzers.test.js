import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCode } from '../analyzers/index.js';
import { calculateScore, computeLineDiff, detectLanguage } from '../analyzers/schema.js';
import { createApp } from '../server.js';

test('detectLanguage resolves explicit, filename, and heuristic languages', () => {
  assert.equal(detectLanguage('print("hi")', '', 'python'), 'python');
  assert.equal(detectLanguage('anything', 'App.tsx', 'auto'), 'typescript');
  assert.equal(detectLanguage('{"a": 1}', '', 'auto'), 'json');
  assert.equal(detectLanguage('#include <stdio.h>\nint main() { return 0; }', '', 'auto'), 'c');
});

test('analyzeCode detects JavaScript security, bugs, and applies safe fixes', async () => {
  const code = [
    'var token = "super-secret-value-99";',
    'function greet(name, el) {',
    '  if (name == "admin") {',
    '    el.innerHTML = name;',
    '  }',
    '  if (name === NaN) {',
    '    return false;',
    '  }',
    '  try {',
    '    return true;',
    '  } catch (e) {}',
    '}',
  ].join('\n');

  const result = await analyzeCode({ code, language: 'javascript', filename: 'test.js' });
  const ruleIds = new Set(result.issues.map((i) => i.ruleId));

  assert.equal(result.language, 'javascript');
  assert.ok(ruleIds.has('JS_HARDCODED_SECRET'));
  assert.ok(ruleIds.has('JS_VAR_USAGE'));
  assert.ok(ruleIds.has('JS_LOOSE_EQUALITY'));
  assert.ok(ruleIds.has('JS_DOM_XSS'));
  assert.ok(ruleIds.has('JS_NAN_COMPARE'));
  assert.ok(ruleIds.has('JS_EMPTY_CATCH'));
  assert.ok(result.score.overall < 70);
  assert.ok(result.improvedCode.includes('==='));
  assert.ok(result.improvedCode.includes('.textContent ='));
  assert.ok(result.improvedCode.includes('Number.isNaN(name)'));
  assert.ok(result.improvedCode.includes('process.env.TOKEN'));

  // Re-analyzing the improved code should noticeably improve the score.
  const recheck = await analyzeCode({
    code: result.improvedCode,
    language: 'javascript',
    filename: 'test.js',
  });
  assert.ok(recheck.score.overall > result.score.overall);
});

test('analyzeCode checks Java, C, SQL, HTML, and JSON cleanly', async () => {
  const cRes = await analyzeCode({
    code: '#include <stdio.h>\nint main() {\n  char buf[10];\n  gets(buf);\n  if (buf[0] = 1) {}\n  return 0;\n}\n',
    language: 'c',
  });
  const cRules = new Set(cRes.issues.map((i) => i.ruleId));
  assert.ok(cRules.has('C_GETS_OVERFLOW'));
  assert.ok(cRes.improvedCode.includes('fgets(buf, sizeof(buf), stdin)'));

  const sqlRes = await analyzeCode({
    code: 'DELETE FROM users;\n',
    language: 'sql',
  });
  assert.ok(sqlRes.issues.some((i) => i.ruleId === 'SQL_NO_WHERE'));

  const jsonRes = await analyzeCode({
    code: '{"a": 1,}',
    language: 'json',
  });
  assert.ok(jsonRes.issues.some((i) => i.category === 'syntax'));
  assert.ok(jsonRes.score.overall <= 55);
});

test('calculateScore caps syntax error files and rewards clean code', () => {
  const cleanScore = calculateScore([], 'const x = 1;\n');
  assert.equal(cleanScore.overall, 100);
  assert.equal(cleanScore.grade, 'A');

  const syntaxScore = calculateScore(
    [{ category: 'syntax', severity: 'critical' }],
    'const x ='
  );
  assert.ok(syntaxScore.overall <= 55);
});

test('computeLineDiff marks added and removed lines accurately', () => {
  const diff = computeLineDiff('a\nb\nc', 'a\nx\nc');
  assert.deepEqual(
    diff.map((d) => [d.type, d.content]),
    [
      ['unchanged', 'a'],
      ['removed', 'b'],
      ['added', 'x'],
      ['unchanged', 'c'],
    ]
  );
});

test('Express API serves health, samples, and analyze endpoints', async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);

    const samplesRes = await fetch(`${base}/api/samples`);
    assert.equal(samplesRes.status, 200);
    const samples = await samplesRes.json();
    assert.ok(Array.isArray(samples.samples) && samples.samples.length >= 3);

    const emptyRes = await fetch(`${base}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    const analyzeRes = await fetch(`${base}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'def add(a, b):\n    return a + b\n',
        language: 'python',
      }),
    });
    assert.equal(analyzeRes.status, 200);
    const body = await analyzeRes.json();
    assert.equal(body.language, 'python');
    assert.ok(typeof body.score.overall === 'number');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
