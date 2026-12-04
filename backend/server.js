import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeCode } from './analyzers/index.js';
import { SUPPORTED_LANGUAGES } from './analyzers/schema.js';
import { CODE_SAMPLES } from './samples.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Loads key=value pairs from .env if present without overriding existing environment variables.
 */
function loadLocalEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env) && val) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supportedLanguages: SUPPORTED_LANGUAGES,
      serverAiConfigured: {
        gemini: Boolean(process.env.GEMINI_API_KEY),
        openai: Boolean(process.env.OPENAI_API_KEY),
      },
    });
  });

  app.get('/api/samples', (_req, res) => {
    res.json({ samples: CODE_SAMPLES });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { code, language = 'auto', filename = '', aiConfig = {} } = req.body || {};

      if (typeof code !== 'string') {
        return res.status(400).json({ error: 'Request must include a "code" string.' });
      }
      if (!code.trim()) {
        return res.status(400).json({ error: 'Please paste or upload some source code to analyze.' });
      }
      if (code.length > 350_000) {
        return res.status(413).json({ error: 'Submitted code exceeds the 350 KB limit.' });
      }

      const result = await analyzeCode({ code, language, filename, aiConfig });
      return res.json(result);
    } catch (err) {
      return res.status(500).json({
        error: err.message || 'Failed to analyze submitted code.',
      });
    }
  });

  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`CodeLens AI backend listening on http://localhost:${port}`);
  });
}
