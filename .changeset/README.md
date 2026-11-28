# Changesets

A change to a published package adds a changeset: run `bun run changeset`,
pick the bump, and describe the change for the people who use the package.
Both packages share one version, so a bump to either bumps both.

Pick `patch` for a change an app can take without touching its code: a new
component, prop or export, or a fix. Pick `minor` for one that makes apps
change their code, such as removing or renaming an export or a prop, making a
prop required, or changing what one means.

Releases run in the Release workflow (`.github/workflows/release.yml`): it
turns the changesets on `main` into a "chore: release" PR, and merging that
PR publishes.
