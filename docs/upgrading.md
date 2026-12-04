# Upgrading a fork

This file is for repositories that forked `mocks` as **upstream**. A fork shares `mocks-org/mocks`'s history, so `git merge upstream/main` is a normal merge. A repository created from an old template copy has nothing to merge. See [make it your own](./fork-your-own.md#5-keep-it-updated).

## What merges cleanly

| Path                                                                                        | Owner     | What to expect                                                        |
| ------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| `src/theme/**`, `src/lib/settings/site.ts`, `src/routes/(site)/*.svx`, `content/packs.json` | your fork | expected conflicts; keep your side and carry over new upstream fields |
| the rest of `src/lib/**`, `src/routes/**`, and `scripts/**`                                 | upstream  | merges cleanly, a conflict means you edited core                      |
| `pnpm-lock.yaml`                                                                            | generated | take theirs, then `pnpm install`                                      |
| `drizzle/**`                                                                                | upstream  | append-only, upstream never edits an applied migration                |

A merge that conflicts under core `src/lib/` is a signal, not a failure. It means the fork owns a line upstream needs to change. Re-apply the local change after taking upstream's side, or open a PR so the seam can move instead.

## Theme patches

Upstream does not commit to `src/theme/**` after the first release. When a theme file genuinely must change (a new seam, a required new prop, a rename) it is published here as a patch you apply by hand. Your own styling, ordering and breakpoints are never overwritten.

Patch entries look like this:

```md
### YYYY-MM-DD -- Footer now expects `FooterLicences` (unreleased)

`FooterLicences` used to be inlined in `Footer.svelte`. Replace the inline `<small>` block with `<FooterLicences class="text-[12px]" />` and add the import.

Skip this if you already import it.
```

### 2026-11-29 -- `theme:check` measures contrast, and the accent token was too light

`pnpm theme:check` now measures the palette pairs that `src/routes/layout.css` composes against WCAG 2.2 AA, in addition to refusing accessibility semantics in `src/theme/`. It reads the values already in your `tokens.css`, so a fork that kept a passing palette needs no change.

One shipped value did not pass. `--primary-accent` was `oklch(0.5923 0.2131 33.97)`, which is **3.58:1** on `--color-surface`. It carries the authoring-tool warnings and the selected state in the question list, so it is text, and SC 1.4.3 asks for 4.5:1.

If you kept the shipped palette, change the value in `src/theme/tokens.css`:

```css
--primary-accent: oklch(0.53 0.2131 33.97);
```

That reaches 4.64:1 and improves the focus ring, which is drawn in the same colour. If you already restyled the accent, run `pnpm theme:check` and adjust until the pair passes (the failure message prints the ratio it measured).

### 2026-12-04 -- content pages can describe themselves to search engines

`ContentLayout.svelte` now forwards four optional frontmatter fields to `Seo.svelte`, and `Seo.svelte` passes them on to `#theme/Schema.svelte`:

| Frontmatter   | Reaches `Schema.svelte` as      | Use                                                                  |
| ------------- | ------------------------------- | -------------------------------------------------------------------- |
| `description` | `description`                   | Meta description. Falls back to `subtitle`, then `site.description`. |
| `schemaType`  | `schemaType`                    | `Article`, `TechArticle`, `Report`, `AboutPage`, `CollectionPage`, … |
| `date`        | `datePublished`, `dateModified` | ISO date, also the "Last updated" line.                              |
| `breadcrumbs` | `breadcrumbs`                   | `[{ name, path }]` between Home and the page.                        |

A content type also switches `og:type` to `article`, adds the `article:published_time` and `article:modified_time` meta tags, and gives the page its own node beside the `WebPage`, with `author` and `publisher` references. `ContentLayout` adds Home and the page title to the crumb list itself, so a page only lists its parents:

```yaml
---
title: How to prepare for the CPACC exam
description: A practical CPACC study plan covering the three domains.
date: 2026-12-04
schemaType: Article
breadcrumbs:
  - name: CPACC
    path: /portal/cpacc
---
```

The type unions live in `src/lib/components/seo/types.ts` (`SchemaType`, `PageSchemaType`, `ContentSchemaType`, `Breadcrumb`). Add the file when you upgrade. A fork's `Schema.svelte` can import from it or keep its own props, as long as it accepts the new ones.

### 2026-11-24 -- SEO schema seams

`Seo.svelte` now renders an optional `<Schema />` from `#theme/Schema.svelte`, and `src/routes/(site)/+layout.svelte` renders an optional `<SiteScript />` from `#theme/SiteScript.svelte`. Both files ship empty by design (upstream never edits them).

Add the two files so the imports resolve:

- `src/theme/Schema.svelte` -- receives `title`, `documentTitle`, `description`, `canonical` and `index`. Render your JSON-LD inside a `<svelte:head>` block here.
- `src/theme/SiteScript.svelte` -- rendered once for the public site, never inside an exam session. Put client-side enhancements (smooth scroll, analytics) here.

## Releases

No releases yet. The first entry appears with the first tag.
