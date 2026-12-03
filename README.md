# callboard.cc

A static Astro site introducing [Callboard](https://github.com/thinkingfish/callboard) through a diagram of one coordinated client.

## Local development

Use Node **24.20.0**, pinned in `.node-version`, and **pnpm 12.3.4**, pinned in `package.json`. Astro is pinned to **7.3.1**, matching thinkingfish/MapSF.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Build and preview

A background preview can keep serving after the shell prompt returns. When you return to a checkout, check from its root before starting another preview.

```sh
pnpm exec astro preview status
```

If Astro reports `Preview server running at`, open the reported URL in your browser to reuse the preview. The message includes the PID and uptime, plus `background` for a background preview. Agents may see the status text in a JSON `message` field. If Astro reports `No preview server is running.`, build and start a preview with the commands below.

```sh
pnpm build
pnpm preview
```

The build writes `dist/` and then checks internal links, fragment targets, local assets, raw Markdown copies, the llms files, RSS, sitemap, and the 404 page. Run the checks separately with `pnpm check:dist`.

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
