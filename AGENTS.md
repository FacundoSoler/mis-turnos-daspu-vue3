# AGENTS.md

"Mis Turnos - DASPU" is a Chrome extension (Manifest V3, Vue 3 + TypeScript, built with Vite and `@crxjs/vite-plugin`).
It reads the DASPU online appointments site (`https://turnos.daspu.com.ar`, a hash-routed SPA) and keeps
the user's appointments in `chrome.storage.local`. The popup lists them and can sync them to Supabase after Google login.

## Commands

- Dev (HMR): `npm run dev`, then load the `dist` folder as an unpacked extension.
- Build: `npm run build` (runs `vue-tsc -b` first, so type errors fail the build).
- Test: `npm test` (Vitest, single run). Watch mode: `npm run test:watch`.

## Code style

- **Principles:** follow SOLID and DRY strictly, along with general Clean Code practice.
  Prefer clear, readable code over clever one-liners, and extract any function that does more than one thing or is long.
- **Minimal change ("no code is the best code"):** first check whether the problem can be solved without code
  (an existing feature, a setting). If not, write the smallest change that solves it.
  - Don't over-engineer, and don't code for problems we don't have yet.
- **Scope:** build exactly the behaviour the maintainer described. Anything extra needs their OK first.
  - No new file, wrapper function or abstraction for a few lines, unless it's the smallest way to make the logic testable.
- **Propose, then ask:** propose a new pattern, library or architectural change only when it solves a real problem
  in the code you're working on. Explain the problem, its cost and your recommendation. Never implement it on your own.
- **Naming:** names must explain themselves. Name a function by what it achieves, with a plain verb plus the concrete noun.
- **Comments:** explain *why*, never *what*. Some existing names and comments are in Spanish; write new ones in English.
- **Packages:** do not add a dependency without a clear reason.

## Architecture: what isn't obvious from the tree

- `src/content/content.ts` is the content script. It routes on `hashchange` (the site is a SPA) and delegates
  clicks in the capture phase. DOM reading/writing lives in `src/services/DOMScrapperService.ts`.
- Storage keys in `chrome.storage.local` (field names are Spanish and are also the Supabase column names, don't rename them):
  - `turnos`: `Appointment[]`. Created as `PENDIENTE` when the user clicks *Confirmar* in the booking modal;
    becomes `CONFIRMADO` (and gets DASPU's `turnoId`) when the email confirmation page is opened; `ANULADO` when nullified.
  - `fichaPaciente{id}`: one `PatientRecord` per DASPU patient record id (`hdnFichaId`), saved on *Siguiente* in IndicatePatient.
  - `authState`: Google auth state.
- A pending appointment is matched to the confirmation page by service + provider + local date + time found in the page text.
  An appointment that isn't stored at all is added from that page only for a known patient (DECISIONS.md D-001, D-002).
- Dates are stored as UTC ISO strings and compared as local `dd/mm/yyyy` / `HH:mm` (see `src/utils/dateFormatter.ts`).
- Supabase sync is triggered from the popup, not from the content script.

## Testing

- Vitest with the `happy-dom` environment (`vitest.config.ts`, kept apart from `vite.config.ts` so the crx plugin
  doesn't run). happy-dom is used because the code reads `innerText`, which jsdom doesn't implement.
  Tests sit next to the code as `*.test.ts`.
- `chrome.storage.local` is not available in tests: use the in-memory fake in `src/test/chromeStorageFake.ts`.
- Keep DOM-reading separate from decisions: test pure functions with plain strings/objects, and only build a small
  DOM fixture when the behaviour depends on the page.
- Name tests by behaviour (`it('saves the appointment when the DNI matches a stored patient record')`).
  One behaviour per test, Arrange / Act / Assert.
- Every bug fix and every new behaviour ships with tests. `npm test` and `npm run build` must pass before you finish.

## Keeping these instructions current

- If your change makes anything here inaccurate, fix that line in the same commit.
- Add a line only for something an agent couldn't learn by reading the code. Keep this file short.
- **DECISIONS.md** records settled decisions and why. Read it before proposing an alternative; append a numbered
  entry when the maintainer decides something. Never rewrite an old entry.

## Commits and PRs

- Never push to `main`, and never merge a PR. Merging is the maintainer's call.
- Branch from the latest `main` as `feature/<name>`, `fix/<name>` or `docs/<name>`. One branch per PR.
- Keep commits focused. Write messages in the imperative mood ("Add confirmed-appointment import").
