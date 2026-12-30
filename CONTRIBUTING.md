# Contribute a rule

UpgradeLens needs small, reproducible examples of real upgrades. A link to an upstream migration note plus a starting version and destination is enough for a [rule request](https://github.com/ciallocongyu-beep/UpgradeLens/issues/new?template=rule.yml).

Use synthetic examples. Keep real configuration, host paths, logs, backups and credentials out of issues, pull requests and fixtures.

## Change an existing guide

1. Find its JSON file in [guides](guides). Read the current upstream release notes and link the exact section in `links`. Use first-party HTTPS URLs. Write original summaries in English and Simplified Chinese.
2. Give the rule a permanent, unique `id`. Use `blocker` for a concrete conflict, `required` for an action, `review` for a conditional check or `optional` for a choice. Keep the title short and explain who is affected in `detail`.
3. Test the last unaffected and first affected version, a crossing that skips several releases, and a case where the requirement has already been fulfilled. Configuration rules also need a negative case and a check that no private input appears in the report.
4. Update `reviewed` after checking the sources. Update [source notes](docs/sources) when changing patch numbers. An old snapshot is visible evidence of age. Avoid changing the date alone.
5. Run `pnpm check` and include generated changes to the three files under `dist/`. Run `python test/browser.py` with Playwright for front-end changes.

## Rule semantics

All conditions on a rule must match. Versions are numeric triples. The engine accepts a leading v and refuses prereleases and downgrades.

| Field | Condition |
|---|---|
| `cross` | The starting version is lower and the target reaches or exceeds the boundary. |
| `before` | The starting version is lower than this version. |
| `target` | The exact destination matches. |
| `atLeast` | The destination reaches this version even if the upgrade starts above it. |
| `flag` | A known flag is present in the proposed file, or the current file when no candidate is provided. |

A `stop` without a condition is a reviewed patch of a mandatory release line. A conditional stop has both `cross` and `before`. The route includes only qualifying stops strictly between the endpoints. Include every stop in the sorted version presets. The `series` map caps the minor version per major. Provide two distinct `sample` endpoints.

## Add a project

Copy a small guide, replace all project-specific data, then import and register it in `src/index.mjs`. Provide a simple original project mark in `web/icons.mjs` if needed. Set the sidebar reference in `web/app.mjs`, document scope and add tests. Check the mobile layout with the longest path. A first release can support a narrow range if it labels the boundaries clearly.

## Local checks

Use Node.js 22.12+ or 24 and pnpm 10.6.2. Run `pnpm install --frozen-lockfile`, `pnpm check` and `pnpm start`. The optional browser test uses Playwright for Python and Chromium. Set `EDGE_PATH` to use an installed Edge or Chromium executable, `UPGRADE_URL` to test a local preview, or `SCREENSHOTS` to save captures outside the source tree. The build generates an offline HTML file with a source archive limited to the project files in `scripts/build.mjs`. Review the archive before publishing.
