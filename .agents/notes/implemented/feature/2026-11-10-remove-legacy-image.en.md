# Agent Note: Remove legacy single-image configuration

Status: implemented

## Problem

Images are configured in the command table. Keeping a legacy input and an empty-list fallback leaves two configuration sources.

## Decision

- Remove top-level Config.image, its Schema field, and runtime fallback. commands is the only image configuration source.
- Perform a one-time scoped deployment migration: when the list is empty and the old image is nonblank, create a help entry with that source; preserve existing nonempty lists and then remove the old field. Do not add startup migration logic to the plugin.
- Test that the old field is neither rendered nor used, while list-based commands still work.

## Alternatives considered

- Hide the field: an invisible legacy value could still take effect for an empty list.
- Delete an active saved image without migration: loses configuration, so migrate it first.

## Consequences

An empty list has no command side effects. This replaces the earlier compatibility decision; other deployments must migrate active legacy images when upgrading.
