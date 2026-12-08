---
description: Review the current changes with code-reviewer plus the matching language and security reviewers.
argument-hint: "[base branch or path, default: uncommitted changes]"
---
Review **$ARGUMENTS** (default: staged + unstaged changes; if a branch is given, `git diff <branch>...HEAD`).

1. List the changed files and languages.
2. Run in parallel:
   - **code-reviewer** on the whole diff;
   - **python-reviewer** / **typescript-reviewer** / **java-reviewer** / **shell-reviewer** for the languages present;
   - **security-reviewer** if the diff touches auth, input handling, secrets, file paths,
     subprocesses, payments or external APIs;
   - **silent-failure-hunter** if the diff adds try/except, catch, fallback or retry code;
   - **pipeline-reviewer** if it touches scheduled jobs, renders or uploaders.
3. Merge the findings, drop duplicates, verify anything doubtful by reading the code, and
   present them by severity with `path:line` and fixes.
4. Verdict: APPROVE / APPROVE WITH NITS / REQUEST CHANGES. Ask before fixing anything.
