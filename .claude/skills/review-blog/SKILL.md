---
name: review-blog
description: Review the current change against this blog's own rules (CLAUDE.md) and run its full definition of done, including the checks CI does not run. Complements /code-review, which looks for logic bugs; this skill does not. Use before opening or merging a PR, or when asked to review a change to the blog.
argument-hint: '[base branch, default master]'
---

# Review a blog change

This review covers what is specific to this blog: the definition of done, posts and translations, and the rules in `CLAUDE.md`. It does **not** look for logic bugs: for that, suggest `/code-review` at the end. Read `CLAUDE.md` first if it is not already in context.

Never fix anything during the review and never commit. Report, then wait for the user.

## 1. Scope

Base branch: `$ARGUMENTS`, or `master` if empty. The change is `git diff <base>...HEAD` plus uncommitted and untracked files (`git status --short`). List the changed files and group them: posts (`data/blog/`), UI (`components/`, `pages/`, `css/`, `tailwind.config.js`), locales (`data/locales/`), config/scripts/CI, other.

If nothing changed, say so and stop.

## 2. Run the checks

Run all of them, even when one fails, and keep the output of each:

| Check        | Command                                   | Notes                                                 |
| ------------ | ----------------------------------------- | ----------------------------------------------------- |
| Lint         | `npx eslint pages components lib scripts` | Without `--fix`, like CI: report, do not change files |
| Translations | `node scripts/check-locales.mjs`          | Same keys in every `data/locales/*.json`              |
| Contrast     | `node scripts/check-contrast.mjs`         | Not in CI                                             |
| Build        | `npm run build`                           | Prerenders every page and post                        |
| E2E          | `npm run test:e2e`                        | After the build. If Chromium is missing, say so       |

The build regenerates `public/sitemap.xml` and `public/feed.xml`. They are not tracked by git, so that is expected and not a finding.

## 3. Read the diff against the rules

Read every changed file in full, not only the diff hunks. Check what applies:

### Posts (`data/blog/`)

- Front matter has `title`, `date` as `'YYYY-MM-DD'` in quotes, `tags`, `draft`, `summary`. Optional fields are only the ones listed in `CLAUDE.md`, plus `art` (`wave` is the only value `components/atoms/PostArt.js` handles).
- Multi-line YAML values indent their continuation lines.
- No inline footnotes `^[...]`; footnotes use `[^name]` and each reference has a definition.
- Every image path `/static/images/...` exists in `public/static/images/`, and every image has meaningful alt text.
- A translation `slug.<locale>.md(x)` has an English `slug.md(x)` next to it, the locale is `pt`, `es` or `it`, and `date`, `tags` and `draft` match the English file exactly. `title`, `summary` and body are actually translated.
- An English post that changed meaningfully: say whether its translations now need the same change.

### UI (`components/`, `pages/`, `css/`, `tailwind.config.js`)

- Every class that sets a color has a `dark:` variant.
- Tailwind v4 names only: flag v3 names such as `shadow-sm` (now `shadow-xs`), `rounded` (now `rounded-sm`), `outline-none` (now `outline-hidden`), `bg-opacity-*` / `text-opacity-*` (now `bg-red-500/20`), `flex-shrink-*` / `flex-grow-*`.
- Brand colors come from `primary` / `rose`, grays from `neutral`. No hard-coded hex colors in components.
- `next/link` and `next/image` are imported only inside `components/atoms`; everything else uses `@/components/atoms/Link` and `@/components/atoms/Image`.
- Imports use the aliases `@/components`, `@/data`, `@/lib`, `@/css`, not long relative paths.
- A new component sits at the lowest Atomic Design level that fits (see `ARCHITECTURE.md`): an atom does not import molecules or organisms, a molecule does not import organisms, and `core` has no UI.
- New global CSS goes only in `css/tailwind.css` or `css/prism.css`.
- New or changed colors: the pairs in `scripts/check-contrast.mjs` were updated to include them.
- Visible text comes from `data/locales/*.json` via `useTranslation`, not hard-coded English.

### Locales (`data/locales/`)

- A new key exists in all four files and is really translated in each (not English copied into `pt.json`).

### Project rules

- JavaScript only, no new `.ts` / `.tsx` files.
- No new dependency in `package.json` that a few lines of code could replace; if one was added, say whether an existing library already covers it.
- No edits by hand to generated files: `public/sitemap.xml`, `public/feed.xml`, `public/tags/**`, `.next/`.
- No secrets or tokens in code; env vars only through `.env.local`, and new ones are listed in `.env.example`.
- No architecture migration (App Router, Contentlayer, TypeScript) unless the user asked for it.
- The change has one concern. If it mixes unrelated things, suggest how to split it.
- The work is on a branch, not on `master`.
- Docs still match the code: if a change makes `CLAUDE.md`, `ARCHITECTURE.md` or `README.md` wrong, flag it.

## 4. Browser check

If any UI file or locale file changed, run `/check-ui` with the affected pages and include its table in the report. If Chrome is not available, say that item 5 of the definition of done is still open.

## 5. Report

Start with a one-line verdict: **Ready**, or **Not ready** with the number of blockers.

Then:

1. **Checks:** one line each for lint, translations, contrast, build: pass/fail, with the relevant error lines when failing.
2. **Blockers:** what breaks a rule in `CLAUDE.md`, fails a check, or would fail CI. For each: `file:line`, the rule, and the fix in one sentence.
3. **Suggestions:** things that are allowed but could be better. Keep this short.
4. **Browser:** the `/check-ui` table, or why it was skipped.
5. Close by suggesting `/code-review` for logic bugs if the change has more than content.

Mark a problem that already existed before this change as such, not as a blocker of this change.
