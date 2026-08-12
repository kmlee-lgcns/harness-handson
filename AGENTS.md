# AGENTS.md

## Operational Commands

- Package manager: `bun` only (see `bun.lock`). Do not use npm/yarn/pnpm.
- Install: `bun install`
- Run everything (API + frontend): `bun run dev`
- Run only the API server (Bun.serve, port 3002, hot reload): `bun run server`
- Build: `bun run build` (runs `tsc -b && vite build`)
- Lint: `bun run lint`
- Test (single run): `bun run test`
- Test (watch): `bun run test:watch`
- Test files live under `src/**/*.test.{ts,tsx}` and `server/**/*.test.ts` (see `vite.config.ts:20`).

## Golden Rules

### Immutable

- Never return actual API key values to the client. `server/index.ts:147-157` (`GET /api/config`) must only ever expose booleans (`envKeys: { anthropic: !!ENV_KEYS.anthropic, google: !!ENV_KEYS.google }`), never `ENV_KEYS` itself. `ENV_KEYS` (`server/index.ts:59-62`) is read from `process.env` and must stay server-side only.
- The API server must run under Bun, not Node. `server/index.ts:138` calls `Bun.serve(...)`, a Bun-only global with no Node equivalent — running it with `node` crashes immediately.
- The agent must never read, write, or edit sensitive files: `.env`, `.env.local`/`.env.*.local`/`.env.development`/`.env.production`/`.env.test`/`.env.staging`, anything matching `*credential*` or `*secret*`, private keys (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519`), `.ssh/**`, `.aws/credentials`, `.npmrc`, `.netrc`. This is enforced via `permissions.deny` in `.claude/settings.json` for the `Read`/`Edit`/`Write` tools, plus matching `Bash`/`PowerShell` deny rules for the common shell bypasses (`cat`, `head`, `tail`, `less`, `more`, `type`, `Get-Content`/`gc`) against those same paths. Do not remove or narrow any of these rules, and do not invent new ways (piping through other commands, scripting languages, etc.) to read these files on the agent's behalf. `.env.example` is intentionally excluded from the deny list since it's a committed, secret-free template (see Standards & References below). Note the shell-based deny rules only cover the common/obvious invocations, not every possible disguise — they raise the bar, they don't guarantee full containment.

### Do's & Don'ts

- Do keep `server/generator.ts` and `server/fallback.ts` as pure, side-effect-free functions. They have no `Bun.serve`/network calls, which is exactly why they're unit-testable (`server/generator.test.ts`, `server/fallback.test.ts`). Don't add I/O or fetch calls into these files — put that in `server/index.ts`.
- Don't add a per-model fallback list for Anthropic to "match" Google. `server/index.ts:5` (`GOOGLE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash']`) with `withModelFallback` (`server/fallback.ts`) exists only because Google models in this integration fail/deprecate more often; `callAnthropic` (`server/index.ts:68-96`) intentionally calls a single fixed model with no retry list. Treat this asymmetry as deliberate, not a gap to "fix" for consistency.
- Don't remove `ensureRenderCall` (`server/generator.ts:16-24`) even though the system prompt already instructs the model to end with `render(<Component />)` (`server/index.ts:15`). This is a double defense: the prompt is a request the LLM can ignore, `ensureRenderCall` is the enforced fallback that keeps `react-live`'s `noInline` mode (`src/components/LivePreview.tsx:14`) from silently rendering nothing.
- Don't let AI-generated component code use `import` statements, TypeScript syntax, or omit the final `render()` call. `react-live`'s `LiveProvider` is used with `noInline` (`src/components/LivePreview.tsx:14`), which evaluates the string as a plain JS scope with `React` injected globally and no module system or TS transpilation — imports and type annotations throw at runtime inside the preview. This constraint is why `SYSTEM_PROMPT` (`server/index.ts:7-49`) explicitly forbids both.
- When adding new UI orchestration logic (state, effects, data fetching), add tests for it. Current test coverage stops at pure/presentational boundaries: `server/generator.ts` and `server/fallback.ts` (pure) and `src/components/PromptInput.tsx` (presentational, `PromptInput.test.tsx`) are tested; `server/index.ts` (HTTP handler), `src/hooks/useComponentGenerator.ts` (fetch + state), `src/App.tsx`, `ComponentCard.tsx`, `LivePreview.tsx`, `CodeView.tsx` have none. Follow this existing boundary rather than assuming everything needs (or nothing needs) tests.

## Project Context

프롬프트를 입력하면 AI(Anthropic Claude 또는 Google Gemini)가 React 컴포넌트를 생성하고, `react-live`로 즉시 미리보기와 코드를 보여주는 도구.

Tech Stack: React 19, TypeScript, Vite, Bun (API proxy server), react-live, Vitest, ESLint.

## Standards & References

- Coding conventions, setup, feature list: see `README.md`.
- Env vars: `.env.example` (`ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`) — both optional; client can also supply a key per-request (`server/index.ts:64-66`, client key takes priority over env key).
- Maintenance Policy: if any rule above no longer matches the code (e.g. a fallback list is added for Anthropic, or a new untested orchestration file appears where a test would be expected), propose an update to this file rather than silently diverging from it.
