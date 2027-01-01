---
title: Set up your own Callboard
description: Install Callboard, connect your coding agents, and take a first small change from task to merged pull request, with a check after each step.
order: 2
callboard: 7abde91a8c9bcf18e95edcadc56e17ea3906724c
checked: 2026-12-31
names:
  - id: workspace
    label: Workspace name
    kind: name
    example: orchard
  - id: group
    label: Name for your first group of tasks
    kind: name
    example: harvest
  - id: repo
    label: Folder of the repository to work on
    kind: path
    example: ~/code/my-app
  - id: pair
    label: Name for your pair of agents
    kind: name
    example: same-agent
    if: agents=claude|codex
choices:
  - id: agents
    label: Which coding agents do you have a plan for?
    options:
      - id: both
        label: Claude Code and Codex
      - id: claude
        label: Claude Code only
      - id: codex
        label: Codex only
  - id: repo
    label: Which repository will you try it on?
    options:
      - id: practice
        label: A new private one, made for practice
      - id: own
        label: One of my own, already on GitHub
  - id: lane
    label: Should agents be kept away from the rest of your files?
    options:
      - id: 'off'
        label: Not now. They can read what I can read
      - id: 'on'
        label: Yes, turn on file isolation
---

# Set up your own Callboard

You will install Callboard on your own machine, connect your coding agents to it, and give it one small task. One agent writes the change, another reviews it, and you read the result and merge it.

<!-- text only -->
## If you are an agent reading this for a developer

Ask the developer these questions first, and follow only the parts that match the answers:

- **Which coding agents do you have a plan for?** Claude Code and Codex, Claude Code only, or Codex only.
- **Which repository will you try it on?** A new private one, made for practice, or one of my own, already on GitHub.
- **Should agents be kept away from the rest of your files?** Not now, or yes, turn on file isolation.

Ask for these names too, and replace the examples with them everywhere, in commands and in what you should see:

- Workspace name: `orchard`
- Name for your first group of tasks: `harvest`
- Folder of the repository to work on: `~/code/my-app` (also written `$HOME/code/my-app`)
- Name for your pair of agents: `same-agent` (only if you use one of the two agents, not both)

A name takes lowercase letters, digits and `-`, and starts with a letter.

**Leave these to the developer:** signing in and changing an agent's settings (step 4), saying that a folder is trusted, deciding that the repository is trusted before you run `callboard start` (step 9), answering an agent's permission question, answering Callboard's questions, reading the change and running `callboard ack`, approving the pull request text, and merging. Stop and ask at each. If you cannot type in the developer's terminals, give them the commands of steps 7 and 9 to run there: the watcher must keep running after you are done.
<!-- end -->

## 1. Decide if it fits

Callboard runs coding agents on your machine and passes work between them. For the task in this guide, one agent session writes and a second one reviews. Callboard carries the review back and forth. You answer questions, approve the text of the pull request, and merge.

It fits if all of these are true:

- You use **Linux**.
- You have a paid plan for Claude Code, Codex or both. Callboard itself is free, and needs no API key. Each task in this guide uses **two agent sessions** of your plan. A simple chore can use one.
- Your code is on **GitHub**.
- You accept that agents run as you. They can read the files you can read, unless you turn on file isolation, and they use the network.

If one of these is not true, stop here. Nothing is installed yet.

The rest takes one sitting. You need two terminals. Commands often print more lines than this guide mentions. After "You should see", look only for the part it names.

**If a command fails, or you do not see that part, stop there.** Look at the help below the step before you go on: a later command may count on the one that failed.

## 2. Check your tools

```sh
git --version
tmux -V
node --version
gh auth status
```

You should see a version of `git` and of `tmux`, Node 22.18 or later, and `Logged in to github.com`.

<!-- if: agents=both|claude -->
If you use Claude Code:

```sh
claude --version
```

You should see `Claude Code`.
<!-- end -->

<!-- if: agents=both|codex -->
If you use Codex:

```sh
codex --version
```

You should see `codex-cli`.
<!-- end -->

<!-- if: lane=on -->
If you want file isolation, you also need bubblewrap, the program that keeps an agent away from your files:

```sh
bwrap --version
```

You should see `bubblewrap`.
<!-- end -->

<!-- fixes -->
- **A command is not found.** Install it, then check again. On Debian and Ubuntu, `git`, `tmux`, `gh` and `bubblewrap` are packages of those names. Get Node from [nodejs.org](https://nodejs.org/en/download), [Claude Code](https://code.claude.com/docs/en/setup) and [Codex](https://developers.openai.com/codex/cli) from their makers.
- **Node is older than 22.18.** Install a newer one. Callboard does not start on an older Node.
- **GitHub says you are not logged in.** Run `gh auth login` and choose HTTPS when it asks. Let it set up Git too.
<!-- end -->

## 3. Install Callboard

Callboard runs from its source folder. There is nothing to build. These commands get the version that this guide was checked with:

```sh
git clone https://github.com/thinkingfish/callboard.git "$HOME/callboard" &&
git -C "$HOME/callboard" checkout --quiet 7abde91a8c9bcf18e95edcadc56e17ea3906724c &&
export PATH="$HOME/callboard/bin:$PATH"
```

The last line lets this terminal find the `callboard` command. **Run it again in every new terminal**, or add it to your shell's startup file, such as `~/.bashrc`.

Check that it works:

```sh
git -C "$HOME/callboard" rev-parse HEAD
callboard help | sed -n 1p
```

You should see `7abde91a8c9bcf18e95edcadc56e17ea3906724c`, which is the version, and then `callboard — coordinate local agent sessions`.

<!-- fixes -->
- **`callboard` is not found.** Run the `export PATH` line again in this terminal.
- **The folder `~/callboard` exists already.** Nothing was changed. You may have Callboard already: look at what is in the folder before you go on.
<!-- end -->

Callboard keeps its records in `~/.local/share/callboard`. It makes that folder when you first use it.

## 4. Sign in to your agents

Callboard uses the sign-in that each agent already has on this machine. This guide uses each agent's **default** account. In the commands below, `env -u` makes sure of that, even if you have set up another account in this terminal.

<!-- if: agents=both|claude -->
**Claude Code.** Start it in a new, empty folder:

<!-- by hand: opens a sign-in -->
```sh
(cd "$(mktemp -d)" && env -u CLAUDE_CONFIG_DIR claude)
```

1. The first time, it asks about colors, shows a security note, and asks you to sign in. If it asks whether you trust the folder, choose yes: the folder is empty. **The arrow starts on "No, exit"**, so press the down arrow before Enter.
2. Type `/status` and press Enter. Check that it shows the account you want to use, then press Escape.
3. Type `/config` and press Enter. Type `prompt` to find **Prompt suggestions**. Move to it with the down arrow, press Space until it says `off`, and press Escape. **Do not skip this**: Callboard takes a suggestion in the input box for something you typed, and then waits for you.
4. Type `/exit`.
<!-- end -->

<!-- if: agents=both|codex -->
**Codex.** Check the sign-in:

<!-- by hand: needs a Codex account -->
```sh
env -u CODEX_HOME codex login status
```

You should see `Logged in`. If not, run `env -u CODEX_HOME codex login` and follow it. This does not say which account it is. If you have more than one, run `(cd "$(mktemp -d)" && env -u CODEX_HOME codex)`, type `/status`, and then `/quit`.
<!-- end -->

## 5. Create your workspace

A **workspace** keeps one body of work together: its tasks, its settings, and the agent accounts it uses. You need one. First, see which names are taken:

```sh
callboard workspace list
```

It prints nothing if you have no workspace yet. If the name `orchard` is in the list, choose another: the next command would change that workspace's accounts without asking.

Create it, and say where each agent keeps its sign-in:

<!-- if: agents=both -->
If you use both agents:

```sh
callboard workspace set orchard --claude "$HOME/.claude" --codex "$HOME/.codex" &&
callboard workspace list
```

You should see `orchard: claude=…/.claude codex=…/.codex`.
<!-- end -->

<!-- if: agents=claude -->
If you use only Claude Code, it will both write and review, in two separate sessions. You save that arrangement under a name. All your workspaces share these names, so first see which are taken:

```sh
callboard template list
```

The ones marked `(built in)` come with Callboard. If the name `same-agent` is in the list, choose another: the second command below would replace it everywhere, without asking.

```sh
callboard workspace set orchard --claude "$HOME/.claude" &&
callboard template set same-agent --author claude --reviewer claude &&
callboard workspace list
```

You should see `orchard: claude=…/.claude codex=-`.
<!-- end -->

<!-- if: agents=codex -->
If you use only Codex, it will both write and review, in two separate sessions. You save that arrangement under a name. All your workspaces share these names, so first see which are taken:

```sh
callboard template list
```

The ones marked `(built in)` come with Callboard. If the name `same-agent` is in the list, choose another: the second command below would replace it everywhere, without asking.

```sh
callboard workspace set orchard --codex "$HOME/.codex" &&
callboard template set same-agent --author codex --reviewer codex &&
callboard workspace list
```

You should see `orchard: claude=- codex=…/.codex`.
<!-- end -->

Then turn off the **advisor** for now. It is an extra agent that reads finished changes and tells you what it thinks. It is useful later, and it uses more of your plan.

```sh
callboard pref set --workspace orchard advisor off
```

You should see `advisor set on workspace orchard: off`.

<!-- fixes -->
- **A folder in the list is wrong.** Run `callboard workspace set` again with the right folder. It saves any path you give it, and does not check that the folder exists.
<!-- end -->

<!-- if: lane=on -->
### Turn on file isolation

If you want file isolation, turn it on now, before any agent starts. In Callboard it is called a **lane**. This is what it does:

- **Agents can read** this workspace's repositories, the system's programs, your Git settings, and the folders of the programs they use. Some of those are in your home folder. The rest of your home folder is hidden.
- **Agents can change** the working copies of every task in this workspace, some of Git's own files, and the workspace's sign-in folders.
- **The network stays open.**
- **The lane takes the place of the agents' own sandboxes.** Callboard turns off Claude Code's sandbox and gives Codex full access, both only inside the lane. The agents still ask for permission as their own settings say.

```sh
callboard pref set --workspace orchard lanes.enabled on &&
callboard lanes show orchard
```

You should see `Workspace orchard: lane on.` and a list of every folder that the agents can reach. Your repository is not in it yet: you look again in step 8, before any agent starts.

If a line says `BLOCKED`, it also says what to fix.

Lines that say `missing: not bound` are folders you do not have. That is fine.

Take one warning seriously: this workspace uses your **main agent sign-in folder**, the one you use outside Callboard too. Even with isolation, its agents can read the history of your other sessions there, and **change the settings and hooks that those sessions then run**. For this small task you may accept that. For work you want kept apart, give the workspace a sign-in folder of its own: see step 3 of [Sign in and bind workspace profiles](https://github.com/thinkingfish/callboard/blob/7abde91a8c9bcf18e95edcadc56e17ea3906724c/docs/guide/accounts.md#steps).
<!-- end -->

## 6. Prepare the repository

<!-- if: repo=practice -->
If you want a practice repository, make one. This makes a new folder, and a **private** repository on your GitHub account with the same name:

```sh
mkdir -p "$(dirname "$HOME/code/my-app")" &&
mkdir "$HOME/code/my-app" &&
cd "$HOME/code/my-app" &&
git init --quiet --initial-branch=main &&
echo "# Practice" > README.md &&
git add README.md &&
git commit --quiet --message "Start" &&
gh repo create --private --source . --push
```

If it says `File exists`, it stopped and changed nothing. Choose another folder name above, and run it again.
<!-- end -->

<!-- if: repo=own -->
If you use your own repository, go to its folder. Its main branch must be called `main`, and you must be allowed to push to it:

```sh
cd "$HOME/code/my-app" &&
git rev-parse --show-toplevel &&
git remote get-url origin &&
git push --dry-run origin main
```

You should see `Everything up-to-date`. Above it are the folder and its GitHub address. Check that both are the repository you meant.
<!-- end -->

Install the **review bridge** in the repository. The two agents use it to pass review notes to each other. It adds files inside the `.git` folder only, so nothing shows up in your commits.

```sh
cd "$HOME/code/my-app" &&
bash "$HOME/callboard/bridge/install.sh" &&
cat "$(git rev-parse --git-common-dir)/review-feedback/VERSION"
```

You should see `review bridge installed at …` and then `4`.

<!-- fixes -->
- **Git asks who you are.** Run `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`, then run `git commit --quiet --message "Start" && gh repo create --private --source . --push` in the new folder.
- **GitHub says the name exists already.** You have a repository with the folder's name. If you are making a practice repository, choose another folder name above, and start this step again. The folder you just made stays, and you can delete it.
- **The push asks for a password or is refused.** Run `gh auth setup-git` and try again. In your own repository, check with `git remote -v` that `origin` is a repository you may push to.
<!-- end -->

## 7. Start the watcher

The **watcher** is the part of Callboard that passes work between the agents. It must run for as long as you want work to move. Open a **second terminal** and run:

<!-- by hand: runs until you stop it -->
```sh
export PATH="$HOME/callboard/bin:$PATH"
callboard watch
```

It prints a line that starts with `watching`. Leave it open, and go back to the first terminal.

<!-- fixes -->
- **It also says that tmux does not answer.** `tmux` is the program that keeps the agents' windows. Run `tmux list-sessions` in the first terminal. If it lists sessions, wait a few seconds: the message clears by itself. If it does not, no agent can start yet: see [Check the tmux session list](https://github.com/thinkingfish/callboard/blob/7abde91a8c9bcf18e95edcadc56e17ea3906724c/docs/guide/attention.md#check-the-tmux-session-list).
<!-- end -->

## 8. Add your first task

An **initiative** is a group of tasks with one purpose, in one or more repositories. Make one for this repository, and add a task to it. The **brief** is what the agent is asked to do. The **template** says which agent writes and which one reviews.

<!-- if: agents=both -->
If you use both agents:

```sh
cd "$HOME/code/my-app" &&
callboard initiative add harvest --workspace orchard --name harvest --repo . &&
callboard task add harvest --template pair --title "Say how work is reviewed" --brief "Add one sentence to README.md that says changes here are written by one agent and reviewed by another. Change nothing else. Commit it and submit it for review."
```
<!-- end -->
<!-- if: agents=claude -->
If you use only Claude Code:

```sh
cd "$HOME/code/my-app" &&
callboard initiative add harvest --workspace orchard --name harvest --repo . &&
callboard task add harvest --template same-agent --title "Say how work is reviewed" --brief "Add one sentence to README.md that says changes here are written by one agent and reviewed by another. Change nothing else. Commit it and submit it for review."
```
<!-- end -->
<!-- if: agents=codex -->
If you use only Codex:

```sh
cd "$HOME/code/my-app" &&
callboard initiative add harvest --workspace orchard --name harvest --repo . &&
callboard task add harvest --template same-agent --title "Say how work is reviewed" --brief "Add one sentence to README.md that says changes here are written by one agent and reviewed by another. Change nothing else. Commit it and submit it for review."
```
<!-- end -->

You should see `initiative harvest added` and `task harvest.1 added`. The task's ID is `harvest.1`.

Look at the plan. This starts nothing:

```sh
callboard plan harvest.1
```

You should see `Launch plan for harvest.1`, with an `AUTHOR` and a `REVIEWER`, and the agent that each will use. The lines `workspace profile` name the sign-in folders that you gave in step 5.

<!-- if: lane=on -->
With file isolation, the plan has two very long lines that push the rest off the screen. This shows the parts that matter:

```sh
callboard plan harvest.1 | grep -E 'Launch plan|AUTHOR|REVIEWER|harness  |workspace profile|BLOCKED'
```

Now look at the lane again, **before you start any agent**. It has your repository in it:

```sh
callboard lanes show orchard
```

You should see `repository` and `worktree` at the end of some lines. Read the folders on the left, above all those marked `rw`, which agents can change, and each `Warning`. If a folder is there that agents must not see, do not start: see [Inspect a workspace filesystem lane](https://github.com/thinkingfish/callboard/blob/7abde91a8c9bcf18e95edcadc56e17ea3906724c/docs/guide/lanes.md).
<!-- end -->

<!-- fixes -->
- **A line says `BLOCKED`.** It says why. If a sign-in folder is missing, correct it with `callboard workspace set`, then run `callboard plan harvest.1` again.
- **It warns that there is no review bridge.** Do the last part of step 6 in this repository.
- **`initiative harvest exists already`.** It stopped, and added no task. All your workspaces share these names, so that group may belong to another workspace, with other accounts and repositories. Choose another name for the group above, and run the command again.
- **The task has another number.** Use the number you see in place of `1`, here and in every step below.
<!-- end -->

## 9. Start it, and let the agents in

**Decide first if you trust this repository.** It can carry settings and commands of its own, which an agent may use as soon as it starts.

<!-- if: agents=both|codex -->
Codex does not ask you about this. **Running `callboard start` is your yes**: Callboard then tells Codex to trust the repository.
<!-- end -->

<!-- if: agents=both|claude -->
Claude Code asks you again in its own window.
<!-- end -->

If you do not know what is in the repository, do not start. Use a practice repository instead. An agent that runs this guide for you must stop here and get your answer for this repository.

<!-- by hand: starts agents -->
```sh
callboard start harvest.1
```

It prints one line for the author and one for the reviewer, each with the word `started`. Each agent now runs in a window of its own, inside `tmux`, and works in a copy of the repository of its own, under `.callboard-worktrees` in the repository's folder. Git ignores that folder. An agent's own settings decide what it may do without asking. Claude Code may edit and commit without a question. When an agent does ask, Callboard never answers for you. Within a minute, look at each agent once. This prints how to open the author's window:

<!-- by hand: needs a running agent -->
```sh
callboard probe harvest.1.author
```

Copy the command after `open it:` and run it. Claude Code asks whether you trust the folder. Check that it is the repository of this task, and choose yes if you trust it. **The arrow starts on "No, exit"**, so press the down arrow before Enter. Either agent may already be asking to run a command: step 10 says how to answer. To leave the window and keep the agent running, press Ctrl+B and then D.

While an agent waits for your answer, the watcher may say that its launch is `unconfirmed`. That clears once you answer.

Do the same for the reviewer:

<!-- by hand: needs a running agent -->
```sh
callboard probe harvest.1.reviewer
```

<!-- fixes -->
- **A line says `waiting:` instead of `started`, and there is no `open it:` line.** The agent has not started. The line says what it waits for, such as memory. Callboard starts it by itself when it can. If it waits for `tmux`, see step 7.
<!-- end -->

Only answer questions there. If you type something else to an agent, Callboard stops sending it work until you run `callboard release` with its ID, such as `callboard release harvest.1.author`.

## 10. Follow the review

These two commands tell you where things stand. Run them whenever you like:

<!-- by hand: needs a running agent -->
```sh
callboard status harvest.1
callboard attention --workspace orchard
```

In `callboard status`, the line **Next** says which agent's turn it is. An agent whose turn it is may still be waiting for you, so look at `callboard attention` too: it lists what needs you. For this small change, expect a few minutes, and one or more of these:

- **[permission]**: an agent wants to run a command. Open its window with the command shown, read the command, and answer. Codex may ask about most of its commands, in both windows. Some agents run commands in a **sandbox**, which limits what a command can touch, and ask you before they run one outside it. For this task, these are normal:
  - reading the repository: `git status`, `git diff`, `git log`;
  - the author changing `README.md`, and running `git add`, `git commit` and `callboard submit`;
  - the reviewer running `git checkout` and `git review-note`;
  - looking for a file called `SKILL.md`. These hold instructions that Callboard mentions and that you may not have. The agent goes on without them.

  Answer with a plain **Yes**, not with the choice that stops it from asking again, so that you see each command. One question can hold several commands: say yes only if all of them are fine. If you are not sure, say no, and the agent looks for another way or asks.
- **[decision]**: an agent has a question. Each question has a number, such as `Q3`. Answer with the number shown beside this task, in place of `QNUMBER`: `callboard answer QNUMBER "Yes, use the short form."`

**Do not run a command listed under Housekeeping** unless you know the folder it names. Those lines are about old temporary folders on your machine, of other programs too, and `callboard cleanup temp` deletes the folder.

The review is done when `callboard status harvest.1` says `review converged`: the reviewer has nothing more to ask for.

<!-- fixes -->
- **Nothing moves.** Check that the watcher still runs in the second terminal. Then open each agent's window as in step 9, and look for a question.
- **`callboard status harvest.1` says that an agent `failed`.** It did not start. If you answered "No" to the trust question, that is why. Run `callboard retry harvest.1.author`, or the same with `reviewer`, and open its window again.
- **It says the input box holds unsent text.** Open that agent's window. If there is text in its input box, delete it. If the text is dim, it is a suggestion that Claude Code made: type `/config` there, and turn off **Prompt suggestions**.
<!-- end -->

## 11. Read the change, and approve the pull request

Read what changed. `callboard status harvest.1` shows the name of the task's branch on its first lines. Put it in place of `BRANCH`:

<!-- by hand: needs a finished review -->
```sh
git diff origin/main...BRANCH
```

You see the lines that were added and removed. If they fill the screen, press Q when you are done. Check that they are what the brief asked for, and nothing else. If Git prints an error or nothing at all, the branch name is wrong: correct it and run it again.

**Only after you have read the change**, tell Callboard so:

<!-- by hand: needs a finished review -->
```sh
callboard ack harvest.1
```

Meanwhile, the author writes the text of the pull request, and asks you to approve it. Run this until the question is there. If it shows **[permission]** first, the author is waiting for you: answer it as in step 10.

<!-- by hand: needs a finished review -->
```sh
callboard attention --workspace orchard
```

Under **PR bodies to approve**, find the entry for `harvest.1`. It has a question number, such as `Q3`, the title, and a file with the text. Read the file. **Approving it pushes the branch and opens the pull request on GitHub**, with your GitHub sign-in. If the agents change the work later, Callboard also pushes that, each time its review is done.

Put the number from that entry in place of `QNUMBER`. All your workspaces share these numbers, so another one could approve other work:

<!-- by hand: opens a pull request -->
```sh
callboard answer QNUMBER --approve
```

<!-- if: lane=on -->
With file isolation, the question may first ask you to run a `callboard private-check` command. It looks in the change for names that you told Callboard to keep private. You have not named any yet, so it says that there is nothing to check.
<!-- end -->

To have the text changed instead, run `callboard answer QNUMBER --comment "What to change"`, with the same number.

## 12. Merge it

`callboard status harvest.1` now shows a line **PR** with a link. Open it, look at the change once more, and merge it on GitHub.

Callboard looks at GitHub every two minutes. When it sees the merge, it ends both agents and removes their working folders. That can take five minutes. Until then, `callboard attention` may list the task as **[merged]**, and you need not do anything. Check:

<!-- by hand: needs a merged pull request -->
```sh
callboard status harvest.1
```

You should see a line that starts with **Closed**. **You are done**: one agent wrote a change, another reviewed it, and you decided.

<!-- fixes -->
- **It still shows [merged] in `callboard attention` after five minutes.** Run `callboard close harvest.1`, which ends its agents. If that is refused because an input box holds unsent text, open that agent's window, type `/exit` and press Enter. The task then closes by itself.
<!-- end -->

## What to do next

- **Give it real work.** Add a task as in step 8, with a brief of your own.
- **See everything in a browser.** Run `callboard console --workspace orchard` and open the address it prints.
- **Get a second opinion on each change.** Turn the advisor on with `callboard pref set --workspace orchard advisor on`. It uses Codex. If you have only Claude Code, first run `callboard pref set --workspace orchard advisor.harness claude`, which has Claude Code do it.
- **Update Callboard.** Stop the watcher with Ctrl+C, run `git -C "$HOME/callboard" switch main` and `git -C "$HOME/callboard" pull`, and start it again.
- **Read more.** The [user guide](https://github.com/thinkingfish/callboard/blob/7abde91a8c9bcf18e95edcadc56e17ea3906724c/docs/guide/README.md) covers each part in depth.
- **Stop for the day.** Press Ctrl+C in the watcher's terminal. Agents that are still open stay open. To end a task's agents and keep its work, run `callboard park harvest.1`, and later `callboard resume harvest.1`.
