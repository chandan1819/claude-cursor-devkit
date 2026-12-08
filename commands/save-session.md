---
description: Save a concise session summary so the next session (Claude Code or Cursor) can resume.
argument-hint: "[optional note]"
---
Write a session summary and append it to the project's session file.

1. Determine the file: `${DEVKIT_HOME:-~/.devkit}/sessions/<repo-folder-name-lowercase>.md`.
2. Compose (≤ 25 lines, no secrets, no large code blocks):

   ```
   ## <ISO timestamp> — <one-line title>
   **Goal:** …
   **Done:** bullet list with file paths
   **State:** branch, uncommitted files, tests passing/failing
   **Decisions:** what we chose and why
   **Next:** the exact next steps, first one actionable
   **Notes:** $ARGUMENTS
   ```
3. Append it (create directories if needed, keep the file mode 600) and print the path.
