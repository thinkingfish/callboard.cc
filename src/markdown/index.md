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

- [Set up your own](https://callboard.cc/guides/setup/)
- [Explore the repository](https://github.com/thinkingfish/callboard)
- [Try the M1 demo](https://github.com/thinkingfish/callboard/blob/main/docs/demo-m1.md)
- [Read the design](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md)

## One workspace, fully coordinated

In Callboard, a **workspace** keeps one body of work apart from another, such as personal projects and open-source maintenance. Each workspace has its own initiatives (goals and their tasks), and each initiative records the repositories it works in. You bind a workspace to the Claude Code and Codex profiles its sessions use. A profile is the configuration directory for an account. Two workspaces that share a profile also share everything stored in it, such as the account’s conversation history and settings. To keep two accounts apart, bind each workspace to its own profile directories.

A workspace has its own preferences, such as whether new initiatives start with Callboard typing handoffs into sessions automatically. Its advisors, the sessions that brief you after a review, share one memory. Callboard launches sessions only under the profiles bound to their workspace. The prompts it sends them carry only that workspace’s data. By default, a session can still read other workspaces’ files. For filesystem isolation on Linux, turn on the workspace’s lane (see “Scope is explicit”). ([SVG diagram](https://callboard.cc/managed-workspace.svg))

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

This workspace’s advisors share its memory and answer questions in its console. By default, after the reviewer signs off, an advisor reads the change and briefs you before the author drafts the pull request. *(Uses this workspace’s bound profiles · advises; doesn’t approve for you.)*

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
   callboard initiative add retry --workspace demo --name "Retry policy" --repo .
   callboard task add retry --branch retry/policy --title "Implement a retry policy"
   callboard plan retry.1 && callboard start retry.1
   ```
   Run these commands from the repository you want to work on. `workspace set` creates the demo workspace and binds its two profiles. If the workspace already exists, the command updates its profiles. The demo workspace holds the retry initiative. Its first task is retry.1. Starting the pair task launches its author and reviewer in separate `tmux` sessions and worktrees under the workspace’s bound profiles.

2. **Exchange work with explicit signals**
   ```sh
   callboard submit --task retry.1 --revision HEAD
   git review-note --verdict findings|converged ...
   ```
   Callboard routes findings and revisions only when the recipient session is idle and unheld.

3. **Read the briefing in your queue**
   ```sh
   callboard attention --workspace demo
   callboard console --workspace demo
   ```
   When the review converges, a workspace advisor briefs you unless you turned briefings off globally, for this workspace, or for this initiative. Open questions, holds, and briefings surface in the CLI and local web console.

4. **Approve the outbound gate**
   ```sh
   callboard ask --task retry.1 --kind pr-body ...
   ```
   The author drafts the pull request description. When you approve it, Callboard pushes the branch and opens the pull request.

## The rules behind the picture

- **Signals, not guesses.** Agents submit work, sign review rounds with explicit verdicts, report completion, or ask a question. Callboard doesn’t interpret chat as approval.
- **Idle doesn’t mean available.** Sessions live in interactive `tmux` panes you can attach to anytime. Typing into a session holds automatic delivery until released; a pending handoff waits and doesn’t disappear.
- **Scope is explicit.** Callboard checks its own commands to catch mistakes. It refuses developer-only commands from a task session and checks that the session signals its own task. For filesystem isolation on Linux, turn on the workspace’s lane (`lanes.enabled`). Each session then runs in a bubblewrap mount namespace that excludes repositories, worktrees, and profiles belonging only to other workspaces. Lanes are off by default and share the host network.

## Built in the open.

The implementation, design decisions, and engineering journal live together in the repository.

### Try it locally (Milestone 1)

Requires Node.js, `git`, `tmux`, Claude Code and/or Codex, `gh` for PR watching, and the `git review-note` bridge (`bridge/install.sh`).

- [Set it up, step by step](https://callboard.cc/guides/setup/)
- [Reproduce the M1 demo](https://github.com/thinkingfish/callboard/blob/main/docs/demo-m1.md)
- [Repository & quickstart](https://github.com/thinkingfish/callboard)
- [Issues](https://github.com/thinkingfish/callboard/issues)

### Study the design

Concrete notes on the hard parts of coordinating live CLI coding agents, written alongside the code.

- [Nonced prompts & typed-prompt holds](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md#when-callboard-types-into-a-session)
- [Restarts & race-free handoff receipts](https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md#restarts-and-uncertainty)
- [Runtime adapter evaluation (tmux vs. Paseo)](https://github.com/thinkingfish/callboard/blob/main/docs/adapter-evaluation.md)
- [Engineering journal](https://github.com/thinkingfish/callboard/tree/main/docs/journal)
