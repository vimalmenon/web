---
name: write-less-code
description: Implement software changes with the smallest clear solution that fits the existing codebase.
---

# Write less code

Use this skill when implementing or refactoring code where a simpler solution
may reduce maintenance without compromising behavior.

- Read the relevant code and nearby tests before changing anything. Follow
  existing helpers, components, and conventions instead of introducing a
  parallel pattern.
- Make the smallest change that fully meets the requirement. Avoid unrelated
  cleanup, speculative flexibility, duplicate state, and unnecessary wrappers.
- Prefer straightforward control flow and existing platform or library
  features over custom abstractions.
- Keep types, validation, errors, accessibility, and edge-case behavior
  explicit. Do not remove necessary safeguards just to reduce line count.
- Add or update only focused tests needed to verify changed behavior.
- Review the final diff for redundant code and run the narrowest relevant
  validation command.
