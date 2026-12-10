# PadPal — Agent Guide

PadPal is a React roommate-matching app (swipe UI, identity verification, chat). The API lives in a separate `palpal-api` repo. Full process is in `WORKFLOW.md`. Follow it; this file is the short version.

## Scope

- Work only on the Jira ticket you were explicitly told to do. Site: [padpal.atlassian.net](https://padpal.atlassian.net). Project key: `KAN`.
- One ticket = one branch off `padpal-v2` = multiple atomic commits. Branch: `feature/KAN-XXX-short-kebab-title`.
- Commit: `<type>(<scope>): <short description> [KAN-XXX]`. Types: `feat`, `fix`, `perf`, `refactor`, `chore`, `docs`.
- Do not refactor, clean up, or fix anything outside that ticket.
- After the PR is open and the ticket is **In Review**, stop. Wait for a greenlight before the next ticket.
- Open Phase 0 work (marketing, Rooms, safety) outranks Phase 2–3. Phase 1 is already on `padpal-v2`. Native push is [KAN-47](https://padpal.atlassian.net/browse/KAN-47).

## Before changing code

1. Read the ticket, `WORKFLOW.md`, and the `AUDIT.md` section it cites.
2. Read the [product requirements](https://padpal.atlassian.net/wiki/spaces/SD/pages/327713/Product+requirements) for intended behavior.
3. Read the source you will touch. Design-system tickets also require the [v2 mockup reference](https://padpal.atlassian.net/wiki/spaces/SD/pages/491522/v2+mockup+reference) and `src/design/README.md`. Update that page's decision log when a choice is locked. Archive the page when [KAN-9](https://padpal.atlassian.net/browse/KAN-9) (home feed v2) is merged.
4. PRs use the template in `WORKFLOW.md` and target `padpal-v2`.

## Docs

Docs live in Confluence under [Engineering](https://padpal.atlassian.net/wiki/spaces/SD/pages/524332/Engineering) and [Product](https://padpal.atlassian.net/wiki/spaces/SD/pages/524289/Product), not in this repo. Do not create a `docs/` directory. Publish design specs under [Design specs](https://padpal.atlassian.net/wiki/spaces/SD/pages/622593/Design+specs) and implementation plans under [Implementation plans](https://padpal.atlassian.net/wiki/spaces/SD/pages/65655/Implementation+plans).

## Code

- Match existing patterns in the files you edit. Prefer the smallest change that meets the ticket.
- **Comments:** add one only when the code cannot be made clear on its own — a non-obvious constraint, a workaround, or a safety invariant. Do not narrate what the code does. Do not leave commented-out code. Do not scatter comments through a change.
- Do not commit secrets (`.env`, credentials).
- For UI, layout, routing, or client-state changes, verify the flow in the browser before calling the work done.

## Do not

- Start a ticket that was not assigned in this conversation.
- Bundle unrelated tickets into one branch or PR.
- Edit `padpal-v2` directly.
