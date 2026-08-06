# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository overview

This repo currently contains a single deliverable: `lisa-law-mock.html`, a self-contained static HTML mockup for **LISA (Legal Information Service Assistant)** — a marketing/product landing page for an AI-powered legal information assistant (not a law firm, not legal advice). There is no build system, package manager config, test suite, or server-side code — it's a static, dependency-free prototype meant to be opened directly in a browser.

## Working with this file

- There are no install/build/lint/test commands — there is no `package.json`, bundler, or test framework in this repo. Verify changes by opening `lisa-law-mock.html` directly in a browser (or serving it with any static file server, e.g. `python3 -m http.server`).
- Everything lives in one file: CSS is in the `<style>` block in `<head>`, markup is in `<body>`, and behavior is in the `<script>` block at the end of `<body>`. Keep new work self-contained in this same file unless the user asks you to split it up — don't introduce a build pipeline or external dependencies without asking, since the point of this artifact is to remain a single portable HTML file.
- The page uses no frameworks and no external requests (no CDN scripts/fonts/analytics) — it degrades gracefully and loads instantly. Preserve that property when adding features.

## Architecture within the single file

- **Theming via CSS custom properties**: all brand colors (`--brand-blue`, `--brand-orange`, `--ink`, etc.) are defined once in `:root` and referenced throughout. Change the palette there rather than hardcoding colors inline.
- **i18n pattern**: translatable strings are marked with `data-i18n="key"` attributes on elements. The `setLang(lang)` function in the script block looks up each key in an inline `dict` object (`en/es`) and swaps `innerHTML` on all `[data-i18n]` elements, plus toggles `aria-pressed` on the `EN`/`ES` buttons and sets `document.documentElement.lang`. When adding new user-facing copy, add a `data-i18n` key and matching entries in **both** the `en` and `es` dictionaries — English strings hardcoded directly in markup will not be translated when the user switches to Spanish.
- **Mock interactivity, no backend**: this is a prototype, so all "actions" are simulated:
  - The chat entry points (`#start-chat`, `#sticky-chat`) open a native `<dialog id="chat-modal">` via `showModal()`/`close()` — no real chat is wired up.
  - The intake form (`#intake`) has its submit handler call `preventDefault()` and show an `alert(...)` placeholder instead of posting anywhere real.
  - Click tracking is a `console.log('event', id, {ts: Date.now()})` stub over a fixed list of element IDs — not a real analytics integration.
  - `tel:` links are static placeholder numbers (`+18000000000`).
  - When implementing "real" functionality (actual chat, real form submission, real analytics), replace these stubs but keep the same element IDs/hooks unless there's a reason to rename them, since they're the seams the mock already exposes.
- **Compliance copy is load-bearing content, not filler**: phrases like "Not a law firm. Not legal advice." appear in the meta description, hero, disclaimer text, and the Trust & Compliance section. Treat these as intentional legal/compliance language — don't remove, reword, or soften them without the user explicitly asking, since they exist to manage regulatory/UPL (unauthorized practice of law) risk for a legal-adjacent product.
- **Responsive layout**: grid layouts (`.quick`, `.grid.cols-2/3/6`) collapse to single/double columns on narrow viewports and expand at documented breakpoints (`720px`, `880px`, `980px`) via `@media (min-width: ...)` rules colocated with each grid class. Follow this same colocated-breakpoint pattern for new grids rather than introducing a separate media-query section.
