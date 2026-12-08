# CLAUDE.md

Rules for AI agents working in this repository. Read `ARCHITECTURE.md` for how the code is organized.

## What this project is

Ana Jacobsen's personal blog. It is a fork of [tailwind-nextjs-starter-blog](https://github.com/timlrx/tailwind-nextjs-starter-blog) **v1.5.6**, upgraded in place to current libraries. It is **not** the upstream v2 structure (no App Router, no Contentlayer, no pliny). Do not copy code from upstream v2 without adapting it.

This project is independent from the `glintt` monorepo above it. The parent `CLAUDE.md` rules (yarn, `yarn commit`, 100% coverage) do **not** apply here.

## Stack

- Next.js 16 (Pages Router, Turbopack), React 19
- Tailwind CSS 4 (theme still in `tailwind.config.js`, loaded via `@config`)
- MDX via `mdx-bundler` + remark/rehype plugins
- Node.js 22 (`.nvmrc`, `engines` in `package.json`), package manager **npm** (there is a `package-lock.json`)

## Commands

| Task                          | Command                                    |
| ----------------------------- | ------------------------------------------ |
| Install                       | `npm install`                              |
| Dev server                    | `npm run dev`                              |
| Dev with live post reload     | `npm start`                                |
| Production build + sitemap    | `npm run build`                            |
| Serve production build        | `npm run serve`                            |
| Lint (auto-fix)               | `npm run lint`                             |
| Color contrast check          | `node scripts/check-contrast.mjs`          |
| End-to-end tests (Playwright) | `npm run test:e2e` (after `npm run build`) |
| New post (interactive)        | `npm run compose`                          |
| Bundle analysis               | `npm run analyze`                          |

## Skills

Project skills live in `.claude/skills/`: `/review-blog` before a PR, `/check-ui` after UI changes. Neither fixes anything. For logic bugs, use `/code-review`.

## Definition of done

A change is finished only when all of these pass:

1. `npm run lint` exits with 0 errors (warnings are allowed).
2. `npm run build` succeeds.
3. `node scripts/check-contrast.mjs` exits with 0 (every color pair meets WCAG AA).
4. `npm run test:e2e` passes (Playwright: navigation, language switch, dark mode, SEO head tags, and axe WCAG 2.2 AA checks on the main pages, at desktop and mobile width). It runs against the production build: `npm run build` first. A server already on `:3000` is reused locally.
5. If UI changed: the affected pages were opened and look right in **light and dark** mode, on desktop and mobile width. Use `/check-ui`.

There are no unit tests. The build prerenders every page and post; the E2E suite in `e2e/` checks the pages in a real browser.

`/review-blog` runs all of the above in one go.

### CI

`.github/workflows/ci.yml` runs on every pull request to `master` and on every push to `master`. It runs, in order:

1. Lint: `npx eslint pages components lib scripts e2e` (no `--fix`, so unformatted code fails)
2. Translations: `node scripts/check-locales.mjs`
3. Build: `npm run build`
4. End-to-end: `npm run test:e2e` (Chromium only; the HTML report is uploaded as an artifact when it fails)

A PR is not ready to merge until CI is green. Run these steps locally before pushing, so CI does not catch what you could have caught. The contrast check (item 3) and the visual browser check (item 5) are **not** in CI: run them yourself.

## Rules

### General

- Keep changes small and focused. One concern per commit.
- Do not add a dependency if a few lines of code solve it. Prefer the libraries already in `package.json`.
- Do not migrate architecture (App Router, Contentlayer, TypeScript, etc.) unless explicitly asked.
- Never commit secrets. Env vars go in `.env.local` (see `.env.example`).
- Do not edit generated files: `public/sitemap.xml`, `public/feed.xml`, `public/tags/**`, `.next/`.

### Code style

- JavaScript only (`.js` / `.mjs`), no TypeScript.
- Prettier: no semicolons, single quotes, 2 spaces, width 100. Let `npm run lint` format code.
- Use the path aliases: `@/components`, `@/data`, `@/lib`, `@/css`.
- Components follow Atomic Design: `components/atoms`, `molecules`, `organisms`, `templates` (page layouts), and `core` (no UI: SEO, MDX renderer, analytics). Put a new component at the lowest level that fits; see `ARCHITECTURE.md`.
- Internal links use `@/components/atoms/Link`, images use `@/components/atoms/Image`. Do not import `next/link` or `next/image` directly in pages/templates.

### Content (posts)

- Posts live in `data/blog/` as `.md` or `.mdx`. Sub-folders become nested URLs.
- Required front matter: `title`, `date` (`'YYYY-MM-DD'`), `tags`, `draft`, `summary`.
- Optional: `layout` (`PostLayout` default, or `PostSimple`), `authors`, `images`, `canonicalUrl`, `lastmod`, `pinned` (`true` keeps the post first on the home page).
- Multi-line YAML values must indent their continuation lines, or the build fails.
- Footnotes use `[^name]` syntax. Inline `^[...]` footnotes are **not** supported.
- Images go in `public/static/images/` and are referenced as `/static/images/...`.

### Styling

- Use Tailwind utility classes. Use v4 class names (`rounded-sm`, `shadow-xs`, `outline-hidden`, `bg-red-500/20`).
- Brand colors: `primary` and the `rose` palette; gray is `neutral`. Change theme colors in `tailwind.config.js`.
- Global CSS only in `css/tailwind.css` and `css/prism.css` (code highlighting).
- Every visible element needs a `dark:` variant when it sets a color.
- Contrast is checked by `scripts/check-contrast.mjs` (WCAG: 4.5:1 for text, 3:1 for focus rings). Its color pairs are hard-coded: when you add or change a text, link or background color (in `tailwind.config.js` or as utility classes), update the pairs in the script too, then run it.

### Site configuration

- Site-wide settings (title, URLs, analytics, comments): `data/siteMetadata.js`.
- Header menu: `data/headerNavLinks.js`. Projects page: `data/projectsData.js`. Author bio: `data/authors/default.md`.

### Git

- Work on a branch, never directly on `master`.
- Conventional commit messages: `feat:`, `fix:`, `chore:`, `docs:`, `style:`, `refactor:`.
- The husky pre-commit hook runs lint-staged (ESLint + Prettier). Do not bypass it with `--no-verify`.

## Translations

- Posts: add `slug.<locale>.md(x)` next to the English `slug.md(x)` (locales: `pt`, `es`, `it`). The English file is required. Do not use locale folders.
- Translate `title`, `summary` and the body; keep `date`, `tags`, `draft` and `pinned` consistent with the English file.
- Without a translation the English post is shown in that locale with a translated fallback notice (`post.fallbackNotice`).
- Translated files are never separate posts, slugs, tags or sitemap entries. RSS stays English.
- UI strings live in `data/locales/*.json`; run `node scripts/check-locales.mjs` after editing them.
