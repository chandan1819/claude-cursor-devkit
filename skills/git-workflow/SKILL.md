---
name: git-workflow
description: Branching, Conventional Commits, PR preparation, rebasing and recovering from git mistakes safely. Use when committing, preparing a PR, resolving conflicts or undoing changes.
---
# Git Workflow

## Branch → commit → PR
```bash
git switch -c feat/short-description
git add -p                       # stage hunks deliberately
git commit -m "feat(upload): retry 429s with backoff" -m "Why: quota spikes at 07:00 IST."
git fetch origin && git rebase origin/main
git push -u origin HEAD          # only when asked
gh pr create --fill-first        # then edit the body: Summary / Why / Changes / How tested / Risks
```

## Commit types
`feat` `fix` `refactor` `perf` `docs` `test` `chore` `ci` `build` `revert`; breaking change →
`feat!:` plus a `BREAKING CHANGE:` footer.

## Safe recovery
| Situation | Command |
|---|---|
| Undo last commit, keep changes | `git reset --soft HEAD~1` |
| Unstage a file | `git restore --staged <file>` |
| Recover "lost" commits | `git reflog` then `git switch -c rescue <sha>` |
| Abort a bad rebase/merge | `git rebase --abort` / `git merge --abort` |
| Stop tracking a file that should be ignored | `git rm --cached <file>` + `.gitignore` |

Destructive commands (`reset --hard`, `clean -fd`, force push) need explicit confirmation.

## Conflicts
Understand both sides (`git log --merge -p <file>`), keep behaviour of both, run tests, then
`git add` + `git rebase --continue`.
