# callboard.cc

A static Astro site introducing [Callboard](https://github.com/thinkingfish/callboard) through a diagram of one coordinated client.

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

The build writes `dist/` and then checks internal links, fragment targets, local assets, raw Markdown copies, the llms files, RSS, sitemap, and the 404 page. Run the checks separately with `pnpm check:dist`.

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

- `src/pages/index.astro` renders the diagram-led homepage, with its clean Markdown companion at `src/markdown/index.md`. Additional prose pages can be added directly under `src/pages/**/*.md`.
- Every content page uses `src/layouts/Page.astro`. Shared components live in `src/components/`; styles are plain CSS in `src/styles/global.css`. System light/dark mode is supported (including in `managed-client.svg`), with no external fonts, trackers, embeds, or client-side JavaScript.
- Front matter supplies `title`, `description`, and `order`. Set `feed: true` and a `date` to include a piece in `/feed.xml`. `order` determines footer navigation and llms reading order.
- `/index.md` (and `/<page>.md` for additional pages) serves clean Markdown without front matter or layout HTML. Every content page links its Markdown and declares a `text/markdown` alternate. Cloudflare response types are configured in `public/_headers`.
- `/llms.txt` lists the pages in reading order; `/llms-full.txt` concatenates those clean Markdown exports. RSS and the sitemap are generated at build time.
- The SVG diagram is served from `public/managed-client.svg`; its generator and evidence record are in `illustrations/`. It describes Callboard at `0bdf4ce`, using illustrative tasks and built-in default harness assignments.
- `drafts/first-piece/` preserves the earlier essay and its figures. These drafts are not published; the diagram-led site supersedes that version.

The error page uses the same layout but has no Markdown alternate or feed entry. Future Markdown pages are picked up automatically; the sitemap includes HTML pages only.
