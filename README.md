# CodeLens AI — Code Assessment & Improvement Tool

An AI-powered web application that analyzes submitted source code, detects syntax errors, bugs, and security weaknesses, highlights problematic lines, explains issues in simple language, suggests improved code with side-by-side diffs, and calculates an overall Code Quality Score.

## Key Capabilities

- **Paste or Upload Code**: Supports pasting directly in the line-highlighted editor, dragging & dropping files, or uploading `.py`, `.js`, `.jsx`, `.ts`, `.tsx`, `.c`, `.cpp`, `.java`, `.sql`, `.html`, `.css`, and `.json` files.
- **Hybrid Analysis Engine**:
  - **Smart Static + AST Engine (works out-of-the-box with 0 API keys)**: Real Python `ast.parse()` + AST visitor, real JavaScript/TypeScript AST parser (`typescript`), structural delimiter checks for C/C++/Java/CSS, JSON validation, SQL/HTML checks, and deterministic safe auto-fixes.
  - **Optional Live AI Deep Review**: Connect a Google Gemini or OpenAI-compatible API key via `.env` or the in-app **Engine Settings** dialog to combine deterministic AST checks with live LLM deep review and full code rewriting.
- **Interactive Line Highlighting & Annotated View**: Click any issue card to jump to its exact line, or switch to **Annotated** mode to read simple-language explanations directly beneath affected lines.
- **Suggested Improvements & One-Click Re-Score**: View Unified Diff, Side-by-Side Diff, or Clean Improved Code, then click **Apply Fix & Re-Score** to apply fixes and watch the Code Quality Score update.
- **0–100 Code Quality Score**: Weighted score and letter grade (`A`–`F`) broken down across Syntax & Validity, Bug Resistance, Security Posture, and Readability.

## Running Locally

```bash
npm install
npm run build
npm start
```

Then open [http://localhost:3001](http://localhost:3001).

For development with hot reload (Vite frontend on `5173` + Express backend on `3001`):

```bash
npm run dev
```

## Optional Live AI Configuration

Copy `.env.example` to `.env` and add either key (or enter a session key in the UI **Engine Settings**):

```env
GEMINI_API_KEY=your_key_here
# or
OPENAI_API_KEY=your_key_here
```

## Running Tests

```bash
npm test
```
