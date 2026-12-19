---
name: testing-quality
description: Diagnose defects and verify Lukulu HQ React, TypeScript, Express and build workflows.
---
# Testing and Quality
Use for bugs, regressions, code reviews and release readiness.
1. Reproduce the reported problem and separate observed evidence from hypotheses.
2. Check typing with `npm run lint` and compilation with `npm run build` where dependencies exist.
3. Inspect input validation, errors, permissions, cross-device layouts and accessibility.
4. Add focused tests only when an appropriate test framework exists or its addition is justified.
5. Never claim execution or a passing result unless the command was actually run.
6. Report the exact checks performed, outcomes, remaining risks and how to reproduce any unresolved issue.