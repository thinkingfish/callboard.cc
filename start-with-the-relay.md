---
title: Start with the relay
---

# Start with the relay

I started Callboard with a task I could already do by hand: read the latest review round, switch terminals, and tell the next agent to act. Keeping that starting point narrow gave the project a concrete test. Could the software remove the relay while leaving my decisions with me?

[Takeaways](index.md) · Chapter 1 of 4

## Begin with the work you repeat

My kickoff letter described an existing practice. Claude and Codex reviewed each other's work before it reached a pull request. I was the connection between them. The agents exchanged review rounds: notes stored in the repository's Git metadata, each naming the agent, its role, and a commit. Writing an attributed round is called signing it; this is not a cryptographic signature. The letter asked for that connection to become software, while I continued choosing who worked on each project, keeping accounts separate, and answering questions that needed my judgment. Those requirements defined both what the software had to do and what it must not do. [1]

The distinction matters when you are deciding what to build. “Coordinate my agents” leaves you choosing among scheduling, planning, review, memory, and a new user interface. “Pass this submitted revision to its assigned reviewer, then return the findings to its author” gives you an event, a recipient, and something you can inspect. You can watch yourself perform the operation before you ask software to perform it.

A theater's callboard is a useful image: it posts the calls so people know where to go. Directing remains with the director. In this project, Callboard is the coordinator. Claude Code and Codex are harnesses: they run the coding agents. Keeping those names separate helps locate a problem. A coordinator can choose the right recipient and still fail because the harness is waiting at a permission dialog.

The first milestone therefore needed more than the happy path. The kickoff asked for a reviewer that failed to launch, a question that paused one task while independent work continued, and interruptions around launch and delivery. A preview had to show the intended roles and profiles (the harness configuration directory holding each account's login) before either session launched. A missing profile had to call for attention even if another profile was available. These cases were part of the first milestone's definition, not later hardening. [1]

## Keep review independent and bounded

The author and reviewer had separate conversations. The reviewer received the revision and explicitly selected inputs; an assumption left only in the author's chat did not travel with them. That disciplines the author, too. The work has to explain itself to someone who was not present for its construction. [1]

Cross-model review was my existing practice, not an experiment establishing that one model always catches another's mistakes. The evidence is narrower. The first core review found defects in question routing, revision attribution, and the review cap. In one case, a branch could move while the reviewer was working, leaving a converged round naming a commit the reviewer had not checked. Callboard needed a catch-up review when the handed revision and the signed revision differed. [2]

That failure is worth borrowing as a design question. What exactly does “reviewed” refer to in your system? A branch name changes over time. A conversation can discuss several revisions. If the coordinator cannot connect a verdict to the work actually handed over, a reassuring status can conceal unfinished review. Independent review needs an explicit artifact boundary as well as a separate agent.

The kickoff also capped an exchange at five reviewer rounds without convergence. Reaching the cap called for my judgment. The point of a cap is to make an unproductive loop visible while someone can still decide whether the task, the instructions, or the implementation needs to change. A coordinator needs a defined way to stop trying. [1]

## Choose the first slice you can judge

For your own coordinator, start with a written account of one repeated exchange. Identify who may start it, what crosses the handoff, what evidence ends it, and what uncertainty returns it to a person. Then make the proposed next action visible before adding automatic execution. That recommendation follows directly from the narrow relay Callboard began with.

The benefit recorded here is concrete: a live author–reviewer exchange proceeded through findings, revision, and convergence without anyone relaying a prompt. Each handoff went out 1.3 to 2.5 seconds after the event that triggered it, as the author session measured. That observation does not measure overall engineering productivity. The cost visible in the same record is the machinery surrounding delivery: verified sessions (launched by Callboard for the assigned role, with the session ID confirmed from harness records under the bound account profile), profile binding, explicit pauses, revision tracking, and reconciliation after interruption. [2][3]

If you rarely perform the relay, those obligations may outweigh its removal. If you perform it repeatedly, they tell you what a first version must account for. The first milestone asked for a CLI, a status command, and an attention list; a richer terminal interface could wait. A small interface was enough to test whether the underlying responsibility was worth automating. [1]

## Repository scale

At `callboard@39501af`, the history begins on November 28, 2026 and reaches the pinned commit on November 30. It contains 301 commits. All but two of the 242 non-merge commits carry a co-author line naming a coding agent. The tracked files under `src/` and `test/` contain 51,830 lines, counting comments and blank lines. These are measures of the repository at that point, not elapsed labor, developer hours, or the size of the minimum relay. The record does not supply a developer-hours total.

To check the measurement at that revision, inspect the first and last entries from `git log --reverse --format="%h %aI" 39501af`, count commits with `git rev-list --count 39501af`, and count lines in the tracked files with `git ls-files src test | xargs wc -l`. To inspect the co-author trailers, run `git log 39501af --no-merges --format='%h %(trailers:key=Co-Authored-By,valueonly)'`: 240 commit entries name an agent; two have no co-author trailer. This records attribution, not how the work was divided between people and agents.

## Sources

References throughout this piece use `callboard@39501af`: the [Callboard repository](https://github.com/thinkingfish/callboard) at commit 39501af. They describe evidence available at that revision, not a claim about later releases.

1. `callboard@39501af:docs/kickoff-m1.md:3,7–61` — motivation, selected inputs, launch rules, pauses, cap, and initial interface.
2. `callboard@39501af:docs/journal/2026-11-28-m1-core.md:70–205` — live automatic exchange, independent review findings, and the delivery machinery.
3. `callboard@39501af:docs/design-m1.md:101–106` — confirmation from harness session records under the bound profile.

[Back to takeaways](index.md) · [Next: Signals before automation](signals-before-automation.md)
