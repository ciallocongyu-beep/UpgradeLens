# UpgradeLens

**Find the versions you must stop at. See what needs to change before you upgrade.**

[Open the planner](https://upgradelens-planner.bravebench16.chatgpt.site/) · [Download the offline app](https://github.com/ciallocongyu-beep/UpgradeLens/releases/latest/download/UpgradeLens.html) · [简体中文](README.zh-CN.md) · [Add a project](CONTRIBUTING.md)

Upgrading Immich from `1.131.0` to `1.137.0` requires a database migration in between. UpgradeLens shows the recommended stop at `1.132.3`, explains what to wait for and links to the [upstream instructions](https://docs.immich.app/errors/#typeorm-upgrade).

[![UpgradeLens showing the required Immich migration, configuration check and source-linked tasks](https://raw.githubusercontent.com/ciallocongyu-beep/UpgradeLens/main/docs/planner.jpg)](https://upgradelens-planner.bravebench16.chatgpt.site/)

## Try a real path

| Project | Example | What the rules check |
| --- | --- | --- |
| [Immich](https://upgradelens-planner.bravebench16.chatgpt.site/#project=immich&from=1.131.0&to=1.137.0&lang=en) | 1.131.0 → 1.137.0 | TypeORM bridge, mobile clients and the optional media path change. [Other rules](docs/sources/immich.md) cover selected changes up to 4.0.1. |
| [GitLab Self-Managed](https://upgradelens-planner.bravebench16.chatgpt.site/#project=gitlab&from=17.11.7&to=18.8.11&lang=en) | 17.11.7 → 18.8.11 | Mandatory minor releases, background migrations, PostgreSQL and Linux package changes. |
| [Nextcloud Server](https://upgradelens-planner.bravebench16.chatgpt.site/#project=nextcloud&from=31.0.14&to=35.0.4&lang=en) | 31.0.14 → 35.0.4 | Patch the current major, advance one major at a time and check PHP and database support. |

The [GitLab and Nextcloud patch snapshot](docs/sources/gitlab-nextcloud.md) covers GitLab 17.5–19.7 and Nextcloud 29–35. The [JSON guides](guides) include their review dates. Check current patches and all intervening release notes before upgrading. The planner covers selected migration rules. It cannot confirm installed versions, validate the backup or guarantee that a path is safe.

## Use it your way

- **Web** — choose a project and two versions, open a checklist item for the reason and source, then copy a share link. Shared links contain only the project, versions and language. Export Markdown, JSON or a printable plan.
- **Offline** — open `UpgradeLens.html` in a modern browser. The file contains the app, rules, font and downloadable source. No account, server, API key or network connection is required to plan.
- **CLI** — download [upgradelens.cjs](https://github.com/ciallocongyu-beep/UpgradeLens/releases/latest/download/upgradelens.cjs) and run it with Node.js 22.12+ or 24. No dependency installation is needed.

```sh
node upgradelens.cjs list
node upgradelens.cjs immich 1.131.0 1.137.0
node upgradelens.cjs gitlab 17.11.7 18.8.11 --json
node upgradelens.cjs nextcloud 31.0.14 35.0.4 --lang zh
```

From a repository checkout, use `node dist/cli.cjs`. Exit code `0` means a plan was generated without a known blocker. Code `1` means invalid input. Code `2` returns the report with at least one blocker. Required tasks still apply when the exit code is zero.

## Catch a storage change before deployment

Choose **Check local files → Try sample files** to see how a new database mount can override a customized one. To reproduce with the synthetic files in this repository, run

```sh
node dist/cli.cjs immich 1.131.0 1.137.0 --config examples/current.yml --candidate examples/proposed.yml --base examples/original.yml
```

The report flags a three-way conflict at line 5. It omits the three paths. Use your local configuration as `--config`, the file you intend to deploy as `--candidate` and the original unmodified template as `--base`. For a single-file check, try `--config examples/legacy.env.txt` with Immich 2.6.3 → 3.0.0. Use `-` once to read from stdin.

**Privacy and limits.** Use matching UTF-8 Compose files or matching line-based `.env` files, up to 256 KiB each. Files stay in memory. Checks compare declared mounts, environment settings and service images. They also recognize selected retired Immich options. The parser does not load additional files, evaluate shell expressions, resolve Docker project directories, inspect a live daemon or execute migrations. YAML aliases and duplicate keys are rejected. Check computed paths and dependencies locally. Reports can reveal software versions, migration findings and line numbers. Review them before sharing. The browser stores preferences and completion state for plans without files on the device.

## GitHub Actions

This action writes a checklist to the workflow summary. It reads the version inputs only. Add this step to a job using a runner with Node 24 action support.

```yaml
- uses: ciallocongyu-beep/UpgradeLens@v0.1.0
  id: planner
  with:
    project: immich
    from: '1.131.0'
    to: '1.137.0'
    lang: en
    strict: 'true'
```

The outputs are `path` (comma-separated), `stops` (count) and `blocked` (boolean text). Strict mode fails on a known blocker. Set `strict` to `false` for report-only operation. Invalid inputs always fail.

## Embed or extend it

For your documentation site, host the static HTML file under your own origin and use a fragment to preselect a route.

```html
<iframe src="./UpgradeLens.html#project=nextcloud&from=31.0.14&to=35.0.4&lang=en&embed=1"
        title="Upgrade planner" width="100%" height="900"></iframe>
```

JavaScript consumers can import `plan`, `markdown` and `catalogs` from `dist/index.mjs`. For source changes, use pnpm 10.6.2.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm start
```

Open [localhost:4186](http://127.0.0.1:4186). Publish the contents of `dist/site/` on any static host. The Action, CLI and web page use the same rules and engine.

[Suggest a migration rule](https://github.com/ciallocongyu-beep/UpgradeLens/issues/new?template=rule.yml) with a public upstream source or read the [contribution guide](CONTRIBUTING.md).

[MIT](LICENSE) · [Third-party notices](THIRD_PARTY.md) · Independent community project.
