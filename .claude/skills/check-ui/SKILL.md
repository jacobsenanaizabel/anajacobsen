---
name: check-ui
description: Open the blog in Chrome (Claude in Chrome) and check the pages affected by the current change in light and dark mode, at desktop and mobile width. Use for item 4 of the definition of done in CLAUDE.md, whenever UI, styles, templates, components or locale strings changed.
argument-hint: '[paths to check, e.g. / /blog/hi-stranger /pt/about]'
---

# Check the UI in the browser

Item 4 of the definition of done: every affected page looks right in **light and dark** mode, at **desktop and mobile** width. Do it with the Claude in Chrome tools (`mcp__claude-in-chrome__*`). Read the `claude-in-chrome` skill first if it has not been loaded in this session.

## 1. Choose the pages

If paths were given (`$ARGUMENTS`), check those. Otherwise work out the pages from the change (`git diff master --name-only` plus uncommitted files):

| Changed                                                                                                          | Check                                       |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pages/<name>.js`                                                                                                | that route (`/`, `/blog`, `/about`, ...)    |
| `components/templates/PostLayout.js`, `PostSimple.js`                                                            | one post using it, e.g. `/blog/hi-stranger` |
| `components/templates/ListLayout.js`                                                                             | `/blog` and one `/tags/<tag>`               |
| `components/templates/AuthorLayout.js`                                                                           | `/about`                                    |
| `LayoutWrapper` (header), `Footer`, `MobileNav`, `ThemeSwitch`, `LanguageSwitcher`, `css/`, `tailwind.config.js` | `/`, `/blog`, one post, `/about`            |
| Other atoms/molecules/organisms                                                                                  | find where they are used with Grep          |
| `data/blog/<slug>.md(x)`                                                                                         | `/blog/<slug>`                              |
| `data/blog/<slug>.<locale>.md(x)`, `data/locales/<locale>.json`                                                  | the same page under `/<locale>/...`         |

Keep the list short: at most 5 pages unless the user asked for more. Say which pages you picked and why.

## 2. Start the dev server

Check whether something already answers on `http://localhost:3000`. If not, run `npm run dev` in the background and wait until the page loads. Stop the server at the end only if you started it.

## 3. Open the browser

1. Call `tabs_context_mcp`, then create a new tab with `tabs_create_mcp`. Never reuse the user's existing tabs.
2. Load the tools you need in one ToolSearch call: `tabs_context_mcp`, `tabs_create_mcp`, `navigate`, `computer`, `resize_window`, `javascript_tool`, `read_console_messages`, `tabs_close_mcp`.

## 4. Check each page in 4 combinations

For each page, go through: desktop light, desktop dark, mobile light, mobile dark.

- **Width:** `resize_window` to 1280×800 for desktop and 390×844 for mobile. If Chrome will not go that narrow, use the narrowest width it allows and note it in the report.
- **Theme:** the site uses `next-themes` with the `class` strategy. Set it without clicking the toggle:
  ```js
  localStorage.setItem('theme', 'dark') // or 'light'
  location.reload()
  ```
  After reloading, confirm with `document.documentElement.classList.contains('dark')`.
- **Look:** take a screenshot with `computer`. Scroll the full page and screenshot the lower parts too.
- **Console:** `read_console_messages` with `pattern: "error|warn|hydrat"`. Hydration errors and failed requests count as findings.

What to look for:

- Text that is hard to read on its background, or that keeps a light-mode color in dark mode (an element without a `dark:` variant).
- Horizontal scroll or content overflowing at mobile width; elements that overlap or are cut off.
- Broken images, unstyled content, missing fonts, layout that jumps after load.
- On mobile: the menu opens and closes, tap targets are not crammed together.
- On translated pages: untranslated strings, and the fallback notice when there is no translation.

## 5. Report

Close the tab you created. Then report in a table, one row per page:

| Page | Desktop light | Desktop dark | Mobile light | Mobile dark | Console |
| ---- | ------------- | ------------ | ------------ | ----------- | ------- |

Write `ok` or a short description of the problem in each cell. Below the table, list each problem with the likely file and class to fix. Do not fix anything unless asked, and never commit.

If the Chrome extension does not respond, or a tool fails 2–3 times, stop and tell the user what failed instead of retrying.
