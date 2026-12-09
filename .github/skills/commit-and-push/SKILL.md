---
name: commit-and-push
description: Review, validate, commit, and push the current repository changes to the active branch.
---

# Commit and push changes

Use this skill when the user asks to save and publish local work.

## Before committing

- Run `git status --short`, `git diff --stat`, and `git diff --check`.
- Inspect the actual diff and exclude unrelated or accidental files.
- Do not commit secrets, credentials, build output, caches, or session state.
- Check lint, TypeScript compilation (`tsc`), and visual comparison before committing.
  Run the relevant app lint and `tsc` commands, and run the visual regression
  comparison when the change affects UI.
- When the change introduces or fixes behavior, run the smallest relevant test,
  type-check, lint, or build that can validate it.
- Never amend an existing commit or rewrite history unless the user explicitly
  asks.
- Never force-push.

## Commit

- Stage only the files that belong to the requested change.
- Write a concise, imperative commit subject that describes the change.
- Include the required Co-authored-by trailer unless the user explicitly asks
  to omit it:

  ```text
  Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
  ```

- If the current branch has no upstream or the user did not specify an upstream,
  check `git branch --show-current` and the configured remotes before pushing.

## Push

- Push the active branch normally:

  ```bash
  git push
  ```

- If the branch has no upstream, ask for confirmation before creating one, then
  use `git push -u <remote> <branch>`.
- After pushing, verify the worktree is clean and report the commit and remote
  branch published.
