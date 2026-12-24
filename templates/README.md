# Templates — one rules file per AI

Copy the file for your agent into your project root (keeping its path),
install the skills, and every session starts with the same standards.

| Agent | Copy this | To your project as |
|---|---|---|
| Codex | `AGENTS.md` | `AGENTS.md` |
| Claude Code | `CLAUDE.md` | `CLAUDE.md` |
| Cursor | `.cursor/rules/immersive.mdc` | `.cursor/rules/immersive.mdc` |
| GitHub Copilot | `.github/muse-instructions.md` | `.github/muse-instructions.md` |
| Antigravity | `.agents/rules/immersive.md` | `.agents/rules/immersive.md` |
| Gemini CLI | `GEMINI.md` | `GEMINI.md` |

Install the skills themselves (shared `.agents/skills/` folder works across
most agents):

```bash
npx skills add scorpioboyznex/immersive-web-skills --skill immersive-web -a claude-code -a codex -a cursor -y
```

Each template is deliberately short: it states the non-negotiables and
points at the skills in [`../skills/`](../skills/) for depth. If a template
and a skill ever disagree, the skill wins — and please open an issue.
