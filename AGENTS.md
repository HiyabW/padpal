# PadPal — Agent Guide

PadPal is a React roommate-matching app (swipe UI, identity verification, chat). It runs as a web app today, but the product is moving to an iOS-first mobile app wrapped with Capacitor, so all UI work is mobile-first. The API lives in a separate `palpal-api` repo. Full process is in `WORKFLOW.md`. Follow it; this file is the short version.

## Scope

- Work only on the Jira ticket you were explicitly told to do. Site: [padpal.atlassian.net](https://padpal.atlassian.net). Project key: `KAN`.
- One ticket = one branch off `padpal-v2` = multiple atomic commits. Branch: `feature/KAN-XXX-short-kebab-title`.
- Commit: `<type>(<scope>): <short description> [KAN-XXX]`. Types: `feat`, `fix`, `perf`, `refactor`, `chore`, `docs`.
- Do not refactor, clean up, or fix anything outside that ticket.
- After the PR is open and the ticket is **In Review**, do **not** wait for user permission: merge into `padpal-v2` once `typecheck` and `test` have finished and passed, redeploy, smoke-test live yourself, mark the ticket Done, then continue to the next assigned ticket unless the user explicitly says to wait. A pending check is not a pass. Do not push commits directly to `padpal-v2`. CI: https://github.com/HiyabW/padpal/actions/workflows/ci.yml
- After every merge into `padpal-v2`, redeploy the frontend with Composio (`VERCEL_CREATE_NEW_DEPLOYMENT` → project `padpal-web`, ref `padpal-v2`) and poll until READY. If the ticket also changed `palpal-api`, redeploy that project the same way. Live URL: https://padpal-web.vercel.app. Details in `WORKFLOW.md` → Vercel Deploy.
- Production web talks to the API via same-origin `/api` (Vercel rewrite). Do not point the web build at `padpal-api.vercel.app` directly — cross-site cookies break sign-in. Capacitor builds still use the absolute API URL.
- Open Phase 0 work (marketing, Rooms, safety) outranks Phase 2–3. Phase 1 is already on `padpal-v2`. Native push is [KAN-47](https://padpal.atlassian.net/browse/KAN-47).

## Before changing code

1. Read the ticket, `WORKFLOW.md`, and the `AUDIT.md` section it cites.
2. Read the [product requirements](https://padpal.atlassian.net/wiki/spaces/SD/pages/327713/Product+requirements) for intended behavior.
3. Read the source you will touch. Design-system tickets also require the [v2 mockup reference](https://padpal.atlassian.net/wiki/spaces/SD/pages/491522/v2+mockup+reference) and `src/design/README.md`. Update that page's decision log when a choice is locked. Archive the page when [KAN-9](https://padpal.atlassian.net/browse/KAN-9) (home feed v2) is merged.
4. PRs use the template in `WORKFLOW.md` and target `padpal-v2`.

## Before every PR

Always run the `padpal-cleanup`, `padpal-lint` and `padpal-test` skills (in `.claude/skills/`) on the code you changed, in that order, then make sure `npm run lint`, `npm run typecheck`, `npm run test:ci` and `npm run e2e:ci` pass. User-facing flows get a Playwright spec in `e2e/` that mocks the API with `mockApi`. Commit what they produce in the same PR.

## Docs

Docs live in Confluence under [Engineering](https://padpal.atlassian.net/wiki/spaces/SD/pages/524332/Engineering) and [Product](https://padpal.atlassian.net/wiki/spaces/SD/pages/524289/Product), not in this repo. Do not create a `docs/` directory. Publish design specs under [Design specs](https://padpal.atlassian.net/wiki/spaces/SD/pages/622593/Design+specs) and implementation plans under [Implementation plans](https://padpal.atlassian.net/wiki/spaces/SD/pages/65655/Implementation+plans).

## Code

- Match existing patterns in the files you edit. Prefer the smallest change that meets the ticket.
- **Docblocks:** every file starts with a `@fileoverview` TSDoc block and every function has a TSDoc block with a description, `@param` and `@returns` (enforced by `padpal-lint`). No `{type}` tags in TypeScript.
- **Inline comments:** add one only when the code cannot be made clear on its own — a non-obvious constraint, a workaround, or a safety invariant. Do not narrate what the code does. Do not leave commented-out code. Do not scatter comments through a change.
- Do not commit secrets (`.env`, credentials).
- **Mobile first:** design for an iPhone in portrait first; desktop is secondary. Use touch targets of at least 44pt, respect safe areas (notch, home indicator), and never rely on hover alone.
- For UI, layout, routing, or client-state changes, verify the flow in the browser at a mobile viewport before calling the work done. When the change touches native behavior (camera, push, keyboard, safe areas), also check it in the iOS simulator.

## Do not

- Start a ticket that was not assigned in this conversation.
- Bundle unrelated tickets into one branch or PR.
- Edit `padpal-v2` directly.
