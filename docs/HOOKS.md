# Hooks reference

All decisions live in `scripts/lib/hook-core.js`. Profiles: **m** = minimal, **s** = standard, **x** = strict.

| Id | Claude event | Cursor event | Profiles | Behaviour |
|---|---|---|---|---|
| `guard-shell` | PreToolUse `Bash` | beforeShellExecution | m s x | **Block:** `--no-verify`, force-push to main/master/production/release, `rm -rf` of `/` `~` `$HOME` `.`, `curl\|sh`, `chmod 777`, `mkfs`/`diskutil erase`/`dd of=/dev`. **Confirm (s) / block (x):** `git reset --hard`, `git clean -f`, `sudo`, `npm/uv publish`, `twine upload`, `gh release create`. Advisory note on `git push`. Heredoc bodies that are only data (written to a file, read by `python3 -`) are skipped; bodies fed to a shell or `ssh` are checked. |
| `protect-secrets` | PreToolUse `Read`, `Bash`, write tools | beforeReadFile, beforeTabFileRead, beforeShellExecution, beforeMCPExecution | m s x | Blocks reading/printing `.env*` (not `.env.example`), keys, `id_*`, `token.json`, `client_secret*.json`, `~/.ssh`, `~/.aws`; blocks writing credential files or content containing secrets (tests/fixtures exempt). |
| `prompt-secrets` | UserPromptSubmit | beforeSubmitPrompt | m s x | Blocks prompts containing API keys, tokens, private keys or JWTs. |
| `protect-config` | PreToolUse write tools | — | s x | Confirm (s) / block (x) edits to ESLint, Prettier, Ruff, Flake8, mypy, Pylint, Biome, markdownlint, pre-commit, EditorConfig configs. |
| `format-on-edit` | PostToolUse | afterFileEdit | s x | Runs the project's own Prettier/Biome, Ruff or shfmt if configured. Never installs anything. |
| `post-edit-review` | PostToolUse | afterFileEdit | s x | Flags `console.log`/`debugger`/`breakpoint()`/`pdb` (non-test files) and shell scripts without `set -euo pipefail`. |
| `session-context` | SessionStart | sessionStart | s x | Injects git branch/state, recent session notes and lessons. |
| `session-snapshot` | PreCompact | preCompact | s x | Appends a git snapshot to `~/.devkit/sessions/<project>.md` (keeps the last 20). |
| `stop-review` | Stop | stop | s x | Reports changed files with debug statements; in strict mode asks the agent to clean up once. |

Disable any of them with `DEVKIT_DISABLED_HOOKS=id1,id2`, or all with `DEVKIT_HOOKS=0`.

## Test a hook by hand

```bash
echo '{"tool_name":"Bash","tool_input":{"command":"git push -f origin main"}}' | node scripts/hooks/claude.js pre-tool
echo '{"command":"cat .env"}' | node scripts/hooks/cursor.js beforeShellExecution
```
