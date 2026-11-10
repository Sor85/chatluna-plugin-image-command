# Agent Note: Allow command names starting with symbols

Status: implemented

## Problem

Names had to start with a letter or digit, so common forms such as `!help` and `#规则` were rejected by the host on save and rolled back.

## Decision

- Change the name pattern to `^(?!-)[^\s./"'<>[\]]+$`, rejecting only characters the command parser treats specially: whitespace and quotes affect tokenizing, `<>[]` belong to argument declarations, `.` and `/` create subcommands, and a leading `-` reads as an option.
- Verified that, with the host's default empty prefix, symbol-prefixed names register, trigger, and coexist with the native help.
- Tests cover dispatching `!help`, `#规则`, and full-width `！菜单`, and rejecting names with quotes or angle brackets.

## Alternatives considered

- Keep the old rule and ask users to pick names like help-admin: conflicts with common chat command habits.
- No restriction: `.` and `/` make `ctx.command()` create subcommands and bypass the conflict check.

## Consequences

If the host configures a symbol as a command prefix, names starting with that symbol parse as the prefix plus the rest. The README documents this.
