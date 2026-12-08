# Contributing to MoriCut

Thank you for contributing to MoriCut!

## Prerequisites

- **Node.js** `>= 22.5.0` (required for built-in `node:sqlite`)
- **npm** `10+`
- Chromium or Microsoft Edge (for Playwright end-to-end tests)

## Local Setup

```bash
git clone https://github.com/t2xart/moricut-photobooth.git
cd moricut-photobooth
npm install
cp .env.example .env   # optional
npm run dev
```

- Vite frontend dev server runs on `http://127.0.0.1:5173`
- Express + Socket.IO backend runs on `http://127.0.0.1:3001`

## Quality Gates

Before opening a pull request, verify all checks pass locally:

```bash
npm run verify      # runs typecheck, lint, unit/integration tests, and production build
npm run test:e2e    # runs Playwright browser E2E suite
```

## Coding Guidelines

- Keep TypeScript strict (`"strict": true`, no `any` in domain or server modules).
- Keep pure client media algorithms (dithering, LRC parsing, strip math) decoupled from DOM state so Vitest unit tests remain fast.
- Never bypass Zod schema validation or image magic-byte checks on `/api/sessions` routes.
- Preserve existing comments/docstrings and keep PR diffs focused.
