# @wireweave/wireweave-plugin

Claude Code plugin for the [Wireweave](https://wireweave.org) wireframe DSL.
Exposes a single slash command — `/wireweave` — that delegates every
subcommand to [`@wireweave/cli`](https://www.npmjs.com/package/@wireweave/cli)
via `npx -y`.

> **Status: beta.** Both this plugin and the underlying `@wireweave/cli` are
> in pre-1.0 development. The plugin shape is stable; cli surface may still
> evolve before `1.0.0`. Publish state is tracked in
> [Compatibility](#compatibility) below.

## Install

This repository is itself a Claude Code plugin marketplace entry
(`.claude-plugin/marketplace.json`). Add the marketplace and install the
plugin:

```text
/plugin marketplace add wireweave/wireweave-plugin
/plugin install wireweave@wireweave
```

After install, the slash command `/wireweave` is available in any Claude Code
session.

A `node >= 18` runtime is required (the cli runs through `npx`).

## Slash command

Inside Claude Code:

```text
/wireweave <subcommand> [args...]
```

| Subcommand            | What it does (delegated to `@wireweave/cli`)     |
| --------------------- | ------------------------------------------------ |
| `login`               | Verify and store the Wireweave API key           |
| `whoami`              | Show the currently configured account            |
| `logout`              | Remove the stored API key                        |
| `parse <file>`        | Parse a `.wf` file and print its AST             |
| `validate <file>`     | Validate a `.wf` file (with optional `--strict`) |
| `render <file>`       | Render a wireframe to HTML                       |
| `list`                | List built-in components                         |
| `analyze <file>`      | Statistics, accessibility, complexity            |
| `diff <old> <new>`    | Structural diff between two wireframes           |
| `validate-ux <file>`  | UX best-practice checks                          |
| `export-json <file>`  | Export the wireframe AST as JSON                 |
| `export-figma <file>` | Export to a Figma-compatible JSON document       |

All execution is local except for `login` (which contacts the Wireweave API
once to verify the key). The actual `.wf` parsing, rendering, and validation
run in-process inside the cli through `@wireweave/sdk`'s `dispatch()` — there
is no plugin-side HTTP call.

## Architecture

This package is a thin shell:

- No `src/` code.
- No `@wireweave/sdk` / `@wireweave/core` / `@wireweave/cli` listed as
  dependencies — the cli is fetched at runtime by `npx -y`.
- The single source of truth for which tools exist is
  `api-server/src/tool-definitions.ts` in the Wireweave multi-repo; the cli
  mirrors that catalog through the SDK.

See `.claude/rules/thin-shell.md` for the discipline this package follows
(mirrors `mcp-server/.claude/rules/proxy-discipline.md`).

## Compatibility

| Component         | Required                                                                 | Mechanism                                  |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------ |
| Node.js           | `>= 18`                                                                  | enforced via `package.json` `engines.node` |
| `@wireweave/cli`  | latest published version                                                 | fetched fresh per invocation via `npx -y`  |
| `@wireweave/sdk`  | transitive dependency of `@wireweave/cli` — no direct version constraint | resolved when the cli is installed by npx  |
| `@wireweave/core` | transitive dependency of `@wireweave/sdk` — no direct version constraint | resolved when the sdk is installed by npx  |

The plugin does **not** pin any cli version. `npx -y @wireweave/cli` always
resolves the npm `latest` dist-tag. To pin a specific cli version for
debugging or rollback, run the cli directly:

```bash
npx -y @wireweave/cli@<version> <subcommand>
```

cli breaking changes are documented in
[`@wireweave/cli` CHANGELOG](https://github.com/wireweave/wireweave/blob/main/packages/cli/CHANGELOG.md).

## Versioning

`@wireweave/wireweave-plugin` is versioned independently of the cli. Because the
plugin invokes `npx -y @wireweave/cli`, cli minor / patch upgrades reach
plugin users automatically without re-publishing this plugin. Plugin patch
bumps are reserved for documentation / subcommand-surface changes; major
bumps are reserved for changes that break the plugin's own contract (slash
command name, manifest shape).

The plugin manifest version is mirrored across three files and must stay in
sync:

- `package.json` `version`
- `.claude-plugin/plugin.json` `version`
- `.claude-plugin/marketplace.json` `plugins[0].version`

## Troubleshooting

### `npx` cannot find `@wireweave/cli`

Verify the cli is published to npm:

```bash
npm view @wireweave/cli version
```

If the package is not yet published, the slash command will fail. The plugin
itself has no fallback path — the cli is the single execution entrypoint.
For source-level diagnosis, follow the [public workspace guide](https://github.com/wireweave/wireweave)
and inspect `packages/cli` at the matching revision. Verify the plugin separately
with the CLI version it actually resolves.

### Offline or registry unreachable

`npx -y @wireweave/cli` requires npm registry access on its first invocation
on a given machine. Once cached by npx, subsequent invocations work offline.
If the registry is unreachable and the cli has not been cached, the slash
command will fail with an `npx` resolution error.

### Login fails

`/wireweave login` contacts `api.wireweave.org` to verify the API key. If
the request fails, confirm:

1. Network access to `api.wireweave.org` from the cli host.
2. The API key was copied correctly from
   https://dashboard.wireweave.org/dashboard/keys.
3. The key is not revoked or expired (check the dashboard).

The API key is stored locally at `~/.wireweave/config.json` by the cli.

## License

[MIT](./LICENSE) © Wireweave
