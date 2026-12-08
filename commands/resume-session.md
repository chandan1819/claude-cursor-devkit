---
description: Load the latest saved session notes for this project and continue from "Next".
---
1. Read `${DEVKIT_HOME:-~/.devkit}/sessions/<repo-folder-name-lowercase>.md` (latest entries
   only) and `~/.devkit/lessons.md` if present.
2. Check the current state: `git status`, current branch, last commits since the note.
3. Summarize in ≤ 8 lines: goal, what is done, what changed since, and the next step.
4. Ask whether to continue with that next step.
