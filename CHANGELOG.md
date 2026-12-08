# Changelog

All notable changes follow [Keep a Changelog](https://keepachangelog.com) and
[Semantic Versioning](https://semver.org).

## [Unreleased]

### Docs
- README: the explainer is now a 7½-minute team walkthrough that plays inline; the 1080p
  original is attached to the v1.2.0 release.

## [1.2.0] — 2026-12-08

### Added
- `java-reviewer` agent: null safety, try-with-resources, exceptions, concurrency, Spring Boot,
  SQL/XXE/deserialization and Maven/Gradle checks. `/review-code` runs it for Java changes.
- Java rules (`rules/java/`): coding style, security and JUnit 5 testing, loaded only for
  `.java`, `pom.xml` and Gradle files.

## [1.1.2] — 2026-12-08

### Removed
- Skills `video-editing` and `remotion-video-creation`: video work is not part of a coding
  devkit. Re-run the installer (or update the plugin) to drop them from Cursor/Claude Code.

## [1.1.1] — 2026-12-08

### Fixed
- `guard-shell` no longer blocks commands whose heredoc only carries text, such as a file
  written with `cat > notes.md <<'EOF'` or a script given to `python3 -`. Heredocs fed to a
  shell (`bash <<EOF`, `| sh`, `ssh`, `eval`) are still checked, and secrets inside any
  heredoc are still blocked.
- `protect-secrets` now looks only at the arguments of the printing command itself, so
  `cat README.md && cp .env.example .env` is no longer blocked.
- `sudo` on a later line of a multi-line command now asks for confirmation like on the first line.

### Docs
- README: a 3½-minute explainer video that plays inline; the 1080p original is attached to the v1.1.1 release.

## [1.1.0] — 2026-12-08

### Added
- Agents: code-simplifier, code-architect, database-reviewer, performance-optimizer, docs-lookup.
- Commands: `/feature-dev`, `/checkpoint` (non-destructive snapshots in `~/.devkit/checkpoints`),
  `/skill-create`.
- Skills: content-hash-cache-pattern, mcp-server-patterns, fastapi-patterns, docker-patterns,
  deployment-patterns, postgres-patterns, e2e-testing, remotion-video-creation, video-editing,
  context-budget.

## [1.0.0] — 2026-12-08

### Added
- 15 rules (common, Python, TypeScript, shell) including a personal profile.
- 14 subagents, 15 slash commands and 11 skills for Claude Code and Cursor.
- Hook engine (`scripts/lib/hook-core.js`) with Claude Code and Cursor adapters: shell guard,
  secret protection, config protection, prompt secret scan, format-on-edit, debug-statement
  review, session context and snapshots. Profiles: minimal / standard / strict.
- Claude Code plugin + marketplace manifests.
- Installer with dry-run, project scope, manifest-based uninstall, backups and JSON merging.
- Validator, 35 tests, CI on Node 18/20/22 (Ubuntu + macOS), shellcheck and gitleaks.
