#!/usr/bin/env node
/**
 * Sync the Wireweave DSL grammar prompt from @wireweave/agent-prompts (SSOT)
 * into commands/wireweave-grammar.md.
 *
 * This keeps the plugin's grammar reference command in lockstep with the
 * canonical prompt used by agent-harness / api-server. There is no runtime
 * dependency — the SSOT is materialised at build time and the generated
 * markdown ships in the published package.
 *
 * Run before publish (wired via package.json `prepublishOnly`) and after
 * bumping `@wireweave/agent-prompts` in `devDependencies`.
 */

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { buildGrammarPrompt } from '@wireweave/agent-prompts'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '..', 'commands', 'wireweave-grammar.md')

const grammar = buildGrammarPrompt()

const frontmatter = `---
description: Wireweave wireframe DSL grammar reference — full multi-page canvas syntax. Invoke this before asking the assistant to generate wireframes so the DSL contract is in context.
allowed-tools: [Read]
---
`

const body = `# /wireweave-grammar

The canonical grammar contract for the [Wireweave](https://wireweave.org)
wireframe DSL. The content below is generated from
\`@wireweave/agent-prompts\` (\`buildGrammarPrompt()\`) — the single source of
truth shared with \`agent-harness\` and \`api-server\`. Do not edit by hand;
re-run \`pnpm sync-grammar\` after bumping the dependency.

When the slash command is invoked, the assistant receives the full
grammar below as context for the subsequent wireframe-generation turn.

---

${grammar}
`

await mkdir(dirname(out), { recursive: true })
await writeFile(out, frontmatter + body, 'utf8')

console.log(`Wrote ${out} (${grammar.length} chars of grammar from @wireweave/agent-prompts)`)
