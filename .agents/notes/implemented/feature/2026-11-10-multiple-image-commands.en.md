# Agent Note: Multiple custom image commands

Status: implemented

## Problem

The previous configuration bound one image source to help. It could not provide separate help, rules, and other image commands. Reusing an existing host command can mutate its configuration and even dispose another plugin's command.

## Decision

- `Config.commands` is the only name/image list. The top-level legacy image field and fallback are removed; deployment upgrades migrate an active legacy image into a help entry once.
- Normalize names with `Command.normalize()`, including case and underscores, and restrict them to one segment. Validate all enabled entries for duplicates and existing command/alias collisions before registering anything.
- In `commands.ts`, keep the before-execute hook for help. Register other names as lifecycle-owned commands with authority 0 and strict argument/option checks.
- Reuse `image.ts`, handling failures per invocation. Do not intercept ordinary messages or change host prefix and group activation rules.
- Use only the plugin-scoped Schema array table renderer. The legacy field removal is documented in `2026-11-10-remove-legacy-image.en.md`.

## Alternatives considered

- Override every matching command: rejected because it changes other plugins' behavior, permissions, and lifecycle; only help is deliberately intercepted.
- Remove the legacy image field without migration: breaks active single-image configurations, so deployment migration is performed once instead.
- Require one plugin instance per image: unnecessary configuration and lifecycle overhead.

## Consequences

Custom commands work without replacing help. Conflicts fail explicitly and leave already registered commands intact. An empty configuration has no command side effects. Tests cover multiple mappings, Chinese and normalized names, preflight conflicts, clearing configuration, native help, isolated errors, and reload cleanup. This extends the original image-help decision.
