# callboard.cc

A static Astro site introducing [Callboard](https://github.com/thinkingfish/callboard) through a diagram of one coordinated client.

## Local development

Use Node **24.20.0**, pinned in `.node-version`, and **pnpm 12.3.4**, pinned in `package.json`. Astro is pinned to **7.3.1**, matching thinkingfish/MapSF.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Build and preview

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

Create `src/pages/guide.md` with the following contents. The build discovers the file automatically. The `layout` field selects the shared HTML layout.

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

Use a nonnegative integer for `order`. Lower numbers come first in the footer and in `/llms.txt`. To include the article in RSS, add `feed: true` and a publication `date` to the front matter.

Run `pnpm build`, then `pnpm preview`. Open `/guide/` at the preview address and check that the article appears with the site header and footer. Follow **This page as Markdown** in the footer to `/guide.md`. It should start with `# Reading guide` and contain only the Markdown body.

- `src/pages/index.astro` selects the shared layout for the homepage. Its Markdown companion at `src/markdown/index.md` supplies the text export at `/index.md`.
- Every content page uses `src/layouts/Page.astro`. Shared components live in `src/components/`; styles are plain CSS in `src/styles/global.css`. System light/dark mode is supported (including in `managed-client.svg`), with no external fonts, trackers, embeds, or client-side JavaScript.
- `/index.md` (and `/<page>.md` for additional pages) serves clean Markdown without front matter or layout HTML. Every content page links its Markdown and declares a `text/markdown` alternate. Cloudflare response types are configured in `public/_headers`.
- `/llms.txt` lists the pages in reading order; `/llms-full.txt` concatenates those clean Markdown exports. RSS and the sitemap are generated at build time.
- The SVG diagram is served from `public/managed-client.svg`; its generator and evidence record are in `illustrations/`. It describes Callboard at `0bdf4ce`, using illustrative tasks and built-in default harness assignments.
- `drafts/first-piece/` preserves the earlier essay and its figures. These drafts are not published; the diagram-led site supersedes that version.

The error page uses the same layout but has no Markdown alternate or feed entry. The sitemap includes HTML pages only.
