# Agent Note: Adapt to yml locale entries in v2 snapshot 79861183

Status: implemented

## Problem

The host `@chatluna/ui-client/client` and `@chatluna/ui-schema-form/client` entries now import `locales/*.yml`. `src` compiles that entry indirectly through `@chatluna/ui-server` types, so both the main tsconfig and `tsconfig.client.json` reported TS2307, and vitest parsed yml as JavaScript, failing to load the table suite. The host string control width also changed from w-56 to `controlWidthClass` (w-44), so the table's text-cell width selector no longer matched.

## Decision

- The host `@chatluna/ui-client/client` `assets.d.ts` declares `*.yml` (since v2-mirror#599); the plugin ships no declaration of its own. Before that fix it carried one in `src/yml.d.ts`.
- Load real locale text in vitest through `@cordisjs/unyaml/vite`, adding the `@cordisjs/unyaml` dev dependency.
- Match `.w-44` in the width selector and its DOM/CSS regression test.

## Alternatives considered

- Declaring it under `client/`: the main tsconfig only includes `src` and would still fail.
- Stubbing yml as an empty module: schema-form aria-labels become empty and the "more actions" button cannot be located; rejected.
- Enabling `exactOptionalPropertyTypes` to silence upstream `stream.ts(120,20)`: an upstream issue (v2-mirror#599), not handled in the plugin.

## Consequences

Upstream `stream.ts(120,20)` is fixed by v2-mirror#599; `yarn build image-command` and typecheck no longer report it. The width selector still depends on the host embedded DOM and control width class; the same test catches future host changes.
