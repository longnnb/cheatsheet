# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A developer syntax/feature cheatsheet — quick lookups for types, syntax, and common code across
languages, meant to replace reaching for an AI, a book, or old notes. Astro site deployed to Cloudflare
Workers via the `@astrojs/cloudflare` adapter (static assets served from `./dist` through the `ASSETS`
binding, SSR entrypoint at `@astrojs/cloudflare/entrypoints/server`). Everything is prerendered static —
there is no SSR route.

## Commands

```
npm run dev          # astro dev — local dev server at localhost:4321
npm run build         # astro build — production build to ./dist
npm run preview       # astro build && astro preview — build then preview the built output
npm run astro ...     # run arbitrary Astro CLI commands (e.g. astro add, astro check)
npm run deploy        # astro build && wrangler deploy — build and deploy to Cloudflare
npm run cf-typegen    # wrangler types — regenerate worker-configuration.d.ts from wrangler.jsonc
```

There is no lint or test setup in this repo.

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Architecture

- `astro.config.mjs` registers the Cloudflare adapter and configures Shiki with dual light/dark themes
  (`defaultColor: false`, switched via CSS custom properties keyed on `[data-theme]`).
- `wrangler.jsonc` defines the Worker: name `cheatsheet`, assets served from `./dist` via the `ASSETS`
  binding, observability enabled. Any new Cloudflare binding (KV, D1, R2, etc.) is added here, then
  `npm run cf-typegen` regenerates `worker-configuration.d.ts` so bindings are typed in `src/env.d.ts`.
- `src/pages/` — file-based routing: `/`, `/[lang]`, `/[lang]/[topic]`, `/concept`, `/concept/[slug]`,
  and the `/search-index.json` static API route.
- `src/layouts/BaseLayout.astro` — owns the *entire* page shell: header, search dialog, theme toggle,
  copy-button and favorites bootstrapping, and the left-sidebar / main / right-TOC grid
  (`.layout-with-sidebar`, widened to 1680px max-width). The sidebar renders on every page (optional
  `currentLang`/`currentTopic` props just control highlighting/expansion); the right "On this page" TOC
  only appears when an optional `headings` prop is passed. `src/layouts/SheetLayout.astro` is a thin
  wrapper around it for cheatsheet pages — it just adds the `EntryHeading` decorator and a
  `.sheet-content` wrapper.
- Base type scale is intentionally large (`html { font-size: 18px }`, `body` at `1rem`) — most headings
  and spacing scale off that root, so bumping it is the one-line way to resize the whole site.
- `src/components/` — reusable `.astro` components, several of which are "decorator" components: they
  render nothing themselves and instead ship a `<script>` that walks the DOM to augment content the
  Markdown pipeline produced (`CopyButton`, `EntryHeading`). See Content model below for why.
- `src/components/TypeTree.astro` — recursive component (self-imports) rendering a `TypeNode` tree from
  `src/data/*-type-hierarchy.ts` as a connected CSS-only tree with interface/class badges.
- `src/data/languages.ts` — the top-level language/framework registry (slug, name, color, order).
  Adding a section means adding one entry here, not touching routing. Java and Spring Boot are
  currently populated; Spring Boot remains a peer route rather than being nested under Java.
- `src/lib/snippet.ts` — extracts the first fenced code block from a sheet entry's raw Markdown, used
  by `/concept/[slug]` to build cross-language comparison cards.
- `src/scripts/favorites.ts` — the `localStorage`-backed favorites/recently-viewed API, installed on
  `window.cheatsheetFavorites` by `FavoritesInit.astro`.
- `src/assets/` — images processed by Astro's asset pipeline (imported into components, not referenced
  by URL).
- `public/` — static files served as-is at the site root (untouched by the asset pipeline).
- `tsconfig.json` extends `astro/tsconfigs/strict` and includes `worker-configuration.d.ts` so Cloudflare
  binding types are available project-wide.

## Content model

Cheatsheets live in `src/content/sheets/<lang>/<topic>.md` (one file = one route, e.g.
`java/collections.md` → `/java/collections`). The frontmatter `entries` array is the structured,
searchable index for the page; the Markdown body below it is free-form prose with one `## Entry Name`
heading per entry — the heading text must equal the entry's `name` exactly (case-insensitive), and the
entry's `anchor` must equal the heading's generated slug. **Avoid `/`, `&`, `==`, and other punctuation
in headings/entry names** — Astro's slugger (github-slugger) handles it in ways that are easy to get
wrong (e.g. `"TreeMap / TreeSet"` does not slug to `treemap-treeset`); write `"TreeMap and TreeSet"`
instead. A build-time check in `src/pages/[lang]/[topic].astro` throws a clear error naming the file and
entry if an anchor doesn't match a real heading — trust that error over guessing the slug.

Spring Boot sheets live under `src/content/sheets/spring-boot/`. Their primary examples target the
current Spring Boot 4.1.x line on Java 21, with Spring Boot 3.5 differences in `:::version` callouts.
Maven is shown first and concise Gradle equivalents are included where build configuration matters.
The `version` callout is implemented by `src/lib/remark-callouts.ts` and styled in the global CSS.

To add an entry, tag it with a `concept:` slug (e.g. `concept: hash-map`) to make it appear on
`/concept/<slug>`, cross-referenced against the same concept in other languages — no concept content
file is required (falls back to the slug as a title), though one can be added at
`src/content/concepts/<slug>.md` for a nicer title/summary.

`order` in a sheet's frontmatter controls its position in the sidebar/TOC for that language — keep
related topics adjacent and order the whole list basic-to-advanced (e.g. under `java/`: language
basics, then the collections/generics/records type-system cluster, then error handling
(exceptions → optionals), then streams, then the practical/advanced topics, with testing last). When
adding a topic, place it by what it depends on conceptually, not alphabetically or by file creation
order.

A sheet can also declare `hierarchies: [collections, map, exceptions]` (see
`src/data/java-type-hierarchy.ts`) to render one or more type-inheritance trees via `TypeTree.astro` —
`src/pages/[lang]/[topic].astro` renders these in collapsed `<details>` blocks at the *top* of the page
(before `<Content />`), and merges their headings into the TOC. Individual tree nodes can carry an
optional `anchor` pointing at a real entry section on that same page, making that type name a clickable
jump-link; only add an `anchor` when the entry actually exists on the page it's rendered on — don't
guess/fake one.

To add a language: add an entry to `src/data/languages.ts`, then add
`src/content/sheets/<slug>/*.md` files — routing and the sidebar pick it up automatically. (Python was
removed for now — see git history under `src/content/sheets/python/` if it's ever worth reviving.)

The search index (`/search-index.json`) is generated at build time from every sheet's `entries[]` — it
is not a full-text index of the prose, by design (see the plan/history for why Pagefind was skipped).

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
