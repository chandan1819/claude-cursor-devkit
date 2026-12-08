---
description: Create, compare or list named checkpoints of the working state (git state, tests, coverage) without disturbing the working tree.
argument-hint: "create <name> | verify <name> | list | clear"
---
Manage checkpoints. Arguments: **$ARGUMENTS** (default: `list`).

Checkpoints are recorded in `${DEVKIT_HOME:-~/.devkit}/checkpoints/<repo-folder-name-lowercase>.log`,
one line per checkpoint: `ISO-time | name | commit-sha | snapshot-sha | tests | coverage`.

## create <name>
1. Run `/verify quick` and note the test result and coverage (if available).
2. Snapshot uncommitted work without touching the working tree:
   `snap=$(git stash create "checkpoint: <name>")` — if empty, the tree is clean and the
   snapshot is `HEAD`. Keep it reachable with `git stash store -m "checkpoint: <name>" "$snap"`.
3. Append the log line and report it.

## verify <name>
Compare now vs the checkpoint: files changed (`git diff --stat <snapshot-sha>`), tests
passing/failing now vs then, coverage delta, build status. Report:
```
CHECKPOINT <name> (<time>)
Files changed: N   Tests: +X passing / -Y failing   Coverage: ±Z%   Build: PASS|FAIL
```

## list
Show each checkpoint with name, time, short sha and whether HEAD is at, ahead of or behind it.

## clear
Keep the newest 5 log lines; drop the matching `checkpoint:` entries from `git stash list`
only after showing them and getting my OK.

To return to a checkpoint, show the commands (`git stash apply <sha>` or
`git switch -c restore/<name> <sha>`) and ask before running anything that changes files.
