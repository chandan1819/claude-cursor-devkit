---
description: Guided feature development - discover, explore the codebase, clarify, design (code-architect), implement test-first, review and summarize, with approval gates.
argument-hint: <feature description>
---
Build the feature: **$ARGUMENTS**

1. **Discovery** — restate the requirement, constraints and acceptance criteria. List
   anything ambiguous.
2. **Explore** — find the code this touches and 2–3 similar existing features; trace their
   flow and conventions (delegate wide searches to a subagent). Use `search-first` before
   proposing new helpers or dependencies.
3. **Clarify** — present findings and targeted questions (edge cases, data, UX, failure
   behaviour). **Wait for my answers.**
4. **Design** — delegate to **code-architect** for a blueprint (files, interfaces, data flow,
   build order, tests). **Wait for my approval.**
5. **Implement** — follow the blueprint's build order, test-first (`/tdd`) for logic, small
   commits only when I ask. Run `/verify quick` after each step.
6. **Review** — `/review-code`; fix CRITICAL/HIGH findings; consider **code-simplifier** for
   the changed code.
7. **Summary** — what was built, how to use and test it, limitations and follow-ups.
