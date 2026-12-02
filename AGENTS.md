<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


---

# AI-Native Team Division (Multica × Orca)

> Read `PRODUCT.md` and `DESIGN.md` (and keep the Next.js rules block above intact) before proposing or implementing changes. This project originated in ZCode; `opencode.json` pins `zhipuai-coding-plan/glm-5.4` for GLM continuity when opened via OpenCode, and legacy ZCode sessions can continue in Orca Terminal (`zcode`).

| Agent | Primary Role | Scope & Boundaries |
|---|---|---|
| **Codex (`gpt-6.2-sol`)** | Primary Coding Assistant | Core Next.js/Drizzle/PostgreSQL features, complex bugs, cross-module refactors, final integration. |
| **Claude (`claude-opus-5-5`)** | Architect & Independent Reviewer | Upfront spec & `Non-Goals` (`needs-spec`), mandatory cross-model review in `in_review`, key UX polish. |
| **Gemini (`gemini-4-neon-high` / Antigravity)** | Design & UX Verifier | Upfront 5-minute visual alignment against `DESIGN.md` (`needs-design`), user-perspective web/mobile acceptance with screenshots & repro steps via Orca Browser, long-context content/tech research. |
| **Kimi (`kimi-code/k3.1-pro`)** | Product & Knowledge | Organize ideas/feedback into 1-page specs with AC, split sub-issues, maintain docs/Release Notes/Skills. |
| **GLM (`glm-5.4` / OpenCode & ZCode)** | Parallel Builder & Legacy Continuity | Scoped subtasks (`parallel-safe`), ZCode session continuity (`zcode` or `opencode` with `glm-5.4`), and Multica Autopilot triage. |

## Hard Operating Rules

1. **Cross-Model Review**: All code written by Codex, GLM, or Kimi must be reviewed by **Claude** before human merge.
2. **Two-Attempt Stop-Loss**: If GLM or Kimi fails the same build/test error twice, STOP, label `escalated`, post logs, and hand off to `@Codex`. If Codex is returned by Claude twice or hits architectural ambiguity, pause and align with `@Claude`.
3. **Single Ownership (Orca vs. Multica)**: Issues labeled `in-orca` are owned exclusively by Orca until work is summarized back; Multica async builders must not touch them (note: this workspace is currently `in_place`, not a git worktree).
4. **Evidence Before Review**: Run actual Next.js build/lint/test commands before moving an issue to `in_review`.
