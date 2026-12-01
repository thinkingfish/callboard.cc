---
title: What building Callboard taught me
---

# How my experience building Callboard can help you build your own

Callboard is a coordinator for coding agents. It types each handoff into the next agent's terminal session, holds delivery during a human conversation, keeps each agent's Callboard commands within its own task and client (a customer or my company, each with separate agent accounts), and keeps the record. I started Callboard to stop relaying review rounds between terminals while keeping the choices of roles, accounts, and decisions with me.

![Five steps: relay one exchange by hand; add explicit signals; predict turns while you still relay; deliver after checks pass; when order bugs appear, replay them in a seeded simulator.](sequence.svg)

*Figure 1. The recommended build order. Deliver only after predictions match the turns you relay yourself. Add a controllable clock early.*

## Automate a repeated handoff first

Start with an exchange you can observe by hand: a submission, independent review, findings returned to the author, and a stopping condition, such as a round with no findings or open questions. Codex reviewing Claude's work adds a second review, not a guarantee of correctness. [Start with the relay](start-with-the-relay.md).

## Make actions explicit; earn automatic delivery

Agents signal submissions and questions through commands. Callboard never interprets chat as approval or completion. I first asked it to predict turns while I relayed them myself, including a pause for a question only I could answer. [Signals before automation](signals-before-automation.md).

## Treat attention and authority as part of the design

An idle agent may still be talking with me. A lead agent can act on work I delegate, but its messages are not my decisions. Show who owns the next action, hold sessions during human conversations, and keep each client's work out of others' sessions. Command checks help prevent mistakes but do not isolate clients; operating-system isolation is still a proposal. [Keep the developer in control](keep-the-developer-in-control.md).

## Make failures repeatable

Difficult bugs involved event order: a reply arriving before delivery was recorded, or a submission placed at the wrong point in a review history. A controllable clock and simulator made those sequences reproducible. Check both forbidden actions and stalled progress. [Test the order of events](test-the-order-of-events.md).

## What it buys, and what it costs

In a live review exchange, Callboard sent each handoff 1.3 to 2.5 seconds after the event that triggered it, with nobody relaying. It buys less routing and a record of events. Building it means owning session identity, uncertain delivery after a restart, account checks, pause and recovery rules, and tests of how those rules interact. For scale, the [Callboard repository](https://github.com/thinkingfish/callboard) at commit `39501af` grew from a new repository between November 28 and 30, 2026, to 301 commits and about 52,000 lines under `src/` and `test/`. Agent co-author lines appear on 240 of its 242 non-merge commits; the record does not measure my hours. If manual handoffs are not a recurring burden, this experience gives you no reason to build the system. [How these were measured](start-with-the-relay.md#repository-scale).
