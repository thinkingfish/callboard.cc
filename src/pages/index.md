---
layout: ../layouts/Page.astro
title: One client, fully coordinated
description: How Callboard connects a developer, lead, advisor, and three kinds of coding-agent tasks.
kind: home
order: 1
date: 2026-12-01
feed: true
---

<section class="intro" aria-labelledby="title">
<p class="eyebrow">A coordinator for coding agents</p>

<h1 id="title">Keep the work moving.<br />Keep the decisions yours.</h1>

<p class="intro-copy">Callboard carries work between authors and reviewers, keeps track of what’s waiting, and brings the decisions back to you.</p>

<p class="intro-links"><a href="https://github.com/thinkingfish/callboard">Explore the repository</a><span aria-hidden="true">/</span><a href="https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md">Read the design</a></p>
</section>

<section id="how-it-works" aria-labelledby="diagram-title">
<div class="section-heading">
<h2 id="diagram-title">One client, fully coordinated</h2>
<a class="small-link" href="/managed-client.svg">Open the SVG diagram</a>
</div>

<p class="section-intro">An example setup, from direction and judgment to the agents doing the work.</p>

<div class="architecture" role="group" aria-label="A managed client coordinated by Callboard">
<div class="section-label">Direction &amp; judgment</div>
<div class="decision-row">
<article class="person-node">
<h3>You, the developer</h3>
<p>Choose goals, roles, and accounts. Delegate what you want handled. Answer the questions that need your judgment, including approving each pull request’s description before the author pushes and opens it.</p>
<span class="node-foot">Final decisions stay here</span>
</article>
<article class="person-node">
<h3>Lead agent</h3>
<p>Plan and check work across tasks. Start ready work and handle follow-up within the authority you delegate.</p>
<span class="node-foot">Acts within a scoped delegation · cannot answer as you</span>
</article>
</div>
<div class="connector top-connector">
<span>questions, decisions &amp; delegations</span>
</div>
<article class="coordinator">
<div class="coordinator-name">
<span class="eyebrow">The coordinator</span>
<h3>Callboard</h3>
</div>
<div class="coordinator-copy">
<p>Launch the right sessions. Route the next handoff, and hold it when you type into that session yourself.</p>
<p>Show what needs attention. Record what happened.</p>
</div>
</article>
<div class="records" role="group" aria-label="Callboard’s records">
<div>
<span class="record-label">State in SQLite</span>
<p>Assignments, handoffs, questions, events</p>
</div>
<div>
<span class="record-label">Review records in Git metadata</span>
<p>Attributed rounds for pair and docs tasks</p>
</div>
</div>
<div class="connector task-connector">
<span>prompts go out · explicit signals come back (submit, review, done, ask)</span>
</div>
<div class="client-scope">
<div class="client-heading">
<div>
<span class="eyebrow">Example client</span>
<h3>One bound account context</h3>
</div>
</div>
<p class="client-description">A customer or your own company, with its own bound Claude Code and Codex profiles.</p>
<article class="advisor-service">
<div class="advisor-head">
<span class="eyebrow">Standing service</span>
<h4>Client advisor</h4>
</div>
<div class="advisor-copy">
<p>A per-client advisor pool with shared client memory. When a pair or docs review converges, an advisor reads the change and briefs you before the author drafts the pull request; it also answers questions about what you read in the console.</p>
<span class="node-foot">Uses this client’s bound profiles · advises; doesn’t approve for you</span>
</div>
</article>
<div class="initiative-scope">
<div class="initiative-heading">
<div>
<span class="eyebrow">Example initiative</span>
<h4>Ship a dependable service</h4>
</div>
<span class="scope-note">One initiative (a goal and its tasks) · handoffs sent automatically</span>
</div>
<div class="task-grid">
<article class="task">
<span class="template-label">pair</span>
<h5>Implement a retry policy</h5>
<div class="roles">
<div class="role">
<span>Author</span>
<span>Claude Code</span>
</div>
<div class="role">
<span>Reviewer</span>
<span>Codex</span>
</div>
</div>
<ul class="task-steps">
<li>Submit a revision</li>
<li>Review, return findings, revise</li>
<li>Converge, then brief the developer</li>
</ul>
<p class="task-note">Separate conversations and worktrees.</p>
</article>
<article class="task">
<span class="template-label">docs</span>
<h5>Explain the retry policy</h5>
<div class="roles">
<div class="role">
<span>Author</span>
<span>Codex</span>
</div>
<div class="role">
<span>Editor</span>
<span>Claude Code</span>
</div>
</div>
<ul class="task-steps">
<li>Write against pinned sources</li>
<li>Review for named readers</li>
<li>Check for code behavior changes; run reader trials</li>
</ul>
<p class="task-note">The same review loop, with a docs charter.</p>
</article>
<article class="task">
<span class="template-label">solo</span>
<h5>Refresh the local tools</h5>
<div class="roles">
<div class="role">
<span>Worker</span>
<span>Claude Code</span>
</div>
<div class="report-row">
<span>Completion report</span>
<code>callboard done</code>
</div>
</div>
<ul class="task-steps">
<li>Run a bounded chore</li>
<li>Check the result</li>
<li>Report the outcome</li>
</ul>
<p class="task-note">One worker. No reviewer or review thread.</p>
</article>
</div>
<p class="client-footer">Every task has its own branch, with separate conversations and worktrees for each role.</p>
</div>
</div>
<p class="diagram-caption">All three built-in templates, with each role’s default agent. Task titles are illustrative. The advisor is a standing per-client service, not a fourth template.</p>
</div>

</section>

<section class="principles" aria-labelledby="principles-title">
<h2 id="principles-title">The rules behind the picture</h2>
<dl>
<div>
<dt>Signals, not guesses.</dt>
<dd>Agents submit work, sign review rounds, report completion, or ask a question. Callboard doesn’t interpret chat as approval.</dd>
</div>
<div>
<dt>Idle doesn’t mean available.</dt>
<dd>A human conversation holds automatic delivery until released. A pending handoff waits; it doesn’t disappear.</dd>
</div>
<div>
<dt>Scope is explicit.</dt>
<dd>Client profiles and command checks keep routine work in its lane. These checks are not operating-system isolation.</dd>
</div>
</dl>
</section>

<section class="source-section" aria-labelledby="built-in-the-open">

## Built in the open.

The implementation, design decisions, and engineering journal live together in the repository.

<nav aria-label="Project resources">
<a href="https://github.com/thinkingfish/callboard">Source code</a>
<a href="https://github.com/thinkingfish/callboard/blob/main/docs/design-m1.md">Design notes</a>
<a href="https://github.com/thinkingfish/callboard/tree/main/docs/journal">Engineering journal</a>
<a href="https://github.com/thinkingfish/callboard/issues">Issues</a>
</nav>
</section>
