---
status: open
opened: 2026-12-31
updated: 2026-12-31
---

# Interactive setup guides

This entry is a plan. No guide page exists yet.

## Goal

Two guides on callboard.cc, each of which takes a reader from start to end without other help:

1. **Set up your own Callboard**, for someone who has never run it. It ends with a merged pull request (PR) that one agent wrote and another reviewed.
2. **Start a new workspace**, for someone who already runs Callboard.

The reader says what applies to them, sees only those steps, copies commands with their own names in them, and checks each step before the next.

## Decision Criteria

Written before any page. The work ships when all of these hold:

- A reader with no prior knowledge finishes each guide on a clean Callboard home. This entry records every place where the reader stopped or guessed. A stop is fixed, and a new reader tries again.
- Every command shown ran as shown at the pinned Callboard commit, and this entry says how.
- With scripts off, both guides can be finished.
- Both guides work by keyboard, at 390 px wide, and in both color themes.
- `pnpm check` passes, and the home page links to both guides.

If readers with scripts off cannot finish, the design is wrong, not just the wording.

## Scope

The site only. Gaps in Callboard's own guide go to its docs writer as ideas. The guides do not mention the built-in setup lead that Callboard plans. No hosting, domain or Cloudflare setting changes.

## Decisions for the developer

| | Recommendation | Other choice |
| --- | --- | --- |
| **Script** | One small script of the site's own, which only fills in names, adds Copy buttons and remembers the answers in the browser | No script: readers replace the example names by hand |
| **Who hears that a guide is stale** | A weekly GitHub Actions run against Callboard's `main`; GitHub emails its failure | Check only when someone changes the guides |
| **Size** | Two PRs: the first guide with the shared parts, then the second guide | One PR |
| **Trials** | You sign in to scratch Claude Code and Codex profiles, and allow one private scratch repository on GitHub | Trials stop at the first step that needs an account, and "Done when" is not met |

## Design

### What the reader sees

One page per guide. At the top, a few questions and name fields. Below, the numbered steps. Each step has:

1. Why it is there, in a sentence or two, and any new term explained.
2. The command.
3. **Check that it worked**: a command that changes nothing, and what it should print.
4. The likely wrong results, each of which opens to its fix.

Pictures of one step of each guide, from a throwaway prototype: [guide 1](setup-guides/guide-1-step.png), [guide 1 on a phone, dark](setup-guides/guide-1-phone-dark.png), [guide 2](setup-guides/guide-2-step.png). They show one step on its own; the guide has all of its steps on one page.

### Scripts

| Way | What the reader gets | Cost |
| --- | --- | --- |
| Separate pages for each combination | Only their steps | Guide 1 alone has 3 choices of agents × 2 of lanes = 6 pages. Names are not filled in |
| HTML and CSS | Only their steps, on one page | Names are not filled in. Answers are lost on reload |
| Shell variables: set `WS=orchard` once, and every command uses `"$WS"` | Names filled in, with no script | Must be set again in each new terminal, and the guide needs at least two. Commands are harder to read and to reuse later |
| **HTML and CSS, plus a small script (recommended)** | All of it | The site gets its first script, and a policy to keep it small |

Choices use radio buttons and CSS (`:has()`), so they need no script. A browser without `:has()` shows every variant, each with a label such as "If you use only Claude Code". With scripts off, commands show the example names, and the page lists which names to replace.

The script would:

- be one file, `public/guide.js`, loaded only by the guides, with no dependency and no build step;
- accept only letters, digits and `. _ ~ / -` in a name, not starting with `-`. Otherwise it keeps the example and says why, so that nothing typed there can change what a command does;
- keep the answers in the browser's local storage, with a button that forgets them. A reader stops for sign-ins and reviews, and would otherwise lose them on a reload.

A content policy in each guide's HTML enforces the limits: scripts, styles and images from the site only, no connections, no forms sent, and everything else refused. It is in the page, so it needs no hosting change. It does not stop a script from opening a new address, so `scripts/check-dist.mjs` would also:

- accept a `<script>` only on the guides, and only this file;
- require the policy, word for word, on each page that loads it;
- fail if the file names a way to send or navigate (`fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `import`, `location`, `open(`).

Every other page stays free of scripts.

### One source

Each guide is one Markdown file, `src/guides/<name>.md`. Everything else is generated from it:

- **the page**, where example names become the fields' values and conditions become the choices;
- **the Markdown copy**, which is the file itself;
- **the command check**, which runs the file's commands.

Conditions are HTML comments (`<!-- if: lanes -->`), each followed by a visible label, so the file reads well as plain Markdown.

The steps are written for the site, not copied from `docs/guide/`. The modules there total about 50,000 words, with source references for operators; a newcomer needs a small part, in another order. Each step links to the module it comes from, at the pinned commit. What keeps the steps true is running them:

- `src/lib/site.ts` pins one Callboard commit for the guides, and each guide shows it with its date. Guide 1 has the reader check out that commit, so a later change in Callboard cannot break the steps for them. Its last step moves them to the newest version. Guide 2 shows how to compare their version with it.
- `scripts/check-guides.mjs` gets that commit and runs each guide's commands, once for each combination of choices, in a temporary home with its own tmux server. It compares each result with what the guide says the reader should see. It uses no account.
- Commands that need a real agent or GitHub (from `callboard start` to the merge) are marked in the source. The script checks only that `callboard help` still lists the command and its flags. The reader trials run them for real.

It is not part of `pnpm check`, which works offline. A CI job runs it on each PR at the pinned commit, and once a week against Callboard's `main`.

**Who notices.** A failed weekly run is a failed GitHub Actions run, which GitHub reports to the person who last changed its schedule. Two limits: GitHub stops scheduled runs in a public repository after 60 days without activity, and the run cannot see changes in the steps that need an agent. The page's date shows readers how old the check is. Callboard's docs writer would not do this job: it reacts to changes in source files that a document names, and these guides name none.

### Agents as readers

An agent gets `/guides/setup.md` and `/guides/new-workspace.md`, listed in `llms.txt`. Each opens with:

- the questions to ask the developer before running anything, and the names to replace;
- the pinned commit;
- what only the developer may do: sign in, answer Callboard's questions, approve the PR text, merge, and decide what a lead may do. The agent must stop there and ask.

The page has a line to paste into an agent: "Read https://callboard.cc/guides/setup.md and take me through it."

### Guide 1: Set up your own Callboard

Questions: Claude Code and Codex, or only one of them? File isolation (a lane) or not? Names: workspace, repository path, task group.

1. **Does it fit?** What it does, that it needs Linux, that every task uses two agent sessions, that an advisor uses more by default, and that agents run as you. A reader it does not fit stops here, before installing anything.
2. Check the tools, each with its version.
3. Install Callboard at the pinned commit.
4. Sign in to the agents, and bind them to a workspace. With one agent, also save a template in which it takes both roles.
5. Optional: turn on the lane, before any session starts.
6. Prepare a repository, and check that it can be pushed.
7. Start the watcher, add a small task and read its plan.
8. Start it, follow the review, and answer a question if one comes.
9. Read the change, approve the PR text, merge, and see the task close. Then what to do next: turn the advisor on, update Callboard, start a second workspace.

The first task runs with the advisor off, so that a newcomer pays for two sessions and not more. The step says so.

### Guide 2: Start a new workspace

Questions: the same accounts or others? A lane or not? A lead session or not? Names: both workspaces, both repositories, the lead.

1. **Is it worth it?** When another initiative in the same workspace is enough. What workspaces share and what they do not:

   | Shared by all workspaces | Separate for each workspace |
   | --- | --- |
   | The Callboard home, its one database, and the watcher | Initiatives, tasks, ideas and preferences |
   | The GitHub login that opens PRs | The advisors and their memory |
   | Your files, unless a lane is on | Agent logins, if you bind other profiles |

2. Compare your Callboard version with the guide's.
3. If the first workspace must not read the new logins, turn on its lane and restart its sessions, before you sign in.
4. Create the profiles, sign in, and bind them.
5. Turn on the new workspace's lane.
6. Add an initiative and its repositories. For public repositories, list the names to keep private.
7. Open its console, and tell the two apart by name and color.
8. Optional: start a lead session, and grant it chosen actions. What it may never do.
9. **Check that the two stay apart.**

Step 9 needs care, because two obvious checks can pass wrongly:

- `callboard lanes run` isolates the command it runs even when the workspace's lane is off. The guide has the reader confirm "lane on" first.
- A mistyped path also gives "No such file or directory". The guide has the reader list the folder from their own shell first.

Without a lane, the guide says that sessions can read each other's files, and claims nothing more.

### Two PRs

1. The shared parts (source format, page, script, policy, checks, CI job), guide 1, and the link from the home page.
2. Guide 2 and its link, as a task of its own after the first merges.

The first PR is large already, and guide 2 needs its own trials. Guide 1 comes first because guide 2 links to it.

## Trials

Each trial gives a fresh agent only the guide's address and a scratch home: its own `HOME`, Callboard home and tmux server, and scratch repositories. It has no access to this entry or to Callboard's guide. It reports each step where it stopped or guessed. Guide 1 gets one trial with two agents and one with a single agent. Guide 2 gets one with lanes and one without. One trial of each guide reads the page with scripts off.

The trials need two things from the developer:

- sign-ins to scratch Claude Code and Codex profiles, which use their plans' quota;
- one private scratch repository on GitHub, and permission for the trials to push to it and merge there.

An agent reading a page is not a person at a keyboard. Keyboard use, phone width and both themes are checked in a browser as well.

## Evidence

At callboard@7abde91, in a scratch home with no account and no agent session:

- The commands of guide 2 for binding, lane, initiative, plan, color, console, delegation and both isolation checks ran. This is what makes an automatic command check possible.
- `callboard lanes run` hid another workspace's repository with the lane on. It also hid it with the lane off, hence the order in step 9.
- One agent in both roles: `callboard template set claude-pair --author claude --reviewer claude` and the same for Codex each gave a plan that was not blocked. The default pair was blocked with "has no codex profile binding". No session was started, so that such a pair finishes a review is not yet known.
- `callboard workspace set` saved folders that do not exist, without a warning.

The prototype, in headless Chromium: choices switched by CSS; the policy blocked a `fetch` and an image from another site; a name with `;` was refused; and no page scrolled sideways at 390 px. Not tested yet: Firefox, Safari, keyboard use, and the policy on the live host.

## Outcome

Open. Waiting for the plan's review, then for the developer's four decisions.

## Appendix: Skills Invoked

- `engineering-journal`: this entry and the light index.
- `technical-prose`: word choice in this entry.
