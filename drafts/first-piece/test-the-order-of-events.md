---
title: Test the order of events
---

# Test the order of events

I chose deterministic simulation after failures involving event order had become work of their own. A coordinator has to reason about events reported by other processes. Testing only the orderly sequence leaves the difficult cases unexplored: a fast reply, a delayed hook event (the harness’s report that a turn started or ended), a restart, or a person changing a decision.

[Takeaways](index.md) · Chapter 4 of 4

## Control the waits you own

The test work first separated Callboard's timers from real process activity. End-to-end tests had waited in real time for grace periods, idle detection, delegation staleness, and launch confirmation. Under load, those waits stretched and tests timed out. I asked to mock time where the condition really was time. [1]

Callboard gained one clock for its time decisions. Tests could advance it instead of sleeping through an interval. That did not make a real process finish sooner. The distinction remained explicit: a test waiting for a Callboard deadline advances the clock; a test waiting for the fake agent or terminal waits for evidence that the event happened. The repository instructions preserve that rule. [1][2]

This is a practical first investment for your own coordinator. Put time behind a boundary while the program is small. Then tests can ask whether a timeout behaves correctly without paying for the timeout or guessing how fast a shared machine will run. Keep external-process evidence separate so advancing time does not pretend the outside world has caught up.

## Check the rule as well as the implementation

The first deterministic step enumerated short event sequences for the pure workflow core: the code that parses the review thread and predicts turns from the supplied task state, without launching sessions or sending prompts. [2] Its journal records four violations: three were incorrect properties, and one exposed an engine bug. That outcome is a reminder that a test's statement of correctness is also an engineering artifact. [3]

One proposed property said a typed prompt should prevent a turn from being predicted for the held session. That was the wrong layer. Prediction still needed to identify whose turn it was; the delivery gate enforced the hold. Changing the prediction could cancel a pending handoff that should instead wait. The model helped clarify the distinction used in the earlier chapters. [3]

Another sequence exposed real lost work. A pending handoff was cancelled when the event that triggered it stopped being current, for example when the developer lowered the round cap. Raising the cap again, or changing a verdict back, made the same trigger current, but the cancelled record prevented a new handoff. The fix revived handoffs cancelled as superseded, while preserving the rule that an already sent handoff stayed sent. This was an event-history problem, not something a longer sleep would repair. [3]

For your tests, write properties in terms of obligations the reader can understand: a hold prevents delivery; a delivered handoff is not delivered again; the intended participant receives the work. When a property fails, check whether it describes the right layer before making the implementation satisfy it.

## Replay the race

The next step put the real engine and command handlers against simulated runtime, harnesses, developer, and clock under a seeded scheduler. The seed made an event sequence replayable. A shrinker reduced a failure to a smaller regression case. The scope was deliberately limited: this stage covered one author–reviewer task, and it interleaved events only between whole passes of Callboard's watcher, the loop that reads new events and acts on them. It did not cover every possible execution. [4]

One named scenario reproduced a handoff race. After delivery pressed Enter, the agent could accept the prompt, act, and report the end of its turn before Callboard recorded delivery's timestamp. The resulting event order made the session appear to remain working. A completed turn could therefore prevent future delivery. The journal records the scenario reproducing the failure before the fix and, after it, running until the task closed. The scenario stays in the test suite as the fix's regression test. [4]

The simulator also exposed a submission-history error. Callboard placed a submission relative to the review thread when it ingested the signal, rather than when the author sent it. If a review arrived in between, the submission could appear to follow convergence and send the same converged commit back for review. The lesson is to record the ordering evidence when the event occurs, instead of manufacturing history from the moment a consumer notices it. [4]

## Measure progress separately from safety

The simulator journal distinguished invariant violations from progress failures. Lost hooks, unknown session state, and crashes could leave work stalled without sending to the wrong recipient or duplicating a handoff. A coordinator that avoids forbidden actions can still fail to move the work forward. [4]

Borrow both kinds of question. Could this sequence do something it must never do? Could it leave a task waiting forever with nobody responsible for recovery? Preserve the smallest failing sequence and give the eventual fix that sequence as a regression test. Simulation makes the model inspectable; live trials still establish what actually happens at the harness boundary.

For a first build, the sequence I would take from this experience is a manual workflow, explicit signals, visible predictions, gated delivery, and reproducible failure cases. Put time behind a controllable clock from the first step, as the first section of this chapter recommends; add the simulator when event-order failures appear. Each step gives you evidence for the next. You can stop when the recurring work you wanted removed is gone, with enough record left to understand the exceptions.

## Sources

1. `callboard@39501af:docs/journal/2026-11-29-test-clock.md:12–38,55–95` — controllable time and remaining real-process waits.
2. `callboard@39501af:AGENTS.md:35–53,65–74` — test waits and simulator conventions.
3. `callboard@39501af:docs/journal/2026-11-29-sim-core.md:49–109` — incorrect properties and revived handoffs.
4. `callboard@39501af:docs/journal/2026-11-30-sim-engine.md:12–44,105–144` — simulator scope, races, and progress failures. Findings here describe that effort's observations, not a claim that every reported bug remains open at the pinned revision.

[Back to takeaways](index.md) · [Read again: Start with the relay](start-with-the-relay.md)
