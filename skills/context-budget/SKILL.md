---
name: context-budget
description: Audit and reduce what consumes the context window in Claude Code and Cursor - always-on rules, CLAUDE.md/AGENTS.md, skill and agent descriptions, MCP tool lists and large file reads - and keep sessions efficient. Use when sessions feel slow or forgetful, before adding many skills/agents/MCP servers, or when asked about token usage.
---
# Context Budget

## What is always loaded (costs every turn)
| Source | Claude Code | Cursor |
|---|---|---|
| Memory files | `~/.claude/CLAUDE.md`, project `CLAUDE.md` + `@imports` | `AGENTS.md`, User Rules |
| Rules without `paths`/`globs` | `~/.claude/rules/**`, `.claude/rules/**` | `.mdc` with `alwaysApply: true` |
| Skill/agent/command descriptions | name + description of each | same |
| MCP servers | every tool's name, description and schema | same |

Path-scoped rules, skill bodies and agent bodies load only when used — cheap until triggered.

## Audit (static)
```bash
# Biggest always-on files (approx tokens = chars / 4)
wc -c ~/.claude/CLAUDE.md CLAUDE.md AGENTS.md 2>/dev/null
for f in ~/.claude/rules/devkit/common/*.md; do printf "%6d %s\n" $(wc -c < "$f") "$f"; done | sort -rn
# Description weight of skills and agents
cat ~/.claude/skills/*/SKILL.md ~/.claude/agents/*.md 2>/dev/null | grep -E '^description:' | wc -c
```
In Claude Code, `/context` shows the live breakdown; `/mcp` lists servers and tool counts.

## Reduce
1. **MCP first** — disable servers not used in this project (each can add thousands of
   tokens of tool schemas); prefer project-scoped `.mcp.json` over global ones.
2. **Scope rules** — add `paths:` (Claude) / `globs:` (Cursor) to language-specific rules;
   keep always-on rules short.
3. **Trim memory files** — CLAUDE.md/AGENTS.md hold commands, layout and conventions, not
   tutorials. Move long references into skills.
4. **Descriptions** — one or two precise sentences with trigger words; remove skills/agents
   you never use.
5. **Session hygiene** — search before reading, read line ranges, delegate wide exploration
   to subagents, `/save-session` then compact at phase boundaries (`strategic-compact`).

## Report format
```
Always-on: ~N tokens (memory X, rules Y, descriptions Z, MCP W)
Top 5 consumers: …
Recommendations (est. savings): …
```
