# callboard.cc

A static Astro site introducing [Callboard](https://github.com/thinkingfish/callboard) through a diagram of one coordinated workspace.

## Local development

Use Node **24.20.0**, pinned in `.node-version`, and **pnpm 12.3.4**, pinned in `package.json`. Astro is pinned to **7.3.1**, matching thinkingfish/MapSF.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Build and preview

A preview can run in another terminal or keep serving in the background after the prompt returns. Before starting another preview, check from the checkout root (the directory containing `package.json`). If you are in `src/`, run `cd ..` first.

```sh
pnpm exec astro preview status
```

`pnpm build` and `pnpm preview` build and serve `dist/` at the checkout root. Both fail from `src/` because pnpm finds no `package.json` there. A status check from `src/` reports `No preview server is running.` even when the root preview is serving. From the root, in any terminal, the status check finds a preview started with `pnpm preview` or `pnpm preview --background`. Previews in other checkouts and servers started with `pnpm dev` are outside the check's scope.

If a preview is running, the check reports its URL, PID, and uptime.

```text
Preview server running at <URL> (pid <PID>, uptime <seconds>s, background)
```

Open the URL after `running at` to reuse the preview. A foreground preview omits `background`. After editing the site, run `pnpm build` from the checkout root while the preview is running, then open or reload the same URL. To stop either preview, run `pnpm exec astro preview stop` from the checkout root in any terminal. Astro confirms with `Stopped preview server (pid <PID>).`

If Astro reports `No preview server is running.`, build and start a preview with the commands below. In an ordinary terminal, `pnpm preview` runs in the foreground until stopped. Use `pnpm preview --background` to get the prompt back. If a preview is already running in this checkout, `pnpm preview` reports its URL and leaves it running.

```sh
pnpm build
pnpm preview
```

The build writes `dist/` and then checks internal links, fragment targets, local assets, raw Markdown copies, the llms files, RSS, sitemap, the 404 page, and the license notices. Run the checks separately with `pnpm check:dist`.

### From a script or agent

When Astro detects an agent, it enables JSON output and starts previews in the background. Scripts can request those behaviors explicitly with `--json` for the check and `--background` for startup.

```sh
pnpm exec astro preview status --json
```

A nonzero exit means the check failed. Both running and idle results exit with status 0. Read the status text from the JSON object's `message` field. A running message starts with `Preview server running at <URL> (pid`. Read the URL between `running at ` and ` (pid`.

If `message` equals `No preview server is running.`, build the site and start the preview from the checkout root.

```sh
pnpm build && pnpm preview --background
```

A background start requires a build in `dist/`. If startup fails, `pnpm preview --background` exits with a nonzero status. Check `.astro/preview.log` in the checkout root for output from the background process. On success, it returns once the preview is serving. Run the JSON status check again to read its URL.

## Check and CI

`pnpm check` runs the full check a merge needs: `astro check` typechecks the site's `.astro` and TypeScript files, then `astro build` writes `dist/` and `scripts/check-dist.mjs` checks it. Run it from the checkout root after `pnpm install --frozen-lockfile`. `npm run check` runs the same script without pnpm; it is what `callboard check` runs.

```sh
pnpm check
```

GitHub Actions (`.github/workflows/check.yml`) runs `pnpm run check` on each pull request and each push to `main`. It uses the Node version in `.node-version` and the pnpm version in `package.json`, installs from the lockfile with `--frozen-lockfile`, and caches the pnpm store. A pull request run checks GitHub's merge of the PR into its base. Before the check, the job prints a notice naming the commits it checked (`.github/name-checked.sh`, copied from Callboard). The notice uses the same format as Callboard's own CI. A pull request run prints `head <sha> merged with base <sha>` and a push prints `commit <sha>`.

### The guides' commands

`pnpm check:guides` runs the commands of each guide in `src/guides/` as a reader would copy them, once for each combination of answers, and looks for what the guide says the reader should see. It works in temporary homes, with stand-ins for the agents and GitHub, and needs no account. Then it sets traps, listed in `scripts/guide-traps.mjs`: homes in which a command must stop and leave the reader's files alone, such as a folder that holds other work. It needs Git, tmux and bubblewrap, and gets Callboard from GitHub. To use a clone you have, add `--source <path>`.

```sh
pnpm check:guides
pnpm check:guides --callboard main
```

The first runs at the Callboard commit that each guide names. The second asks if the guides still hold for the newest Callboard. `.github/workflows/guides.yml` runs the first on each pull request that touches the guides, and the second every Monday. GitHub tells the person who last changed the schedule when a run fails, and stops the schedule after 60 days without activity in the repository.

Commands after `<!-- by hand: … -->` need a real agent or account. The check only looks them up in `callboard help`, so run them yourself when you move a guide to a newer Callboard. `pnpm test:guides` tests how the check itself finds a failed command or a missing flag. Then change `callboard` and `checked` in its front matter, and the commit in its text.

## Cloudflare

This follows MapSF's **Workers static assets** setup: `wrangler.jsonc` serves `./dist` and sets `not_found_handling: "404-page"`, so a missing route gets the generated `404.html`. No server runtime or adapter is needed.

In Cloudflare Workers & Pages, connect this repository and configure:

| Setting | Value |
| --- | --- |
| Root directory | `/` (the repository root; the dashboard may show it blank) |
| Build command | `pnpm build` |
| Deploy command | `pnpm exec wrangler deploy` |
| Non-production deploy command | `pnpm exec wrangler versions upload` |
| Production branch | `main` |
| Node version | `24.20.0` |
| Build environment variable | `PNPM_VERSION=12.3.4` |

Connecting the repository, enabling preview builds, configuring the custom domain, and deploying are developer-managed steps. The build does none of them. No account ID, zone ID, or DNS change is stored in this repository.

## Content and layout

### Add a Markdown article

The build discovers articles under `src/pages/`. The path relative to `src/pages/` sets both addresses, including any subfolders. For instance, `notes/release.md` publishes at `/notes/release/` and `/notes/release.md`. The example below uses `src/pages/guide.md` to publish `/guide/` and `/guide.md`. Choose a filename that describes your own article.

```markdown
---
layout: ../layouts/Page.astro
title: Reading guide
description: Where to find the next article on the site.
order: 2
---

# Reading guide

Use the page links in the footer to choose your next article.
```

Start the body with a `#` heading for readers. Include both a `title` and a `description` in the front matter so the article has a name and summary in the site listings.

| Field | How to use it |
| --- | --- |
| `layout` | The shared layout adds the header, footer, and Markdown link. If you see `Missing CC BY 4.0 notice`, check for a missing `layout` in the front matter. Use `layout: ../layouts/Page.astro` for `src/pages/guide.md`. The path is relative to the article, so use `../../layouts/Page.astro` from `src/pages/notes/`. |
| `title` | Supply the article name for the browser tab, footer link, and `/llms.txt`. If omitted, the build passes with an empty footer link and an `undefined` title in `/llms.txt`. |
| `description` | Supply a summary for the HTML meta description, `/llms.txt`, and any RSS entry. If omitted, the build passes with the site description in the HTML and `undefined` in `/llms.txt`. |
| `order` | Use a nonnegative integer. The footer, `/llms.txt`, and `/llms-full.txt` list lower numbers first, with ties sorted by path. The homepage sets `order: 1` in `src/markdown/index.md`. To choose a position, compare that value with the orders in any Markdown articles under `src/pages/`. Omitting `order` fails the build with `Reading order required`. |
| `feed`, `date` | To include the article in RSS, add both `feed: true` and a publication date such as `date: 2026-12-03`. If either is missing, the build skips the article when generating RSS and continues. |

Run `pnpm build`, then `pnpm preview`. Open `/guide/` at the address the preview command prints. Check that the article has the site header and footer. In the footer, follow **This page as Markdown** to `/guide.md`. The copy contains only the body, starting with `# Reading guide`. If the preview output includes `astro preview stop`, it is running in the background. When finished, run that command through pnpm as `pnpm exec astro preview stop`. For a foreground preview, press Ctrl+C.

If `pnpm build` reports `Missing CC BY 4.0 notice` followed by an HTML path, use that path to find your article. `dist/guide/index.html` comes from `src/pages/guide.md`, and `dist/notes/release/index.html` comes from `src/pages/notes/release.md`. The shared layout supplies the footer with the required license link.

If the front matter lacks `layout`, add `layout: ../layouts/Page.astro` for articles directly in `src/pages/` or `layout: ../../layouts/Page.astro` for articles in `src/pages/notes/`. Rerun `pnpm build`. On success, the last line starts with `Checked` and lists the HTML page count.

If the build reports `Could not resolve` followed by the layout path and the article's source path, correct the layout path relative to the article and rerun `pnpm build`.

If the build reports `HTML layout markup found in Markdown export`, check the body for opening `<div>`, `<section>`, `<article>`, or `<span>` tags, including inside code blocks. Outside the guides, the build also rejects script tags. It rejects broken internal links in the rendered HTML. For a link ending in a fragment such as `#reading-guide`, check that the target page has an element with that ID.

### Write a guide

A guide is one Markdown file in `src/guides/`. It publishes at `/guides/<name>/`, with the reader's choices and names filled in, and the same file without its front matter at `/guides/<name>.md`, for agents. `src/lib/guides.ts` describes the comments that mark its parts, and `src/guides/setup.md` uses all of them. Join commands that depend on each other with `&&`, so that a failure stops the rest: many readers paste a whole block. To add an answer, add its rule to `src/styles/guide.css`; the build fails without it.

In a paragraph that starts with "You should see", each piece of `code` must appear in the output of the commands above it, with `…` for anything. Put other code in another paragraph.

### How the pages fit together

- `src/pages/index.astro` imports the shared layout to render the homepage. Update its Markdown companion, `src/markdown/index.md`, by hand when the homepage text changes. Its body supplies `/index.md`, and its front matter supplies the homepage's footer entry, reading order, and RSS entry. For a Markdown article, the article itself supplies both versions.
- Shared components live in `src/components/`; styles are plain CSS in `src/styles/global.css`. System light/dark mode is supported (including in `managed-workspace.svg`), with no external fonts, trackers, or embeds. Only the guides have client-side JavaScript: `public/guide.js`, which fills in names, copies commands, and keeps the answers in the reader's browser. Each guide's content policy (`guidePolicy` in `src/lib/site.ts`) blocks connections and other sites, and `scripts/check-dist.mjs` checks the policy and the script. The guides work without it.
- `/index.md` (and `/<page>.md` for additional pages) serves clean Markdown without front matter or layout HTML. Every content page links its Markdown and declares a `text/markdown` alternate. Cloudflare response types are configured in `public/_headers`.
- `/llms.txt` lists the pages in reading order; `/llms-full.txt` opens with the license notice, then concatenates those clean Markdown exports. RSS and the sitemap are generated at build time.
- The SVG diagram is served from `public/managed-workspace.svg`; its generator and evidence record are in `illustrations/`. It describes Callboard at `7844e89`, using illustrative tasks and built-in default harness assignments.
- `drafts/first-piece/` preserves the earlier essay and its figures. These drafts are not published; the diagram-led site supersedes that version.

The error page uses the same layout but has no Markdown alternate or feed entry. The sitemap includes HTML pages only.

## License

Copyright (c) 2026 Yao Yue. The code is under the [MIT License](LICENSE-MIT); the writing and illustrations are under [Creative Commons Attribution 4.0 International](LICENSE-CC-BY-4.0) (CC BY 4.0).

- **Writing and illustrations (CC BY 4.0):** `src/markdown/`, `src/guides/`, Markdown pages under `src/pages/`, and the homepage text in `src/pages/index.astro`; everything in `drafts/` (essays, SVG figures, and their Graphviz `.dot` sources); the engineering journal in `docs/journal/`, with its pictures; `illustrations/managed-workspace.svg`; and the SVGs in `public/`, including `favicon.svg`.
- **Code (MIT):** everything else — the Astro components, layouts, and page templates and generators (`src/components/`, `src/layouts/`, `src/pages/*.astro`, `src/pages/*.ts`), `src/lib/`, `src/styles/`, `scripts/`, `illustrations/managed-workspace.py` and its `managed-workspace.checks.json`, the CI workflow and notice script in `.github/`, the configuration files (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `astro.config.mjs`, `tsconfig.json`, `wrangler.jsonc`, `.node-version`, `.gitignore`, `public/_headers`, `public/robots.txt`), and this README.

Where a file holds both, as `src/pages/index.astro` does, its prose is CC BY 4.0 and its markup and logic are MIT. The two license files are not covered by either license. Dependencies installed by pnpm keep their own licenses.

### Credit the writing and illustrations

Include the copyright notice © 2026 Yao Yue and links to the [callboard.cc homepage](https://callboard.cc) and the [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/). The **CC BY 4.0** link in the homepage footer leads to the same license page. Where reasonably practicable, also link directly to the original article or illustration. You can use its title as the link text.

If you edited the work, describe your changes. Keep any earlier edit notices. Section 3(a) of [LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0) gives the full attribution conditions.

The published diagram at <https://callboard.cc/managed-workspace.svg> has no earlier edit notices. Its title in `public/managed-workspace.svg` is “One workspace, fully coordinated by Callboard”. Adapt this example caption to your medium. Replace the crop description with a short account of your own edits, such as “Recolored the boxes and removed the solo task panel.”

> Cropped to the pair task panel from [One workspace, fully coordinated by Callboard](https://callboard.cc/managed-workspace.svg), © 2026 Yao Yue, [callboard.cc](https://callboard.cc), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
