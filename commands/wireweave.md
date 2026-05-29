---
description: Wireweave wireframe DSL — auth, parse, validate, render, analyze, diff, validate-ux, export
argument-hint: <login|whoami|logout|parse|validate|render|list|analyze|diff|validate-ux|export-json|export-figma> [args...]
allowed-tools: [Read, Write, Bash]
---

# /wireweave

The Wireweave wireframe DSL toolkit. All execution is delegated to
`@wireweave/cli` via `npx -y`; the cli routes every call through
`@wireweave/sdk` `dispatch()` (single rule per
`mcp-server/.claude/rules/proxy-discipline.md` — local tools in-process,
server tools to `api.wireweave.org`).

## Authentication

`@wireweave/cli login` stores the API key at `~/.wireweave/config.json`.
This plugin reads the same store via the cli — there is no plugin-side
auth state.

## Subcommands

The first token of `$ARGUMENTS` selects a subcommand. Pass the remaining
arguments verbatim. Each row maps the slash subcommand to its cli
invocation; the cli is the single execution entrypoint.

| Subcommand            | cli delegation                                       | dispatch |
| --------------------- | ---------------------------------------------------- | -------- |
| `login`               | `npx -y @wireweave/cli login`                        | auth     |
| `whoami`              | `npx -y @wireweave/cli whoami`                       | auth     |
| `logout`              | `npx -y @wireweave/cli logout`                       | auth     |
| `parse <file>`        | `npx -y @wireweave/cli parse <file>`                 | local    |
| `validate <file>`     | `npx -y @wireweave/cli validate <file> [--strict]`   | local    |
| `render <file>`       | `npx -y @wireweave/cli render <file> [-o] [--theme]` | local    |
| `list`                | `npx -y @wireweave/cli list-components`              | local    |
| `analyze <file>`      | `npx -y @wireweave/cli analyze <file>`               | local    |
| `diff <old> <new>`    | `npx -y @wireweave/cli diff <old> <new>`             | local    |
| `validate-ux <file>`  | `npx -y @wireweave/cli validate-ux <file>`           | local    |
| `export-json <file>`  | `npx -y @wireweave/cli export-json <file> [-o]`      | local    |
| `export-figma <file>` | `npx -y @wireweave/cli export-figma <file> [-o]`     | local    |

If `~/.wireweave/config.json` is missing (or empty), `login` is the
first step. Local subcommands (`parse`, `validate`, `render`, `list`,
`analyze`, `diff`, `validate-ux`, `export-json`, `export-figma`) do not
require an API key — they run in-process inside the cli via the SDK
`localDispatch`. Server subcommands route through `api.wireweave.org`
using the Bearer token; the cli is the only component that opens that
connection.

## Notes

- This plugin is a thin shell. It does not call `api.wireweave.org`
  directly, does not parse `.wf` files, and stores no state. See
  `.claude/rules/thin-shell.md`.
- New subcommands must first land in `@wireweave/cli` (which builds
  on the SDK `dispatch()`); only then is this command file updated.
- `npx -y @wireweave/cli` always fetches the latest published cli, so
  cli upgrades reach plugin users without re-publishing this plugin.
