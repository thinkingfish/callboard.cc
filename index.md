---
title: What building Callboard taught me
---

# How my experience building Callboard can help you build your own

Callboard is a coordinator for coding agents. It routes author–reviewer handoffs, holds delivery when someone types into a session, limits agents' Callboard commands by client and task, and keeps the record. Claude Code and Codex are the harnesses running the agents. I started Callboard to stop relaying review rounds between terminals while keeping decisions about roles and accounts with me.

![Five steps: relay one exchange by hand; add explicit signals; predict turns while you still relay; deliver after checks pass; replay failures with a controllable clock and simulator.](sequence.svg)

*Figure 1. The recommended build sequence. Each step produces evidence for the next.*

## Automate a repeated handoff first

I already had Claude and Codex reviewing each other's work. Start with an exchange you can observe by hand: a submission, independent review, findings returned to the author, and a stopping condition. A second model provides another review, not a guarantee of correctness. [Start with the relay](start-with-the-relay.md).

## Make actions explicit; earn automatic delivery

Agents signal submissions and questions through commands. Callboard never interprets chat as approval or completion. I first asked it to predict turns while I relayed them myself, including a decision pause. Make the coordinator show what it would do before letting it act. [Signals before automation](signals-before-automation.md).

## Treat attention and authority as part of the design

An idle agent may still be talking to me. A lead can act on work I delegate, but its messages are not my decisions. Show who owns the next action, hold sessions during human conversations, and keep each client's work out of others' sessions. Command checks help prevent mistakes; operating-system isolation requires separate work. [Keep the developer in control](keep-the-developer-in-control.md).

## Make failures repeatable

Difficult bugs involved event order: a reply arriving before delivery was recorded, or a submission placed at the wrong point in a review history. A controllable clock and simulator made those sequences reproducible. Check both forbidden actions and stalled progress. [Test the order of events](test-the-order-of-events.md).

## What it buys, and what it costs

Callboard demonstrated a live review exchange without manual relaying. It buys less routing work and a record of events. Building it means owning session identity, uncertain delivery, account checks, pause and recovery rules, and interaction tests. For scale, `callboard@39501af` spans November 28–30, 2026: 301 commits and about 52,000 lines under `src/` and `test/`, including comments and blanks. Those measure repository size, not developer hours or general savings. If manual handoffs are not a recurring burden, this experience gives you no reason to build the whole system. [Starting point, tradeoff, and measurement](start-with-the-relay.md).
