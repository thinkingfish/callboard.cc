---
title: One client, fully coordinated
description: Callboard is a local CLI and web console that coordinates Claude Code and Codex sessions in tmux across git worktrees — carrying review handoffs and keeping decisions with the developer.
order: 1
date: 2026-12-01
feed: true
---
# Callboard — Keep the work moving. Keep the decisions yours.

Callboard is a local CLI and web console that coordinates interactive Claude Code and Codex sessions in `tmux` across git worktrees. It carries work between authors and reviewers, tracks what’s waiting, and brings decisions back to you.

Runs locally with SQLite and Git review notes · delivery starts off (shadow mode) until you opt in · Milestone 1.

- [Explore the repository](https://github.com/thinkingfish/callboard)
- [Try the M1 demo](https://github.com/thinkingfish/callboard/blob/main/docs/demo-m1.md)
- [Read the design](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md)

## One client, fully coordinated

In Callboard, a **client** is a customer or your own company — one account context with its own bound Claude Code and Codex profiles. Here is an example setup, from direction and judgment to the agents doing the work. ([SVG diagram](https://callboard.cc/managed-client.svg))

### Direction & judgment

- **You, the developer** — Choose goals, roles, and accounts. Delegate what you want handled. Answer the questions that need your judgment, including approving each pull request’s description before the author pushes and opens it. *(Final decisions stay here.)*
- **Lead agent** — Plan and check work across tasks. Start ready work and handle follow-up within the authority you delegate. *(Acts within a scoped delegation · cannot answer as you.)*

*Two-way between direction and Callboard: questions, decisions & delegations.*

### The coordinator: Callboard

Launch the right sessions in `tmux`. Route the next handoff, and hold it when you type into that session yourself. Show what needs attention in the CLI or local web console. Record what happened.

- **State in SQLite:** Assignments, handoffs, questions, events.
- **Review records in Git metadata:** Attributed rounds for pair and docs tasks.

*Between Callboard and the client scope: prompts go out · explicit signals come back (`submit`, `review`, `done`, `ask`).*

### Example client: One bound account context

A customer or your own company, with its own bound Claude Code and Codex profiles and no fallback to another client.

#### Standing service: Client advisor

A per-client advisor pool with shared client memory. When a pair or docs review converges (the reviewer signs off with no open findings), an advisor reads the change and briefs you before the author drafts the pull request; it also answers questions about what you read in the console. *(Uses this client’s bound profiles · advises; doesn’t approve for you.)*

#### Example initiative: Ship a dependable service

One initiative (a goal and its tasks) · automatic delivery enabled (off by default).

- **`pair` — Implement a retry policy**
  - Roles: Author (`Claude Code`), Reviewer (`Codex`)
  - Flow: Submit a revision → review, return findings, revise → converge (no open findings), then brief the developer
  - Note: Separate conversations and worktrees.
- **`docs` — Explain the retry policy**
  - Roles: Author (`Codex`), Editor (`Claude Code`)
  - Flow: Write against pinned source revisions → review for named readers and goals → check for code behavior changes; run cold reader trials (a fresh subagent tests the docs)
  - Note: The same review loop, with a docs charter.
- **`solo` — Refresh the local tools**
  - Roles: Worker (`Claude Code`) · completion report via `callboard done`
  - Flow: Run a bounded chore → check the result → report the outcome
  - Note: One worker. No reviewer or review thread.

Every task has its own branch, with separate conversations and worktrees for each role — independent context and cross-harness review keep an agent from grading its own work.

*All three built-in templates, with each role’s default agent. Task titles are illustrative. The advisor is a standing per-client service, not a fourth template.*

## A handoff in practice

Every initiative starts in shadow mode: Callboard predicts whose turn is next and shows relays without typing into anything until you opt in.

1. **Plan and start in shadow mode**
   ```sh
   callboard plan demo.1 && callboard start demo.1
   callboard delivery on demo   # opt in when ready
   ```
   Launches the author and reviewer in separate `tmux` sessions and worktrees under the client’s bound profiles.

2. **Exchange work with explicit signals**
   ```sh
   callboard submit --task demo.1 --revision HEAD
   git review-note --verdict findings|converged ...
   ```
   Callboard routes findings and revisions only when the recipient session is idle and unheld.

3. **Read the briefing in your queue**
   ```sh
   callboard attention
   callboard console
   ```
   Once a review converges, a client advisor briefs you. Open questions, holds, and briefings surface in the CLI and local web console.

4. **Approve the outbound gate**
   ```sh
   callboard ask --task demo.1 --kind pr-body ...
   ```
   The author drafts the pull request description and waits. Your approval authorizes pushing and opening the PR.

## The rules behind the picture

- **Signals, not guesses.** Agents submit work, sign review rounds with explicit verdicts, report completion, or ask a question. Callboard doesn’t interpret chat as approval.
- **Idle doesn’t mean available.** Sessions live in interactive `tmux` panes you can attach to anytime. Typing into a session holds automatic delivery until released; a pending handoff waits and doesn’t disappear.
- **Scope is explicit.** Bound client profiles and Callboard CLI lane checks keep routine work in its lane — a launched session cannot run developer commands or signal another task. These checks are not operating-system isolation.

## Built in the open.

The implementation, design decisions, and engineering journal live together in the repository.

### Try it locally (Milestone 1)

Requires Node.js, `git`, `tmux`, Claude Code and/or Codex, `gh` for PR watching, and the `git review-note` bridge (`bridge/install.sh`).

- [Reproduce the M1 demo](https://github.com/thinkingfish/callboard/blob/main/docs/demo-m1.md)
- [Repository & quickstart](https://github.com/thinkingfish/callboard)
- [Issues](https://github.com/thinkingfish/callboard/issues)

### Study the design

Concrete notes on the hard parts of coordinating live CLI coding agents, written alongside the code.

- [Nonced prompts & typed-prompt holds](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md#when-callboard-types-into-a-session)
- [Restarts & race-free handoff receipts](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md#restarts-and-uncertainty)
- [Runtime adapter evaluation (tmux vs. Paseo)](https://github.com/thinkingfish/callboard/blob/main/docs/adapter-evaluation.md)
- [Engineering journal](https://github.com/thinkingfish/callboard/tree/main/docs/journal)
