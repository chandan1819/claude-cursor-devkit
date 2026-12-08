---
description: Push the branch and open a GitHub pull request with a complete description.
argument-hint: "[base branch, default: repo default]"
---
1. Confirm with me before pushing. Check the branch is not `main`/`master` and is up to date
   with the base (**$ARGUMENTS** or the default branch).
2. Review the whole branch diff (`git diff <base>...HEAD`) and run `/verify quick`.
3. `git push -u origin HEAD`, then `gh pr create` with:
   - title in Conventional Commit form;
   - body: **Summary**, **Why**, **Changes** (bullets), **How tested** (commands + results),
     **Risks / rollback**.
4. Print the PR URL.
