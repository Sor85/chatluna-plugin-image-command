# Agent Note: Table alignment and per-entry enablement

Status: implemented

## Problem

Embedded host string controls retain a fixed w-56 width and right alignment, placing the image input away from its column heading. Entries also need a way to pause commands without deleting their configuration.

## Decision

- Expand the direct host text control to 100% only inside this table's text cells. Preserve cell padding and control behavior without changing global forms, pointers, scrollbars, or switch sizing.
- Add a centered enabled column using the host Boolean Switch. Default to true so existing entries remain active.
- Skip registration and name-occupancy checks for explicit false entries. Disabling help restores native help; disabling another entry removes its image command after configuration save and plugin reload.
- Preserve disabled entries and unknown fields. Field-format validation still applies.

## Alternatives considered

- Change td alignment alone: the nested fixed-width, right-aligned control would remain misplaced.
- Change SchemaForm globally: affects other plugins, so use a table-scoped selector.
- Delete disabled entries: loses configuration and is rejected.

## Consequences

The selector depends on the host's embedded DOM and is guarded by real SchemaForm DOM/CSS tests. jsdom width-rule assertions are not pixel-level browser validation. Tests also cover default enablement, editing, reordering, disabling, and re-enabling commands.
