# @wireweave/wireweave-plugin

Claude Code 플러그인 마켓용 thin shell. 슬래시 명령 `/wireweave` 를 노출하고, 모든 실행을 `@wireweave/cli` 에 위임한다.

## 책임 / 비책임

자세한 규율은 `.claude/rules/thin-shell.md` 참조. 요약:

- 책임: `commands/wireweave.md` 본문, `commands/wireweave-grammar.md` (build-time generated from `@wireweave/agent-prompts`), `.claude-plugin/plugin.json` 메타, `.claude-plugin/marketplace.json` 마켓 entry, 마켓 표시 메타데이터
- 비책임: HTTP 호출, `.wf` 파싱, 인증 저장, 도구 분류, 결과 가공 (모두 `@wireweave/cli` → `@wireweave/sdk` `dispatch()` 가 전담)

## 슬래시 서브명령

cli 미러링 (Option A). 새 서브명령은 cli 변경이 선행되어야 한다 (`.claude/rules/thin-shell.md` §"새 서브명령 추가 절차").

| Subcommand                               | cli 위임                      | dispatch |
| ---------------------------------------- | ----------------------------- | -------- |
| `login` / `whoami` / `logout`            | `npx -y @wireweave/cli <cmd>` | auth     |
| `parse` / `validate` / `render` / `list` | `npx -y @wireweave/cli <cmd>` | local    |
| `analyze` / `diff` / `validate-ux`       | `npx -y @wireweave/cli <cmd>` | local    |
| `export-json` / `export-figma`           | `npx -y @wireweave/cli <cmd>` | local    |

(서버 도구는 본 surface 에 노출되지 않음. MCP 호스트는 `@wireweave/mcp-server` 사용.)

## 매니페스트 파일

| 파일                              | 역할                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `package.json`                    | npm publish 메타 (publish 자체는 선택)                                             |
| `.claude-plugin/plugin.json`      | Claude Code 플러그인 메타 (name/version/keywords)                                  |
| `.claude-plugin/marketplace.json` | GitHub repo 단위 마켓 entry (필수)                                                 |
| `commands/wireweave.md`           | 슬래시 명령 본문 — `/wireweave` (cli mirror)                                       |
| `commands/wireweave-grammar.md`   | 슬래시 명령 본문 — `/wireweave-grammar` (grammar snapshot, generated, do not edit) |
| `scripts/sync-grammar.mjs`        | build-time generator: `@wireweave/agent-prompts` → `commands/wireweave-grammar.md` |

세 곳의 `version` (`package.json`, `plugin.json`, `marketplace.json` `plugins[0].version`) 은 항상 동일해야 한다.

## 빌드 / 배포

개발과 CI에서는 `.node-version`의 Node.js 26.15.1과 `package.json`의 pnpm 12.31.0을 사용한다.
처음 설치할 때는 `pnpm install --frozen-lockfile`을 실행한다. 공개 패키지의 최소 Node.js 버전은 18이다.

```bash
pnpm sync-grammar   # @wireweave/agent-prompts 의 buildGrammarPrompt() → commands/wireweave-grammar.md
pnpm lint           # ESLint (markdown / json / mjs)
pnpm format:check   # Prettier
pnpm publint        # publint (CI 검사)
pnpm packlint       # packlint (CI 검사)
```

`build` 단계 없음 (런타임 코드 0 줄 — `scripts/sync-grammar.mjs` 는 build-time generator 로 commands markdown 만 생성). `test` 단계 없음.

`prepublishOnly`는 설치된 `@wireweave/agent-prompts`로 문법 안내를 다시 만든다. 생성된 안내는 해당 버전의 프롬프트다. 문법 판단은 대상 Core 판본의 공개 언어 계약과 파서 동작을 대조한다. `@wireweave/agent-prompts` 버전을 bump 한 경우 `pnpm sync-grammar` 를 직접 실행해 결과를 commit.

`files` 필드(`.claude-plugin`, `commands`, `README.md`, `LICENSE`) 가 npm publish 시 포함 범위 — `commands/wireweave-grammar.md` 도 자동 포함. Claude Code 마켓 install 은 npm 채널이 아니라 GitHub repo source 를 사용하므로, npm publish 는 필수 아님 — 마켓 등록은 `marketplace.json` 만 있으면 충분.

상세 절차는 `.claude/rules/thin-shell.md` §"마켓 등록 / 배포 절차" 참조.

## 호환 cli 범위

- `@wireweave/cli`: 항상 npm `latest` dist-tag 사용. `npx -y @wireweave/cli` 가 매 호출마다 fetch.
- 특정 cli 버전 pin 이 필요한 경우 사용자가 `npx -y @wireweave/cli@<version>` 으로 직접 호출 (README §Troubleshooting 안내).
- cli breaking change 시 본 플러그인의 README Compatibility 표 및 commands/wireweave.md 표를 정합성 검증해야 한다.

## 의존성 정책

- `dependencies` 는 비어 있어야 한다 (런타임 의존성 0).
- `devDependencies` 에 `@wireweave/sdk` / `@wireweave/core` / `@wireweave/cli` 두지 않는다 (런타임 `npx -y @wireweave/cli` 로 최신 fetch).
- `@wireweave/agent-prompts` 는 **devDependency 만 허용** — `scripts/sync-grammar.mjs` 가 build-time 으로 `buildGrammarPrompt()` 출력을 `commands/wireweave-grammar.md` 로 materialise. 런타임에는 의존하지 않으며 결과 markdown 만 publish 패키지에 포함.
- 플러그인은 cli major bump 가 발생해도 republish 없이 다음 cli 버전을 자동으로 사용한다 (latest dist-tag 추적).
- `@wireweave/agent-prompts` 가 bump 되면 `pnpm update @wireweave/agent-prompts` + `pnpm sync-grammar` 후 plugin patch bump (생성 안내 변경).

## 관련 룰

- `.claude/rules/thin-shell.md` — 본 패키지 규율
- [공개 워크스페이스](https://github.com/wireweave/wireweave)의 `packages/cli`에서 대상 버전의 명령을 확인한다. 플러그인에서 별도 명령이나 문법을 정의하지 않는다.
- 검사는 이 저장소의 `package.json`, `.husky/`, `.github/workflows/ci.yml`에서 확인한다. 플러그인 검증과 패키지 발행은 별개다.
