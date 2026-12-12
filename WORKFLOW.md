# PadPal v2 — Engineering Workflow

**Version:** 1.1 | **Last Updated:** Dec 9, 2026  
**Scope:** All development on the `padpal` (frontend) and `palpal-api` (backend) repositories  

---

## Core Principle

> Jira defines **what** to build · Branch defines **isolation** · Commits define **safe, incremental progress**

---

## Reference Files

| File | Purpose |
|------|---------|
| `AUDIT.md` | Full system bottleneck and scalability audit — root causes and fix directions |
| [Product requirements](https://padpal.atlassian.net/wiki/spaces/SD/pages/327713/Product+requirements) | Product requirements and intended system behavior |
| [Product index](https://padpal.atlassian.net/wiki/spaces/SD/pages/524289/Product) | Current issue map on the padpal Jira project |
| `WORKFLOW.md` | This file — the development process and conventions |

Always read `AUDIT.md` and the [product requirements](https://padpal.atlassian.net/wiki/spaces/SD/pages/327713/Product+requirements) before starting any ticket. If a ticket's fix direction conflicts with either, update the Confluence page or `AUDIT.md` first.

---

## STRICT RULES (Never Violate)

- **DO NOT** implement any code changes unless explicitly instructed to work on a specific ticket
- **DO NOT** refactor broadly or "improve things while here"
- **DO NOT** perform unrelated optimizations, cleanups, or fixes
- **DO NOT** bundle changes from multiple tickets into one branch or PR
- **ONLY** work within the scope of the current Jira ticket
- **ALWAYS** run the `padpal-cleanup`, `padpal-lint` and `padpal-test` skills (`.claude/skills/`) on your changes before opening every PR, in both repos. Cleanup that these skills make inside the files you touched is in scope
- **CONTINUE by default** after a PR is opened — do **not** wait for user permission to merge, deploy, or smoke-test. Merge into `padpal-v2` only after that PR's `typecheck` and `test` checks have finished and passed, then redeploy, smoke-test the live site yourself, mark the ticket Done, and start the next assigned ticket in the same conversation unless the user explicitly says to wait. A pending check is not a pass. Do not push commits directly to `padpal-v2`
- **NEVER claim done** on a production / Vercel bugfix until **you** have exercised the live deployment yourself (login + the broken path on https://padpal-web.vercel.app or the relevant API host) and confirmed the user-visible fix. CI green, a merged PR, a “READY” deploy, or a curl that only hits a related endpoint is **not** enough. If the fix is not on production yet, say that — do not imply the site is fixed.

---

## Jira Rules

### Project

- **Site:** [padpal.atlassian.net](https://padpal.atlassian.net)
- **Project:** padpal, key `KAN` — [board](https://padpal.atlassian.net/jira/software/projects/KAN)
- **Ticket reference format in commits/branches:** `KAN-XXX`
- Older commits on `padpal-v2` still use the previous site's `SCRUM` keys. Do not create new `SCRUM` issues.

### Ticket Requirements

Each Jira ticket must represent **ONE clearly scoped engineering task** — small enough to complete independently. Each ticket includes:

- Title with `[Phase X.Y]` prefix
- Detailed description with problem, root cause, what to do, and acceptance criteria
- Labels: one or more of `frontend` / `backend` / `db` / `api` / `architecture` / `system` / `UX` + severity (`critical` / `high` / `medium` / `low`) + `phase-N`

---

## Branching Strategy

### Branch naming

```
feature/KAN-XXX-short-kebab-title
```

Examples:
```
feature/SCRUM-1-enforce-jwt-middleware
feature/SCRUM-4-fix-editprofile-state-current
feature/SCRUM-18-remove-chatroom-base64-artifact
```

### Base branch

All feature branches are cut from **`padpal-v2`**.

```bash
git checkout padpal-v2
git pull origin padpal-v2
git checkout -b feature/KAN-XXX-short-title
```

---

## Commit System

### Format

```
<type>(<scope>): <short description> [KAN-XXX]
```

### Types

| Type | Use For |
|------|---------|
| `feat` | New functionality |
| `fix` | Bug fix |
| `perf` | Performance improvement |
| `refactor` | Internal cleanup (no behavior change) |
| `chore` | Tooling / infra / config changes |
| `docs` | Documentation only |

### Scopes (examples)

`api` · `auth` · `chat` · `matching` · `db` · `ui` · `build` · `config`

### Examples

```
fix(auth): move setTimeout to useEffect to prevent render loop [SCRUM-5]
fix(db): remove duplicate smokerPreferences key from user schema [SCRUM-8]
chore(config): add .env and .env.* to .gitignore [SCRUM-3]
feat(api): create asyncHandler utility and wrap all route handlers [SCRUM-16]
fix(ui): replace agePreferences.current with agePreferences in editProfile [SCRUM-4]
```

### Commit Rules

- Commits must be **atomic** and **reversible**
- Each commit represents **ONE logical change**
- Do NOT bundle unrelated changes
- Do NOT mix multiple concerns in one commit
- Multiple commits per ticket are expected and encouraged when the work has distinct logical steps

---

## Execution Model (Per Ticket)

Follow this exact sequence for every ticket:

1. **Read the ticket** — understand scope, acceptance criteria, and audit reference
2. **Read relevant source files** — understand the current state before changing anything
3. **Create the feature branch** off `padpal-v2`
4. **Implement only the scoped change** — nothing more
5. **Commit atomically** — one commit per logical change, using the correct format
6. **Run the quality skills** — `padpal-cleanup`, `padpal-lint` and `padpal-test` (in `.claude/skills/`) on the code you changed, in that order, before every PR. Commit what they produce. `npm run lint`, `npm run typecheck`, `npm run test:ci` and `npm run e2e:ci` must pass locally. Playwright specs live in `e2e/` (API mocked via `e2e/support/mockApi.ts`) and run in CI as the `e2e` job
7. **Push the branch**
8. **Open a PR** into `padpal-v2` using the mandatory PR template below
9. **Update the Jira ticket status** to "In Review"
10. **Merge into `padpal-v2` without waiting for user approval** once the PR's [`typecheck` and `test` checks](https://github.com/HiyabW/padpal/actions/workflows/ci.yml) have completed successfully. Do not merge while either check is pending or failing. Do not push directly to `padpal-v2`. `npm start` is not the merge gate; those two CI jobs are.
11. **Redeploy** without waiting for permission — frontend to Vercel (see [Vercel Deploy](#vercel-deploy) below); also redeploy `padpal-api` when the ticket changed the API
12. **Smoke-test the live deployment yourself** before reporting the ticket done (see STRICT RULES)
13. **Mark the Jira ticket Done**, then continue to the next assigned ticket in the same conversation unless the user explicitly says to wait

---

## Vercel Deploy

**Production URL:** https://padpal-web.vercel.app  
**Project:** `padpal-web` (team `hiyabws-projects`) · GitHub repo `HiyabW/padpal` (repoId `886355709`) · production branch `padpal-v2`

Push webhooks are **not** wired yet (Vercel GitHub App is not installed on the repo). Until that is fixed, agents **must** redeploy after every merge into `padpal-v2` via Composio:

1. `VERCEL_CREATE_NEW_DEPLOYMENT` with:
   - `name` / project: `padpal-web`
   - `teamId`: `team_25HntX8Xd4DF6WJXAlu8jprf`
   - `target`: `production`
   - `gitSource`: `{ "type": "github", "repoId": "886355709", "ref": "padpal-v2" }`
   - account: connected Vercel Composio account
2. Poll `VERCEL_GET_DEPLOYMENT` until `readyState` is `READY` or `ERROR`
3. Confirm https://padpal-web.vercel.app serves the new build (check the commit SHA / deployment id matches what you merged)
4. **Smoke-test the live site yourself** for the bug you fixed (browser or authenticated API flow). Do not tell the user the deploy is fixed until that smoke test passes.

**Smoke-test account:** sign in with username `yabberz`, password `heyab`. It is a dummy account the owner set up for testing.

Build settings live in `vercel.json` (`npm run build:prod` → `dist`, `PUBLIC_URL=/`, `REACT_APP_API_URL=/api`). Production uses a same-origin `/api/*` rewrite to `https://padpal-api.vercel.app/*` so auth cookies are first-party on `padpal-web.vercel.app`.

**To enable true push auto-deploys later:** install the [Vercel GitHub App](https://github.com/apps/vercel) on `HiyabW/padpal`, then link the repo to `padpal-web` with production branch `padpal-v2`. Keep the Composio redeploy step until that link is confirmed.

---

## PR Template (Mandatory)

Every PR must include all of the following sections:

```markdown
## Jira Ticket
[KAN-XXX](https://padpal.atlassian.net/browse/KAN-XXX)

## Summary

### What this PR changes
<!-- One sentence -->

### Why this change is needed
- **Problem being solved:** <!-- What was broken or unsafe -->
- **Why it matters at scale:** <!-- Impact with real users -->

### What changed
- <!-- bullet list of specific changes -->

## How to Test
<!-- Step-by-step instructions to validate the fix -->

## Risk Level
<!-- Low / Medium / High + explanation -->

## Performance / Scalability Impact
<!-- If applicable: before vs. after, or "No impact" -->

## Acceptance Criteria
- [ ] Matches Jira ticket scope exactly
- [ ] No unrelated changes included
- [ ] No regressions introduced
- [ ] Acceptance criteria from the Jira ticket are all met
- [ ] Ran `padpal-cleanup`, `padpal-lint` and `padpal-test` on the changed code
```

---

## Priority Override — Phase 0 Product Launch (ACTIVE)

**Status:** Highest priority  
**Board:** [padpal / KAN](https://padpal.atlassian.net/jira/software/projects/KAN)  
**Issue map:** [Product](https://padpal.atlassian.net/wiki/spaces/SD/pages/524289/Product)

Marketing MVP and Rooms still take precedence over Phase 2 and Phase 3. Phase 1 security work is already on `padpal-v2`. Record marketing videos when [KAN-8](https://padpal.atlassian.net/browse/KAN-8) (chat redesign) is done.

| Epic | Scope still open |
|------|------------------|
| [KAN-3](https://padpal.atlassian.net/browse/KAN-3) Marketing MVP | Sign-in, slim onboarding, Home feed v2 content, chat redesign, profile |
| [KAN-1](https://padpal.atlassian.net/browse/KAN-1) Rooms backend | Invites, feeds, listing match, group chat (`palpal-api`) |
| [KAN-2](https://padpal.atlassian.net/browse/KAN-2) Rooms frontend | Mode entry, wizard, feeds, invites, group chat, lifecycle |
| [KAN-4](https://padpal.atlassian.net/browse/KAN-4) Safety | Report and block, image moderation, Terms, feed empty states |
| [KAN-7](https://padpal.atlassian.net/browse/KAN-7) Capacitor | Native push ([KAN-47](https://padpal.atlassian.net/browse/KAN-47)) |

---

## Phase Reference

### Phase 1 — Critical Fixes

Shipped on `padpal-v2` (old SCRUM-1 through SCRUM-18). Not recreated on the new board.

### Phase 2 — Still open

[KAN-6](https://padpal.atlassian.net/browse/KAN-6). Already shipped: object storage, indexes, feed aggregation, Redis cache, API client, WebSockets, route splitting, feed memoization, and chat pagination.

| Key | Summary |
|-----|---------|
| [KAN-31](https://padpal.atlassian.net/browse/KAN-31) | Remove unused dependencies, consolidate MUI |
| [KAN-30](https://padpal.atlassian.net/browse/KAN-30) | Commit the build to Webpack 5 |
| [KAN-32](https://padpal.atlassian.net/browse/KAN-32) | Cache client data with React Query |
| [KAN-29](https://padpal.atlassian.net/browse/KAN-29) | Move facial verification to the backend |
| [KAN-36](https://padpal.atlassian.net/browse/KAN-36) | Navigate with React Router |
| [KAN-35](https://padpal.atlassian.net/browse/KAN-35) | Add a useWindowWidth hook |

### Phase 3 — Still open

[KAN-5](https://padpal.atlassian.net/browse/KAN-5). HttpOnly cookie auth and the PadPal web manifest title already shipped.

| Key | Summary |
|-----|---------|
| [KAN-34](https://padpal.atlassian.net/browse/KAN-34) | Structured logging with pino |
| [KAN-33](https://padpal.atlassian.net/browse/KAN-33) | Sentry |
| [KAN-37](https://padpal.atlassian.net/browse/KAN-37) | Rate limit the remaining API routes |
| [KAN-39](https://padpal.atlassian.net/browse/KAN-39) | Email verification |
| [KAN-38](https://padpal.atlassian.net/browse/KAN-38) | Password reset |
| [KAN-40](https://padpal.atlassian.net/browse/KAN-40) | Persist onboarding progress |
| [KAN-41](https://padpal.atlassian.net/browse/KAN-41) | Health check and hosting notes |
| [KAN-44](https://padpal.atlassian.net/browse/KAN-44) | Web push |
| [KAN-42](https://padpal.atlassian.net/browse/KAN-42) | Account deletion |
| [KAN-43](https://padpal.atlassian.net/browse/KAN-43) | Error states across pages |
| [KAN-45](https://padpal.atlassian.net/browse/KAN-45) | Keyboard and ARIA |
| [KAN-46](https://padpal.atlassian.net/browse/KAN-46) | Strip console.log from production |
| [KAN-48](https://padpal.atlassian.net/browse/KAN-48) | TTL indexes and chat archival |

---

## PRD Update Rule

If during any ticket you discover:
- Missing requirements
- Unclear product behavior
- Incorrect assumptions in the codebase

You **MUST** update the [product requirements](https://padpal.atlassian.net/wiki/spaces/SD/pages/327713/Product+requirements) page to reflect the correct system understanding before or alongside the code change.

---

*End of workflow document.*
