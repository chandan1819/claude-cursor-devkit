---
description: Produce a phased implementation plan (planner agent) and wait for approval before coding.
argument-hint: <feature or change to plan>
---
Create an implementation plan for: **$ARGUMENTS**

1. Delegate to the **planner** agent with the request, the relevant rules
   (`common/development-workflow`, `common/testing`, the language rule) and any file paths
   already mentioned.
2. Present the plan: goal, assumptions/open questions, affected files, phases with
   per-step verification, test strategy, risks, rollback.
3. **Stop and wait** for my confirmation or edits. Do not write code in this command.
4. Once I approve, track phases as a checklist and work through them with `/tdd` where the
   logic warrants it.
