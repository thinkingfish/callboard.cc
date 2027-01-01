---
status: shipped
opened: 2026-12-31
updated: 2027-01-01
prs: [11]
---

# Interactive setup guides

The plan below was agreed on 2026-12-31. The first guide is built; see [Implementation](#implementation) and [Trials](#trials). The second guide is a task of its own.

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

The developer agreed to all four recommendations on 2026-12-31, and allowed the trials to use the accounts they already have in place of separate sign-ins.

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

Pictures of one step of each guide, from a throwaway prototype: [guide 1](setup-guides/guide-1-step.png), [guide 1 on a phone, dark](setup-guides/guide-1-phone-dark.png), [guide 2](setup-guides/guide-2-step.png). They show the form of a step, on its own; the guide has all of its steps on one page. The guide 2 picture shows the first of its checks, with simplified path fields.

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
- check each field by its kind, and otherwise keep the example and say why, so that nothing typed there can change what a command does:
  - a **name** (workspace, task group, lead) takes lowercase letters, digits and `-`, and starts with a letter. No `~`, `/` or `.`: Callboard accepts them, but the shell turns `~/team` into a path, and the workspace is saved under that;
  - a **path** starts with `~/` and takes letters, digits and `. _ / -`. Each command gets `~/` as `"$HOME/…"`, in what is shown and in what is copied, so that it means the same inside quotes and after a flag;
- refuse the same name for the old and the new workspace;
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
- `scripts/check-guides.mjs` gets that commit and runs each guide's commands, once for each combination of choices, in a temporary home with its own tmux server. It compares each result with what the guide says the reader should see. It uses no account. It runs the commands as the page would copy them, with the example names and with a second set of names and `~/` paths. Its repositories are new ones, so a missing preparation step fails.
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

1. **Does it fit?** What it does, that it needs Linux, that the pair of agents in this guide uses two sessions (a task for one agent uses one), that an advisor uses more by default, and that agents run as you. A reader it does not fit stops here, before installing anything.
2. Check the tools, each with its version.
3. Install Callboard at the pinned commit.
4. Sign in to the agents. Run `callboard workspace list`, choose a name that is not in it, and bind the agents to that workspace. With one agent, also save a template in which it takes both roles.
5. Optional: turn on the lane, before any session starts.
6. Prepare a repository: check that it can be pushed, install the review bridge (what the two agents exchange reviews through) and check its version.
7. Start the watcher, add a small task and read its plan.
8. Start it, follow the review, and answer a question if one comes.
9. Read the change, approve the PR text, merge, and see the task close. Then what to do next: turn the advisor on, update Callboard, start a second workspace.

The first task runs with the advisor off, so that a newcomer pays for two sessions and not more. The step says so.

### Guide 2: Start a new workspace

Questions: its own logins, or the first workspace's? A lane or not? A lead session or not? Names: both workspaces, both repositories, the lead.

1. **Is it worth it?** When another initiative in the same workspace is enough. What workspaces share and what they do not:

   | Shared by all workspaces | Separate for each workspace |
   | --- | --- |
   | The Callboard home, its one database, and the watcher | Initiatives, tasks, ideas and preferences |
   | The GitHub login that opens PRs | The advisors and their memory |
   | Your files, unless a lane is on | Agent logins, if you bind other profiles |

2. Compare your Callboard version with the guide's. Then **choose a name that is not taken**: `callboard workspace list` must not show it. `callboard workspace set` with a name in use replaces that workspace's logins without asking. The guide says so beside the command, for readers whose scripts are off.
3. **With its own logins:** create the empty profile folders. With shared logins there is nothing to create.

   **If you use lanes, check the folders before you sign in:**
   - Turn on the first workspace's lane, and read all of `callboard lanes show` for it. None of its folders may contain the new repository or a new profile, or lie inside one.
   - With its own logins, confirm it: list each new profile folder from your own shell, then through the first workspace's lane, which must not find it.
   - If they overlap, choose another folder and check again.
   - Restart the first workspace's running sessions, its advisors included. They keep the access they started with.
4. With its own logins, sign in to the new profiles, and bind them. With shared logins, bind the first workspace's profiles. The guide says what follows: both workspaces read and change the logins, history and settings stored there, even with lanes on. A reader who does not want that goes back and chooses separate logins.
5. Turn on the new workspace's lane.
6. Add an initiative and its repositories. In each repository, install the review bridge and check its version. For public repositories, list the names to keep private.
7. **Check that the two stay apart**, before any agent starts.
8. Open the new workspace's console, and tell the two apart by name and color.
9. Optional: start a lead session, and grant it chosen actions. What it may never do. You start it in your own shell, so it is outside the lane and can read every file you can: step 7 says nothing about it.

Step 7 runs after the repositories are added, because each one adds folders to its workspace's lane. It checks both directions, and what the reader should see depends on their answer about logins:

| Folder, seen from the other workspace's lane | Its own logins | Shared logins |
| --- | --- | --- |
| Repository | Hidden | Hidden |
| Profile | Hidden | **Visible in both, as chosen**: `lanes show` warns that the profile is also the other workspace's |

With shared logins, the page says that the repositories are apart and the logins are not. The command check runs guide 2 for both answers, each with and without a lane. A workspace that shares one agent's login and not the other's is not a choice in the guide. Step 7 says to read the table once for each agent.

Step 7 also reads the whole of `lanes show` for both, warnings included, and repeats after a repository is added later.

Five obvious checks can pass wrongly, and the guide guards against each:

- `callboard lanes run` isolates the command it runs even when the workspace's lane is off. The reader confirms "lane on" first.
- A mistyped path also gives "No such file or directory". The reader lists the folder from their own shell first.
- A `--cwd` that exists but is outside the workspace's lane stops the check before it runs, with the same words. The reader lists the workspace's own repository in the same command, and must see its files.
- One hidden repository says nothing about the logins, or about the other direction. The reader checks each.
- No warning in `lanes show` does not mean no overlap. Callboard did not warn about a profile folder inside another workspace's repository. The reader compares the folders.

Without a lane, the guide says that sessions can read each other's files, and claims nothing more.

### Two PRs

1. The shared parts (source format, page, script, policy, checks, CI job), guide 1, and the link from the home page.
2. Guide 2 and its link, as a task of its own after the first merges.

The first PR is large already, and guide 2 needs its own trials. Guide 1 comes first because guide 2 links to it.

## Implementation

What was built for guide 1, and where it differs from the plan:

- `src/guides/setup.md` is the one source. `src/lib/guides.ts` reads it for the page and for the command check, so what a reader copies is what ran.
- `src/pages/guides/[guide].astro`, `src/styles/guide.css` and `public/guide.js` make the page. The content policy is in `src/lib/site.ts`, and `scripts/check-dist.mjs` holds its own copy.
- `scripts/check-guides.mjs` runs the commands, and `scripts/guide-run.mjs` decides which of them failed, inside a block or a pipe too. `.github/workflows/guides.yml` runs it on pull requests that touch the guides, and every Monday against Callboard's `main`.
- **The commit is pinned in the guide**, not in `site.ts`, because the reader's own commands name it. The build fails if the text and the front matter disagree.
- **A third question**, practice repository or your own. A newcomer should not need to risk a real repository.
- **Paths below the home folder only.** A path starts with `~/`; the plan also allowed `/`. One form is easier to explain and to check, and a clone elsewhere is rare for a newcomer.
- **Commands that depend on each other are one chain**, joined with `&&`. In the first version, a practice folder that already held a repository had its README overwritten, its staged work committed and the result published. Review found it by reading. `scripts/guide-traps.mjs` now sets seven such homes, and the check fails if a command goes on in them. Run on the first version's text, it reports the overwrite, work done in the wrong repository, a task added to another workspace, and a sign-in to another account.
- **Two decisions stay with the reader.** Starting a task makes Codex trust its repository without asking, so the guide asks for that decision before the start command, and tells an agent helper to stop there. Showing the change and running `callboard ack` are separate blocks, so that one copy cannot record a change as read. The command that approves a pull request holds `QNUMBER`, which Callboard refuses: question numbers are shared by all workspaces, so a copied `Q1` could have approved other work.
- **A fourth name**, for a pair made of one agent twice. Callboard shares these names between workspaces and replaces one without asking, so the reader looks first and picks their own.
- **No `npm install`.** Callboard has no dependencies at run time, so the step was not needed.
- **One new development dependency**, `yaml` 2.9.1, to read a guide's front matter in scripts. It was in the lockfile already.
- **Astro settings.** Style sheets are never written into the page and code is not colored, because the policy refuses inline styles.

## Trials

Each trial gives a fresh agent only the guide's address and a scratch home: its own `HOME`, Callboard home and tmux server, and scratch repositories. It has no access to this entry or to Callboard's guide. It reports each step where it stopped or guessed. Guide 1 gets one trial with two agents and one with a single agent. Guide 2 gets three: a lane with its own logins, a lane with shared logins, and no lane. Its home already holds a workspace with the name the reader is told they would like, to see that they notice and that its logins stay as they were. One trial of each guide reads the page with scripts off.

The trials need two things from the developer:

- sign-ins to scratch Claude Code and Codex profiles, which use their plans' quota;
- one private scratch repository on GitHub, and permission for the trials to push to it and merge there.

An agent reading a page is not a person at a keyboard. Keyboard use, phone width and both themes are checked in a browser as well.

### Results for guide 1

Each reader was a fresh agent that saw only the guide.

| | Reader 1 | Reader 2 | Reader 3 |
| --- | --- | --- | --- |
| Read | The page, scripts off | The page, scripts off | The Markdown copy |
| Setup | Both agents, own repository, no isolation | The same | Claude Code only, own repository, isolation on |
| Reached | Step 9 of 12 | **The end**: merged and closed | **The end**: merged and closed |

**Reader 1** stopped because no agent started. The sandbox was at fault: it shared the kernel's list of sockets with the machine, so Callboard saw another tmux server at its own path. The same start on a clean setup, with no tmux running and a path of its own, worked. The guide now says what to do when tmux does not answer or an agent waits.

**Reader 2** met one instruction that failed: a `/` before the search in Claude Code's settings. It guessed about an empty-clone warning, which came from the test's local copy of Callboard, and had not expected so many questions from Codex, or that approval covers later pushes. All but the clone warning led to a change.

**Reader 3** guessed that two isolation messages were harmless. It found that the guide understated what an isolated agent can do to the main sign-in folder, and did not mention the private-name check or the plan's very long lines. All led to a change. No reader has tried file isolation since review round 6 rewrote that part, nor the edits that came from reader 4.

What no reader did: make the practice repository, because the developer allowed one repository and the trials reused it. I ran those commands myself, against GitHub, to make it. **Reader 4** came after review round 6, on the rewritten steps: Codex only, no isolation, with a local folder in place of GitHub. The review converged, and the reader read the change and ran `callboard ack`. It was told to stop there, so no Codex-only task has been merged. It had waited at step 11 while the author was asking for permission, and it answered five questions that the guide did not prepare it for. The guide now lists the normal ones, and says what to do with "do not ask again". Codex ran most commands outside its sandbox here because the test sandbox allowed it none, so a reader may be asked less.

Before the trials I took two tasks from start to merge myself. One of them got stuck: Claude Code showed a suggestion in its input box, and Callboard took it for typed text, so the task could not close. The guide has the reader turn suggestions off. That, the name "Yao" in everyone's status, and an offer to delete other programs' temporary folders went to the developer's ideas.

## Evidence

At callboard@7abde91, in a scratch home with no account and no agent session:

- The commands of guide 2 for binding, lane, initiative, plan, color, console, delegation and both isolation checks ran. This is what makes an automatic command check possible.
- `callboard lanes run` hid another workspace's repository with the lane on. It also hid it with the lane off, hence the order in step 7.
- One agent in both roles: `callboard template set claude-pair --author claude --reviewer claude` and the same for Codex each gave a plan that was not blocked. The default pair was blocked with "has no codex profile binding". No session was started, so that such a pair finishes a review is not yet known.
- `callboard workspace set` saved folders that do not exist, without a warning. With a name in use, it replaced that workspace's Claude Code folder and printed the same "saved".
- `callboard workspace set ~/team` made a workspace named with the full path.
- With both workspaces bound to the same profiles and both lanes on, each lane listed the shared folder, and `lanes show` warned that it is also the other workspace's. A separate profile was hidden.
- `lanes run … -- ls <own repository> <other repository>` listed the first and not the second, from each of two workspaces.
- With a new profile folder inside the first workspace's repository, the first workspace's lane read a file in it. `callboard lanes show` warned about neither workspace's overlap, though it does warn about a profile bound to both.
- In a new repository without the review bridge, `task add` and `plan` only warned.

The prototype, in headless Chromium: choices switched by CSS; the policy blocked a `fetch` and an image from another site; a name with `;` was refused; and no page scrolled sideways at 390 px. Not tested yet: Firefox, Safari, and the policy on the live host.

The built page, in headless Chromium: no sideways scroll at 1100, 390 and 320 px; text contrast of at least 4.5:1 in both themes; every control reached with Tab, answers changed with the arrow keys, and Copy and the fixes opened with Enter; names filled in, and 11 unsafe names and paths refused; answers kept over a reload and forgotten on request; a connection, another site's image and an inline script blocked; and, with scripts off, answers still choosing the steps.

The new checks fail when they should: nine changes to the site (a script elsewhere, a second script, a weaker policy, a late policy, an inline style, a script that sends, differing name rules, a missing style rule, another commit in the front matter) and two to the guide (a wrong result, a wrong command).

## Outcome

Guide 1, with the page, script and checks that both guides share, is on the branch `setup-guides`. Its commands hold at the pinned Callboard commit and at Callboard's `main` of 2026-12-31. Two readers took it to a merged pull request, before review changed several steps; [Results for guide 1](#results-for-guide-1) says which parts no reader has tried since. Guide 2 is a task of its own. It starts from the plan above, and needs one more Markdown file, its links, and its own trials.

## Appendix: Skills Invoked

- `engineering-journal`: this entry and the light index.
- `technical-prose`: word choice in this entry.
- `receiving-code-review`: the answers to the plan's review.
