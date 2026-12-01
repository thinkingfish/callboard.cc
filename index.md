---
title: What building Callboard taught me
---

# How my experience building Callboard can help you build your own

Callboard is a coordinator for coding agents. It routes work between authors and reviewers, holds delivery when someone types into a session, enforces lanes on its own commands, and keeps the record. Claude Code and Codex are the harnesses that run the agents. I started Callboard to stop relaying review rounds between terminals while keeping the choices about roles, accounts, and decisions with me.

## Automate a repeated handoff first

I already had Claude and Codex reviewing each other's work. The first useful unit was that exchange: an explicit submission, an independent review, a return to the author, and a stopping condition. Start with a workflow you can describe and observe by hand. A second model provides another review, not a guarantee of correctness. [Read: Start with the relay](start-with-the-relay.md).

## Make actions explicit; earn automatic delivery

Agents signal submissions and questions through commands. Callboard never decides that a conversational sentence means approval or completion. I first asked it to predict turns while I relayed them myself, including a pause for my judgment. Before adding delivery, make the coordinator show what it would do and why. [Read: Signals before automation](signals-before-automation.md).

## Treat attention and authority as part of the design

An idle agent is not necessarily available: I may be talking to it. A lead agent can handle work under a grant without becoming me. Show who owns the next action, preserve human holds, and keep each client's work in its lane. Command checks help prevent mistakes; operating-system isolation requires separate work. [Read: Keep the developer in control](keep-the-developer-in-control.md).

## Make failures repeatable

The difficult bugs involved event order: a reply arriving before delivery was recorded, or a submission being placed in the wrong part of a review history. A controllable clock and a simulator made those sequences reproducible. Check both forbidden actions and stalled progress. [Read: Test the order of events](test-the-order-of-events.md).

## What it buys, and what it costs

Callboard demonstrated a live review exchange without a person relaying prompts. It buys less routing work and a record of what happened. Building it also means owning session identity, uncertain delivery, account checks, pause and recovery rules, and tests for their interactions. These records do not establish a general time or money saving. If manual handoffs are not a recurring burden, this experience gives you no reason to build the whole system. Start with the smallest handoff whose removal would help. [Read the starting point and tradeoff](start-with-the-relay.md).
