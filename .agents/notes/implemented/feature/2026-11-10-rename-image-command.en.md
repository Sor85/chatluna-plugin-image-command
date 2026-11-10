# Agent Note: Rename to image-command and drop the default help name

Status: implemented

## Problem

The plugin grew from a help image into general image commands, but the package name, Schema role, style prefix, and copy still centered on help-image. New rows defaulted to help, so saving without editing the name silently took over the help menu.

## Decision

- Rename the package to chatluna-plugin-image-command, the plugin to chatluna-image-command, the array role to image-command:commands, the client style prefix to image-command-, and the v2 copy directory to external/image-command.
- Make the command name required with no default. New rows leave both name and image empty; help can still be entered manually to replace the help menu.
- Use the generic failure reply "图片加载失败，图片配置或本地文件不可用。" and include the command name in the log.
- Extract enabled-entry validation in commands.ts; check the URL scheme before resolving paths in image.ts. Behavior is unchanged.
- Reorganize the README into quick start, configuration, command behavior, known issues, upgrading, and development.

## Alternatives considered

- Keep the old package name and only change copy: the name no longer matches the feature and hurts discoverability.
- Default to an empty but optional name: invalid names could still be saved, so the Schema requires it.

## Consequences

Existing deployments must change the plugin name in their configuration to chatluna-plugin-image-command; the commands list stays as is. The old external/help-image copy in v2 must be verified and removed manually. Existing entries already set name explicitly and are unaffected by removing the default.
