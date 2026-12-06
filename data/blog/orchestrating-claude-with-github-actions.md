---
title: 'Orchestrating Claude Code with GitHub Actions: how this blog was rebuilt in 3 days'
date: '2026-12-06'
tags: ['ai-agents', 'github-actions', 'claude-code', 'orchestration']
draft: false
images: ['/static/images/orchestrating-claude-with-github-actions.webp']
summary: 'I grab a coffee, review an idea, write about it, add a label, and Claude takes that idea out of the oven. I have a flow to make sure what comes out of the oven is good, but the merge is still mine.'
---

![Magazine clipping with a quote by author Joanna Maciejewska: "I want AI to do my laundry and dishes so that I can do art and writing, not for AI to do my art and writing so that I can do my laundry and dishes."](/static/images/orchestrating-claude-with-github-actions.webp)

_Joanna Maciejewska nailed it. That is the deal I want with my agents._

Hi stranger, again.

In the [last post](/blog/hi-stranger) I promised to tell you how this blog was rebuilt. The magic behind getting it done in 3 days came from something I was studying: agent orchestration.

The more I talk to people, the more it looks like everyone uses AI differently. I use [herdr](https://herdr.dev/) to manage several agents and not lose track of where I was, because if there is one thing that bothers me, it's closing my laptop and watching all my context go away. Mine and the agent's.

Even so, working with worktrees and several agents at the same time was leaving me mentally exhausted. There were terminals everywhere, and I no longer knew which agent was doing what. So I started reading about orchestration.

In a [Syntax](https://open.spotify.com/show/4kYCRYJ3yK5DQbP5tbfZby) episode on the subject, I thought: "Shangri-La, this is it". They talked about orchestrating agents through GitHub, and I thought: "ok, but I still want to review what gets done. And my tokens are not infinite either."

## The setup

I open an issue with what I want, like ordering takeout, and add the `claude` label. The label triggers a GitHub Action, which creates a branch, calls Claude Code and hands it the issue. Claude works, runs lint and build, and commits. Then the Action itself pushes the branch and opens the PR.

```
issue + "claude" label
  → Action creates the branch and calls Claude (commits only)
  → Action pushes, opens the PR, comments on the issue
  → CI: lint, translations, build          free, every PR
  → /review-blog                           paid, only when I ask
  → /check-ui                              on my machine, real browser
  → I merge
```

The rule behind all of it: **anything deterministic goes to CI, which is free. Anything that needs judgement goes to an agent, which is paid and only runs when I ask.**

The trigger is a single condition:

```yaml:.github/workflows/claude-issue-resolver.yml
on:
  issues:
    types: [labeled]

jobs:
  solve-issue:
    if: github.event.label.name == 'claude'
```

The label is my gate: nothing runs until I decide an issue is ready for an agent. It is also a security gate. The issue body goes straight into the prompt, so anyone who could write an issue could try to give Claude instructions (prompt injection). On GitHub only people with triage access can add labels, so only I decide what becomes a prompt. It's like the wristband at a party: no wristband, no entry. And since I still review everything, the merge is still mine.

That's how, for example, the blog's accessibility, the interface in four languages and the translated posts came out. Each one was an issue, which became a PR, which I reviewed.

## What went wrong

### The infinite tokens

I didn't pick a model at first, and my tokens went down the drain. The counter spun like a taxi meter in a traffic jam. Now the model is a repository variable, so I can change it without touching the workflow:

```yaml
CLAUDE_MODEL: ${{ vars.CLAUDE_MODEL || 'sonnet' }}
CLAUDE_MAX_TURNS: ${{ vars.CLAUDE_MAX_TURNS || '100' }}
```

The file defaults to Sonnet, but in my repo the variable is set to Haiku, which solves what I need here quickly and well. And it never asks for a raise.

### The agent that made the PR disappear

At first Claude pushed and opened the PR itself. When something failed, it finished all happy, like "mission accomplished!", and the PR simply didn't exist. Nobody told me anything, I couldn't see anything, I was lost.

I took that away from it, and not by asking nicely. Claude Code only gets the tools I list:

```bash
claude -p "..." \
  --allowedTools "Edit,Write,Read,Glob,Grep,Bash(git add:*),Bash(git commit:*),Bash(git status:*),Bash(git diff:*),Bash(git log:*),Bash(npm:*),Bash(npx:*)" \
  --disallowedTools "Task,Agent,WebFetch,WebSearch"
```

It can commit, but `git push` is simply not on the list. It can't create subagents either (`Task`, `Agent`), because one agent is expensive enough, imagine it hiring interns. And no web access: it doesn't need it, and that's one less door for injected instructions.

Pushing and opening the PR moved to a separate step of the Action, which now complains loudly: if the PR doesn't open, the error shows up in a comment on the issue, and if Claude finishes without a single commit, the issue says so too. No more silent disappearing acts.

### The work lost at the turn limit

I had set a limit of 35 turns. On bigger issues the agent hit the limit before finishing, and all the work that hadn't become a commit was gone. Remember when Word closed before you saved? Same thing, but paid. I changed three things:

1. The prompt tells it to commit as soon as each part of the issue works, because turns are limited and only committed work is kept.
2. The push step runs even when Claude fails (`if: !cancelled()`). If it stopped halfway, the Action opens a **draft** PR with what was committed, with a warning saying it is unfinished, and comments on the issue.
3. The default limit went up to 100, and it is a repository variable too.

Great! Everything running, beautiful!

But wait, wait, wait. How do I make sure everything is fine?

## Enter the babysitters

There are three of them, from cheapest to most expensive.

### Babysitter zero: CI, the one that works for free

Every PR to `master` runs [`ci.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/ci.yml): lint (without `--fix`, so unformatted code fails), a check that the four translation files have the same keys, and the build, which prerenders every page and post. No tokens, no opinions. The dream babysitter. A PR is not ready while CI is red.

### /review-blog: the one I pay per PR

It reviews the PR against the blog's own rules. It runs the same checks as CI plus the color contrast check (which CI doesn't run). Then it reads every changed file in full and checks things that only matter here: every color has a dark mode version, Tailwind class names are v4, visible text comes from the translation files instead of being hard-coded in English, images have alt text, and a translated post has the same date and tags as the original. At the end it gives a verdict: ready or not ready, with a list of what needs to change and where.

It doesn't fix anything. It only points. Like that aunt at Sunday lunch.

One of the coolest ideas I keep reading about is leaving an agent running in a loop, reviewing and fixing until it's right. But, again, my tokens are not infinite. :(

So I pay my babysitter per PR. When I want a review, I comment `/review-blog` on the PR:

```yaml:.github/workflows/claude-review-comment.yml
if: >
  github.event.issue.pull_request &&
  startsWith(github.event.comment.body, '/review-blog') &&
  github.event.comment.author_association == 'OWNER'
```

The Action reacts with 👀, runs the skill and posts the report as a comment. It only works if the comment is mine, so no stranger (no offense, stranger) can spend my tokens. And "it doesn't touch the code" is enforced, not requested: the job's GitHub token only has `contents: read`, so nothing it does reaches the repository. And Claude runs without `Edit` and `Write`.

There is one catch I only noticed later: the review checks out the PR's code and runs `npm ci` and the build with my API key in the environment. On a PR from a fork, a malicious `package.json` could run code and steal that key. The `OWNER` check stops strangers from triggering the review, but it doesn't stop _me_ from triggering it on their PR. So I only use it on my own PRs and the bot's. Trust is nice, but the API key is mine.

### /check-ui: the one that uses my eyes

There's no browser in the Action, so `/check-ui` stays with me, on my machine. It opens the blog in Chrome and checks up to five changed pages in four combinations: light and dark mode, desktop and mobile. It looks for hard-to-read text, things overflowing on the phone screen, console errors and untranslated sentences.

The final look, in the end, is still mine. AI does the dishes, but I'm the one who puts them away.

## Copy it

The repository is public, so you can take both workflows and adapt them:

- [`claude-issue-resolver.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/claude-issue-resolver.yml): issue + label → PR
- [`claude-review-comment.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/claude-review-comment.yml): `/review-blog` comment → review on the PR

Note: you'll need an `ANTHROPIC_API_KEY` secret.

I'm still testing, and this flow will probably change again. If you also orchestrate agents, or think I'm doing it all wrong, tell me on [LinkedIn](https://www.linkedin.com/in/ana-izabel-jacobsen/) or by [email](mailto:hello@anajacobsen.com).

Bye, stranger. 👋
