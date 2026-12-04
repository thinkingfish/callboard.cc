---
title: One workspace, fully coordinated
description: Callboard is a local CLI and web console that coordinates Claude Code and Codex sessions in tmux across git worktrees — carrying review handoffs and keeping decisions with the developer.
order: 1
date: 2026-12-01
feed: true
---
# Callboard — Keep the work moving. Keep the decisions yours.

Callboard is a local CLI and web console that coordinates interactive Claude Code and Codex sessions in `tmux` across git worktrees. It carries work between authors and reviewers, tracks what’s waiting, and brings decisions back to you.

Runs locally with SQLite and Git review notes · Milestone 1.

- [Explore the repository](https://github.com/thinkingfish/callboard)
- [Try the M1 demo](https://github.com/thinkingfish/callboard/blob/main/docs/demo-m1.md)
- [Read the design](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md)

## One workspace, fully coordinated

In Callboard, a **workspace** groups the repositories and initiatives for one body of work with the agent profiles, preferences, and advisor memory they use. You could keep personal projects in one workspace and open-source work in another. ([SVG diagram](https://callboard.cc/managed-workspace.svg))

### Direction & judgment

- **You, the developer** — Choose goals, roles, and accounts. Delegate what you want handled. Answer the questions that need your judgment, including approving each pull request’s description before Callboard pushes the branch and opens the pull request. *(Final decisions stay here.)*
- **Lead agent** — Plan and check work across tasks. Start ready work and handle follow-up within the authority you delegate. *(Acts within a scoped delegation · cannot answer as you.)*

*Two-way between direction and Callboard: questions, decisions & delegations.*

### The coordinator: Callboard

Launch the right sessions in `tmux`. Route the next handoff, and hold it when you type into that session yourself. Show what needs attention in the CLI or local web console. Record what happened.

- **State in SQLite:** Assignments, handoffs, questions, events.
- **Review records in Git metadata:** Attributed rounds for pair and docs tasks.

*Between Callboard and the workspace scope: prompts go out · explicit signals come back (`submit`, `review`, `done`, `ask`).*

### Example workspace: Open-source maintenance

Tasks here use the Claude Code and Codex profiles you chose for open-source work. If a required profile is missing, Callboard blocks that role’s launch.

#### Standing service: Workspace advisor

Advisors in this pool share the workspace’s memory and answer questions in its console. With briefings enabled, an advisor reads the change after the reviewer signs off and briefs you before the author drafts the pull request. *(Uses this workspace’s bound profiles · advises; doesn’t approve for you.)*

#### Example initiative: Ship a dependable service

One initiative (a goal and its tasks) · automatic delivery enabled.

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

*All three built-in templates, with each role’s default agent. Task titles are illustrative. The advisor is a standing per-workspace service, not a fourth template.*

## A handoff in practice

New initiatives deliver handoffs automatically by default. Choose shadow mode to see the next handoff and paste it yourself.

1. **Bind profiles and start a task**
   ```sh
   callboard workspace set demo --claude ~/.claude --codex ~/.codex
   callboard plan demo.1 && callboard start demo.1
   ```
   For an existing pair task in the demo workspace, Callboard launches the author and reviewer in separate `tmux` sessions and worktrees under the workspace’s bound profiles.

2. **Exchange work with explicit signals**
   ```sh
   callboard submit --task demo.1 --revision HEAD
   git review-note --verdict findings|converged ...
   ```
   Callboard routes findings and revisions only when the recipient session is idle and unheld.

3. **Read the briefing in your queue**
   ```sh
   callboard attention --workspace demo
   callboard console --workspace demo
   ```
   With briefings enabled, a workspace advisor briefs you when the review converges. Open questions, holds, and briefings surface in the CLI and local web console.

4. **Approve the outbound gate**
   ```sh
   callboard ask --task demo.1 --kind pr-body ...
   ```
   The author drafts the pull request description. When you approve it, Callboard pushes the branch and opens the pull request.

## The rules behind the picture

- **Signals, not guesses.** Agents submit work, sign review rounds with explicit verdicts, report completion, or ask a question. Callboard doesn’t interpret chat as approval.
- **Idle doesn’t mean available.** Sessions live in interactive `tmux` panes you can attach to anytime. Typing into a session holds automatic delivery until released; a pending handoff waits and doesn’t disappear.
- **Scope is explicit.** Callboard limits which commands a task session can run and which task it can signal. For filesystem isolation on Linux, enable the workspace’s lane. Each session then runs in a bubblewrap mount namespace. Lanes are off by default and share the host network.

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
