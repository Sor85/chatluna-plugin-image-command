# Agent Note: Adapt to yml locale entries in v2 snapshot 79861183

Status: implemented

## Problem

The host `@chatluna/ui-client/client` and `@chatluna/ui-schema-form/client` entries now import `locales/*.yml`. `src` compiles that entry indirectly through `@chatluna/ui-server` types, so both the main tsconfig and `tsconfig.client.json` reported TS2307, and vitest parsed yml as JavaScript, failing to load the table suite. The host string control width also changed from w-56 to `controlWidthClass` (w-44), so the table's text-cell width selector no longer matched.

## Decision

- Declare `*.yml` in `src/yml.d.ts` so the main, client and test tsconfigs share one declaration.
- Load real locale text in vitest through `@cordisjs/unyaml/vite`, adding the `@cordisjs/unyaml` dev dependency.
- Match `.w-44` in the width selector and its DOM/CSS regression test.

## Alternatives considered

- Declaring it under `client/`: the main tsconfig only includes `src` and would still fail.
- Stubbing yml as an empty module: schema-form aria-labels become empty and the "more actions" button cannot be located; rejected.
- Enabling `exactOptionalPropertyTypes` to silence upstream `stream.ts(120,20)`: an upstream issue (v2-mirror#599), not handled in the plugin.

## Consequences

Until upstream fixes `stream.ts(120,20)`, `yarn build image-command` and typecheck still exit with that single error. The width selector still depends on the host embedded DOM and control width class; the same test catches future host changes.
