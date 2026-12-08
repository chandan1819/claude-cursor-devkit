---
name: search-first
description: Research-before-coding workflow - search the codebase, dependencies, standard library and package registries for an existing solution before writing new code. Use before adding a helper, utility, dependency or integration.
---
# Search First

1. **Codebase**: `rg -n "<keyword>"`, look for existing helpers, similar features, and how
   neighbouring code solves the same problem. Reuse > extend > write new.
2. **Standard library / existing deps**: check what already-installed packages provide
   (`pip show`, `npm ls`, their docs) before adding anything.
3. **Registries**: if a new dependency is justified, compare 2–3 candidates on maintenance
   (last release, open issues), adoption, license, size, install scripts and security history.
4. **Docs**: read the official docs for the exact version in the lockfile; prefer them over
   memory or blog posts.
5. **Decide** and state it in one line: *reuse X*, *extend Y*, *add Z because …*, or *write
   new because nothing fits*.
