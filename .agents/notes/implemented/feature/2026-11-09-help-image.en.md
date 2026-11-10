# Agent Note: Image help command

Status: implemented

## Problem

The default help menu is a text command list rather than a preset image. An adapter running on another machine cannot directly read a ChatLuna-local path.

## Decision

- Declare the `koishi` dependency in `src/index.ts` and delegate to `src/commands.ts` to intercept parsed help commands through `command/before-execute`. Replace only the global menu without a target or native special help options.
- Return the image element to preserve command result capture and delivery. Do not register a duplicate command or mutate built-in actions. Cordis disposes the listener with the plugin.
- `src/image.ts` passes HTTP(S) URLs to the adapter and reads local files into Buffers with extension-based MIME types. Read the current file on every invocation without caching.
- Obtain the configuration base directory using `resolveFromBaseUrl(ctx.baseUrl, '.')`, then resolve ordinary file paths with path APIs so literal hashes and percent signs survive.
- Catch local loading failures inside the hook, log them, and return a path-free error without falling back to the default menu. Remote download and delivery errors remain the adapter/host's responsibility.

## Alternatives considered

- Raw-message middleware duplicates prefix/alias parsing and can consume ordinary conversations.
- Replacing built-in actions depends on internal state and complicates load order and disposal.
- Sending file URLs requires a remote adapter to access the ChatLuna host filesystem.

## Consequences

Command parsing, scope, native targeted help, and earlier hooks remain in effect; ordering relative to future plugins is not guaranteed. The built-in help plugin must remain enabled. Administrators configure a fixed image source for each command. Local image formats and sizes remain subject to platform limits. Tests use the real compatibility layer with a fake sender to cover images, native help, failures, and disposal recovery.
