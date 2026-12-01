---
title: Signals before automation
---

# Signals before automation

I asked Callboard to predict the next turn while I still carried the prompts between agents. That separated two questions: did it understand the exchange, and could it safely deliver the next message? A prediction was something I could check before trusting an action.

[Takeaways](index.md) · Chapter 2 of 4

## Give the coordinator a protocol

Callboard takes workflow signals from commands and review headers. An author runs `callboard submit` to hand over a revision and name its review inputs. An agent that needs my judgment runs `callboard ask` for its task. A reviewer marks each round `converged` or `findings` in its header. Callboard does not read the conversational text to infer that a question is mine to answer, or that a review has converged. [1]

This choice exposed a gap in the original review protocol. A round header did not reliably say whether the reviewer had no findings and no open questions. I approved an explicit verdict field. A round without a verdict could then be held for a decision rather than interpreted from prose. The protocol gained a fact the coordinator needed, instead of making the coordinator guess. [2]

There is a cost to that choice: an agent can write a perfectly understandable question in the wrong place. One worker finished a survey and asked in its chat whether to continue. Nobody received that question through Callboard's attention view, and it sat for hours. The journal traces the failure to an unclear communication contract: agents had not been told that a coordinator's prompt did not imply a person was reading the reply. [3]

The response preserved the explicit protocol. Briefings now explained who was speaking and which signals each role owed. A stopped session could be surfaced when it owed a signal, without interpreting its reply. For your own system, teach the reporting contract at the point where work begins. “Never infer from prose” only works if the agents know where results and questions must go.

## Observe before delivering

I called the prediction-only stage shadow mode: Callboard predicted each turn while I still relayed every prompt. My acceptance bar for it was two complete exchanges, including a decision pause (an agent's question that stopped the exchange until I answered), with no wrong role or account and no missed pause. I marked each prediction right or wrong by hand. The review rounds alone could not catch a missed pause, because they record who acted, not when I held the relay for a decision. After reading the results, I turned on delivery myself. [1][2]

The core journal records two completed exchanges with every prediction marked right. In the exchange with a question, Callboard predicted that it was waiting on me and held until I answered. These were observations against a defined bar, not proof that every possible future exchange would be routed correctly. Later, a live exchange ran with automatic delivery and no manual relay. [2]

You can borrow this method without copying its exact trial size. First record what the coordinator would do. Compare that with the decision you actually make. Include a case where doing nothing is correct. Only then let it act within the boundary you tested. Keep prediction errors visible; otherwise shadow mode becomes a demonstration that cannot teach you anything.

Once delivery was on, I stopped judging predictions, and the commands I used to mark them were removed on 2026-11-30. Callboard still predicts every turn; with delivery on, it acts on the prediction rather than relying on me to relay the prompt. For initiatives with delivery off, Callboard still shows a prompt for relaying by hand (`callboard relay show` and `callboard relay done`). This chapter describes the method that earned trust, not those commands. [4][5][6]

## Separate a turn from permission to deliver

Knowing whose turn comes next does not mean it is safe to type into their session. Callboard runs each agent in a tmux session. It learns that a turn started or ended from the harness's hook or notify events, and reads the screen to confirm an empty input box. Before sending, it also checks the launch identity, the bound profile, and the absence of a human hold. Its delivery checks sit after the turn decision. [5]

![A predicted turn becomes a pending handoff. Delivery checks either send the prompt or keep the handoff pending with a reason, and the next pass runs the checks again.](handoff.svg)

*Figure 1. How a predicted turn reaches an agent's session, drawn from `callboard@39501af:docs/design-m1.md:101–156`. A handoff that fails any check stays pending with its reason shown, and Callboard's watcher, which repeats its checks in a loop, checks it again on every later pass. A typed hold fails the check until the developer releases it. The figure describes that revision; later revisions may differ.*

| Figure element | Evidence in the same design note |
| --- | --- |
| Pending handoff | Lines 144–145: handoffs wait without cancellation or resending during a hold |
| Delivery checks and send | Lines 101–112: all checks must pass before delivery |
| Waiting reason | Lines 141–149: the hold and its reason remain visible |
| Re-check on the next pass | Lines 151–152: after release, the next pass may deliver, subject to the other checks |

After a send, the coordinator still needs evidence of what happened. The kickoff distinguished an adapter accepting the prompt, a recipient reading the round, and a recipient acting by signing the next round. If a restart left arrival uncertain, the instruction was to show the uncertainty instead of resending blindly. [1]

These distinctions are useful even in a very small coordinator. “Next,” “safe to send,” and “acted on” answer different questions. Store them separately enough that a restart can reconstruct the situation. Otherwise a convenience retry can become duplicate work, while a cautious refusal can become an invisible stall. The next chapter follows the same distinction into the developer's own conversations.

## Sources

1. `callboard@39501af:docs/kickoff-m1.md:20–57` — shadow bar, signals, and delivery evidence.
2. `callboard@39501af:docs/journal/2026-11-28-m1-core.md:51–83,184–189,223–226` — observed exchanges and verdict decision.
3. `callboard@39501af:docs/journal/2026-11-30-speaker-tags.md:12–46,61–98` — missed question and reporting contract.
4. `callboard@39501af:docs/report-m1.md:18–20` — retired shadow-review commands.
5. `callboard@39501af:docs/design-m1.md:101–156,1212–1224` — delivery gates, pending holds, and manual relays with delivery off.
6. `callboard@39501af:docs/journal/2026-11-30-drop-shadow-review.md:12–22` — why shadow review was removed.

[Back to takeaways](index.md) · [Next: Keep the developer in control](keep-the-developer-in-control.md)
