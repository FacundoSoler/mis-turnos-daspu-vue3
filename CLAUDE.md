@AGENTS.md

# Claude Code notes

AGENTS.md above is the shared source of truth for every coding agent. Put project facts there.
Use this file only for Claude Code–specific workflow.

- The shell is Windows PowerShell. `git` is not on PATH; use GitHub Desktop's bundled git
  (`%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`) or ask the maintainer.
- Design workflow:
  - Before coding, restate the maintainer's spec in one or two lines and build only that. Ask before adding behaviour.
  - Before finishing, re-read the diff once for lines the spec doesn't need.
- The extension can't be run from here. In every report, say what you verified with tests, what you assumed about
  the DASPU page, and what the maintainer must try in the browser.
- Never start anything that costs the maintainer extra tokens without approval first (subagents, extra review passes).
- Never commit secrets beyond what `manifest.json` already holds, and never commit real patient data in test fixtures.
- Personal or machine-specific notes go in `CLAUDE.local.md` (gitignored).
