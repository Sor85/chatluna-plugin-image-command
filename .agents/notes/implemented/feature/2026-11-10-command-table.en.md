# Agent Note: Inline image command table

Status: implemented

## Problem

The host's default array editor expands whole objects rather than providing the compact columns, inline inputs, and move controls shown by meme-generator's weight lists. The native table role has no dedicated table renderer.

## Decision

- Bind commands to the plugin-specific `help-image:commands` role. `client/command-table.tsx` uses host Table, Button, Lucide, and SchemaForm field rendering for command name, enabled state, image source, and actions.
- Retain group actions through `extensionProps` and keep field descriptions. Materialize defaults on insertion, preserve unknown fields on edit, and remount rows after structural changes to avoid stale control drafts.
- Return changes through the existing form callback. Do not add persistence endpoints or alter the command/image semantics of list entries.
- Load the client through optional chatluna_webui injection. Register and dispose the renderer through the client context effect without changing other array roles. Commands remain usable without WebUI.
- Preserve host table overflow, pointer, and modal behavior with explicit root typography. Override the fixed control width only within text cells.

## Alternatives considered

- Set role(table) alone: the current host falls back to its ordinary array editor.
- Modify the host array renderer globally: affects unrelated plugins.
- Import a meme-generator leaf component: introduces an unnecessary runtime plugin dependency; reuse the host APIs and presentation instead.

## Consequences

The plugin now ships a client bundle and retains the ui-client development dependency used by the host builder. jsdom interaction tests cover editing, ordering, deletion, empty state, insertion defaults, size limits, reset, and renderer disposal. They do not replace browser layout validation.
