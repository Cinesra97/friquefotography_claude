# Frique Fotography

A Next.js (App Router) rebuild of friquefotography.com — a photography portfolio site,
originally Squarespace, recreated as code so it can be hosted on Vercel and edited freely.
`README.md` is the functional reference (stack, pages, local run, deploy). This file holds the
durable rules for working on the repo.

**This repository is public.** Treat everything committed here as published: no credentials, no
private data, no client material that is not cleared for publication.

## Git/GitHub Continuity

GitHub is the durable source of truth for this repository. A Claude session or a local/cloud working directory must never be the only copy of substantial project work. Apply this automatically to coding work here unless I override it for a particular task.

**Before starting substantial work**

- Read this file, `README.md`, the handoff document, and any other repository instructions before editing.
- Inspect the Git repository: current branch, configured remotes, working-tree status, and the relevant remote state.
- Fetch remote changes before assuming the local checkout is current.
- Preserve existing local and remote work. Never discard, overwrite, reset, rebase, or force-push unrelated work without my explicit approval.
- Identify the canonical branch recorded in this file and do not mistake a temporary Claude or feature branch for it.

**During development**

- Treat commits and durable documentation as part of the development workflow, not optional cleanup.
- Make logical commits with descriptive messages. On longer tasks, create and push WIP/checkpoint commits at natural milestones rather than waiting until the whole task is finished.
- Keep `README.md`, this file, the handoff document, setup instructions, and architecture notes current as the implementation changes. Do not leave important requirements, design decisions, limitations, workflows, or implementation knowledge only in the conversation.
- Never commit secrets, API keys, tokens, credentials, `.env` files, cookies or authentication state, private data, sensitive evidence, databases containing sensitive information, temporary downloads, or caches. Use `.env.example` and documentation for configuration instead.

**Before considering substantial work complete**

- Run the tests, linting, type checks, and builds available for this project (see Commands).
- Review `git status` and the intended diff, and confirm no secrets, credentials, sensitive data, or unintended generated files are staged.
- Commit all intended changes, then push to the configured GitHub remote unless I explicitly say not to publish. Stopping after local commits is not finishing.
- Verify independently that the expected commit exists on the remote rather than trusting the push command's success message, and confirm the local and remote branches are synchronized:

```bash
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git ls-remote origin "refs/heads/$(git branch --show-current)" | cut -f1)
[ "$LOCAL" = "$REMOTE" ] && echo "VERIFIED $LOCAL" || echo "NOT ON REMOTE"
git status --porcelain                             # must be empty
git log origin/$(git branch --show-current)..HEAD  # must be empty
```

  Report the branch, the commit hash, and the verification result explicitly. If verification fails, say so plainly rather than papering over it. Use `git push -u origin <branch>`; on network failure only, retry up to four times with exponential backoff (2s, 4s, 8s, 16s).

**Branch continuity**

- Always report the canonical branch and the branch actually used for the work.
- Work left on a Claude or feature branch stays pushed and synchronized, and you state plainly that it still needs merging.
- Do not merge into the canonical branch unless the repository workflow or my instructions authorize it, and never delete a working branch until its commits are safely incorporated into the canonical branch.
- Give the exact branch name needed to resume the work from another computer or session.

**For a new persistent project**: initialize Git, add an appropriate `.gitignore`, write durable setup and handoff documentation, create or use a GitHub repository, and push an initial baseline before substantial implementation.

**Report at the end of substantial work**: the GitHub repository; the canonical branch; the branch worked on; the latest commit hash and message; whether the push succeeded; whether the remote was independently verified; whether local and remote are synchronized; test, lint, type-check, and build results; working-tree status; anything intentionally left uncommitted or excluded; whether the work is on the canonical branch, remains on a feature branch, or has an open pull request; and the exact steps needed to resume development elsewhere.

**If publication is blocked** by authentication, permissions, branch protection, networking, or another external restriction: do not claim the work was published. Preserve the completed work locally, report the exact blocker, and state the minimal action needed to finish publication.

---

## Repository

| | |
|---|---|
| **GitHub** | `Cinesra97/friquefotography_claude` (**public**) |
| **Canonical branch** | `main` |

## Stack

Next.js 15 (App Router) + React 19, TypeScript, `next/image`. No CSS framework — styling is
hand-written in `app/globals.css`. Dependencies are pinned in `package.json`; there are no
runtime dependencies beyond `next`, `react`, and `react-dom`.

## Commands

```bash
npm install
npm run dev     # local dev server on http://localhost:3000
npm run build   # production build — run this before considering a change complete
npm run start   # serve the production build
npm run lint    # next lint
```

There is no test suite. `npm run build` plus `npm run lint` are the available verification, and
a change is not finished until the build passes.

## Layout

| Path | Contents |
|---|---|
| `app/` | App Router routes: `/`, `/about`, `/gallery`, `/contact`, plus `globals.css`. |
| `components/` | Shared React components. |
| `next.config.js` | Next config, including the remote-image allowlist. |

## Constraints

- **Remote images are allowlisted in `next.config.js`.** `next/image` will fail at runtime for a
  host that is not listed, so add the host there rather than switching to a plain `<img>`.
- Do not add a CSS framework or a component library without asking — the styling is deliberately
  hand-written.
- Do not commit secrets or `.env` files. The project currently needs **no environment variables**
  to build or deploy; if that changes, document the variable *names* in `README.md` and add a
  `.env.example`, never real values.
- Deployment is Vercel with the Next.js preset auto-detected. Do not commit build output
  (`.next/`) or `node_modules/`.
