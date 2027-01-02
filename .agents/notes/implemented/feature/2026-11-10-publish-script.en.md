# Agent Note: Local npm publish script

Status: implemented

## Problem

The plugin depends on `@chatluna/*`, which only exists in the private v2 repository, so CI cannot build it. Manual releases require several easy-to-miss steps: cleaning outputs, `yarn pack`, and publishing from the extracted directory.

## Decision

- Add `scripts/publish.mjs`, modeled on onebot-sandbox. After checking the working tree, remote, tag, and npm login, it syncs, cleans, builds, tests, typechecks, packs, publishes, and pushes a `v<version>` tag.
- This project's sync script only overwrites and never deletes, so before publishing the script clears the synced `src`, `client`, `tests`, `scripts`, and `.agents` in the copy to keep deleted files out of the package.
- Build with `yarn build image-command`; run tests and typecheck in the copy.
- A real release fails early without an `origin` remote; `--dry-run` requires neither a remote nor an npm login.

## Alternatives considered

- Publish from GitHub Actions: CI cannot check out the private v2 repository without storing a PAT that can read it.
- Publish the tgz directly: npm metadata lacks `readme`, and the plugin market shows no description.

## Consequences

Since 2027-01-02 releases go through GitHub Actions with npm Trusted Publishing, and the `scripts/publish.mjs` described here has been removed; see the root `AGENTS.md` for the current flow. The original consequences follow.

Configure and push an `origin` remote before releasing. Once v2 is public and `@chatluna/*` is on npm, switch to Trusted Publishing.
