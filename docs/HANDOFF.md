# Handoff

State as of 2026-12-11, after the v2 rebuild (PR #1) and the light-by-default change. The plan is in `docs/PLAN.md`.

## Where things stand

- Engine rework, UI rebuild, tests, benchmark, README and architecture note are done.
- Live at https://demurecs.parsaj.dev, deployed by `.github/workflows/deploy.yml` on push
  to `main` (checks, then build, then the `gh-pages` branch).

## Running it on this machine

Node is not on PATH. Put a Node 24 from the Nix store first, then use Corepack:

```bash
export PATH=$(ls -d /nix/store/*-nodejs-24*/bin | tail -1):$PATH
corepack yarn install --immutable
corepack yarn dev
```

`cx proj start DEMURE` does the same under tmux on port 5173.

Checks before a PR: `corepack yarn format:check && corepack yarn lint && corepack yarn
typecheck && corepack yarn test && corepack yarn build`. Cypress does not run on NixOS
without extra setup; it runs in CI on every pull request.

## Screenshots

`docs/images` is produced by a Playwright script kept outside git
(`.playwright-mcp/readme-shots.js`): sample term, Saturday kept free, morning preference,
at 1440x900 and 390x844 in both themes. Retake them after a visible UI change.

## Theme

Light is the default for everyone who has not used the toggle; the system setting is
ignored on purpose (owner's call, 2026-12-11). The toggle's choice is kept in
`localStorage` by Mantine and wins on later visits. A test in `src/app/App.test.tsx` holds
this.

## Conventions

- No em dashes anywhere. Commits are plain, authored by the owner, no co-author trailer.
- README numbers come from `yarn bench` and the test run. Update them when they change, and
  keep the sentence saying the terms are synthetic.

## Open

- parsaj.dev still describes the old version of this project. A separate run is doing the
  site entries; leave the card alone from here.
- Ideas, not commitments, are at the end of `docs/ARCHITECTURE.md`.
