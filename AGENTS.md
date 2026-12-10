# PadPal — Agent Guide

PadPal is a React roommate-matching app (swipe UI, identity verification, chat). The API lives in a separate `palpal-api` repo. Full process is in `WORKFLOW.md`. Follow it; this file is the short version.

## Scope

- Work only on the Jira ticket you were explicitly told to do. Project key: `SCRUM`.
- One ticket = one branch off `padpal-v2` = multiple atomic commits. Branch: `feature/SCRUM-XXX-short-kebab-title`.
- Commit: `<type>(<scope>): <short description> [SCRUM-XXX]`. Types: `feat`, `fix`, `perf`, `refactor`, `chore`, `docs`.
- Do not refactor, clean up, or fix anything outside that ticket.
- After the PR is open and the ticket is **In Review**, stop. Wait for a greenlight before the next ticket.
- Phase 0 (design system, marketing, Rooms) outranks Phase 1–3, except security tickets SCRUM-1–3. SCRUM-63–67 are reserved for Capacitor.

## Before changing code

1. Read the ticket, `WORKFLOW.md`, and the `AUDIT.md` section it cites.
2. Read `docs/product/PRD.md` for intended behavior.
3. Read the source you will touch. Design-system tickets (SCRUM-74–86) also require `docs/design/v2-mockup-reference.md` and `src/design/README.md`. Update that mockup decision log when a choice is locked.
4. PRs use the template in `WORKFLOW.md` and target `padpal-v2`.

## Code

- Match existing patterns in the files you edit. Prefer the smallest change that meets the ticket.
- **Comments:** add one only when the code cannot be made clear on its own — a non-obvious constraint, a workaround, or a safety invariant. Do not narrate what the code does. Do not leave commented-out code. Do not scatter comments through a change.
- Do not commit secrets (`.env`, credentials).
- For UI, layout, routing, or client-state changes, verify the flow in the browser before calling the work done.

## Do not

- Start a ticket that was not assigned in this conversation.
- Bundle unrelated tickets into one branch or PR.
- Edit `padpal-v2` directly.
