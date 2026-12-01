---
title: Keep the developer in control
---

# Keep the developer in control

I wanted to stop carrying messages, while still deciding what work meant and when it could proceed. That required a place for my attention, rules for agents acting on work I delegate, and a way to keep automatic delivery out of a conversation I had entered myself.

[Takeaways](index.md) · Chapter 3 of 4

## An idle session can still belong to a conversation

Suppose I type a question to an author. The author answers and becomes idle. Its input box is now empty, but I may be about to ask a follow-up. Checking only whether the agent is busy would let Callboard insert a pending handoff into that conversation. The design notes describe exactly this gap between an empty input box and a session available for automatic work. [1]

Callboard marks the prompts it sends. After excluding recognized harness-internal notifications, it treats a prompt without a coordinator marker as typed input and records a hold on that session. A lead's tagged message creates a separate hold owned by the lead. The lead can release that hold itself if I have delegated that to it. [2][3] The pending handoff stays pending, with its reason visible. When I release the hold with `callboard release`, delivery is considered again, subject to the other checks. The hold belongs to the session that received the typed prompt. It is a record of an intervention, rather than a guess that enough quiet time means the conversation is over. [1]

This is a useful rule to carry into any coordinator: distinguish readiness from ownership. An idle worker may be waiting on the coordinator, a person, or another agent. The interface should make that distinction available to the person deciding what happens next. Otherwise automatic work can be technically well-timed and still interrupt the wrong activity.

## Say who is acting for whom

The control plane here consists of the developer, a lead agent acting on work I delegate, and Callboard. The data plane consists of the authors, reviewers, and workers doing the tasks. That vocabulary is useful only if it explains authority. The lead can plan, check, and merge under the delegations it holds; its presence does not make every message from it my decision.

I made the speaking convention explicit: only my messages arrive without a tag. Callboard's messages identify the coordinator, and a lead's messages identify the lead. The briefing tells an agent to send anything needing my permission through the explicit question channel. A recognizable speaker helps the agent know whether to report back, continue its work, or ask me for a decision. [2]

Delegation also changed what “needs your attention” had to mean. In one task, the attention list showed a converged review as needing me even though I had authorized the lead to handle the follow-up. The actual decision awaiting me, approval of the PR body, was missing as an item. I asked for delegated work to be distinguished from work requiring my judgment. [3]

Callboard's delegation records name an agent, a kind of action, and a scope within one client. Covered items appear as delegated. If the delegate posts no status note (`callboard note`) for the configured interval (30 minutes by default), they return to the developer. Some actions remain outside delegation, including answering my questions and changing delivery policy. These rules let the attention list carry responsibility instead of merely counting unfinished things. [3]

For a team considering a coordinator, this is part of its construction cost. Someone must decide which actions can be granted, how narrowly to scope them, and what happens when the delegate disappears. A list of active agents cannot answer those questions on its own.

## Keep command lanes honest

I also wanted the agents doing the work to stay in their own client lanes. Callboard's command gate limits a launched agent's reads to its own client and its signals to its own task, and refuses developer actions unless a delegation covers them. Review found a less obvious leak: a task waiting for another client's task could reveal that other task in its status text. Filtering the main task list had not filtered every relationship displayed inside it. [4]

The fix used a generic description for the other client's task. The lesson extends beyond top-level lists: check dependencies, errors, and explanations too. A view can be scoped correctly at its entrance and still disclose another client's identifiers through a related object.

The journal states a limit that must stay attached to this account. Those lanes check Callboard commands using the launched session's environment. Sessions run as the same operating-system user. Direct filesystem access or bypassing that environment can defeat the command checks. Namespaced filesystem isolation was proposed separately; it was not delivered by the command-lane change. [4]

Build and name each boundary according to what it enforces. A command policy can prevent accidental cross-task actions and keep normal views scoped. Strong client isolation needs an operating-system boundary. Confusing the two would make the coordinator's reassuring interface promise more than its implementation provides.

## Sources

1. `callboard@39501af:docs/design-m1.md:114–160` — typed holds and delivery.
2. `callboard@39501af:docs/journal/2026-11-30-speaker-tags.md:19–46,72–83` — speaker convention, permission channel, and delegate-owned holds.
3. `callboard@39501af:docs/journal/2026-11-29-delegation.md:12–46,75–97` — motivation, scopes, limits, and stale delegation.
4. `callboard@39501af:docs/journal/2026-11-29-agent-lanes.md:12–35,77–91,173–198` — command lanes, dependency disclosure, and isolation limits.

[Back to takeaways](index.md) · [Next: Test the order of events](test-the-order-of-events.md)
