---
description: Fix a failing build, type-check, install or test-collection error with minimal changes.
argument-hint: "[command that fails, default: detect]"
---
Make the build green again using the **build-error-resolver** agent.

Failing command: **$ARGUMENTS** (if empty, detect and run the project's build/type-check/test
command). Fix one root cause at a time, re-run after each fix, never disable checks or add
ignores without justification, and finish by showing the passing command output.
