# thin-shell — `@wireweave/wireweave-plugin` 패키지 룰

본 패키지는 Claude Code 플러그인 마켓용 thin shell. 로직 0 줄.

`mcp-server/.claude/rules/proxy-discipline.md` 의 proxy 규율을 플러그인 레이어에 동일하게 적용한다.

## 책임

- `commands/wireweave.md` 의 슬래시 명령 본문 유지
- `.claude-plugin/plugin.json` 의 `name`: 항상 `wireweave` (고정)
- `.claude-plugin/marketplace.json` 의 마켓 entry 유지 (GitHub repo 자체가 마켓 source)
- 슬래시 서브명령을 `npx -y @wireweave/cli <subcommand>` 로 위임
- 마켓 표시용 메타데이터 (`package.json` description/keywords, `README.md`)

## 비책임

- HTTP 호출 (`api.wireweave.org` 등) — `@wireweave/cli` → `@wireweave/sdk` `dispatch()` 가 전담
- `.wf` 파싱 / 렌더링 — `@wireweave/core` (SDK 의 local-dispatcher 가 호출)
- API 키 / 인증 토큰 저장 / 읽기 — `@wireweave/cli` 가 `~/.wireweave/config.json` 관리
- 도구 분류 (`local` / `server`) — `api-server/src/tool-definitions.ts` + SDK `isLocalDispatchTool`
- 도구 호출 결과 가공 / 요약 / pretty-print — cli / SDK / api-server

## 금지

- `src/` 코드 추가 (자체 fetch / auth / 비즈니스 로직 작성 — `skill-claude` 의 안티패턴 반복 금지)
- `dependencies` / `devDependencies` 에 `@wireweave/sdk`, `@wireweave/core`, `@wireweave/cli` 추가 (런타임 `npx fetch` 로 최신 cli 사용)
- 슬래시 명령에서 `@wireweave/cli` 우회 (예: 직접 `curl https://api.wireweave.org/...` 호출)
- `.claude-plugin/plugin.json` 의 `name` 변경
- 자체 캐시 / state / 환경변수 저장
- README 에 "마켓에 publish 됨" 또는 "npm 에 publish 됨" 류의 표현을 사실 확인 없이 두는 것 (사실과 다르면 사용자가 install 시점에 즉시 깨짐)

## 매니페스트 버전 일관성

다음 세 곳의 `version` 은 항상 동일해야 한다:

1. `package.json` `version`
2. `.claude-plugin/plugin.json` `version`
3. `.claude-plugin/marketplace.json` `plugins[0].version`

세 값이 어긋나면 마켓 listing 과 실제 install 되는 코드 사이에 drift 가 생긴다. CI 단계에서 일치 검사를 추가할 것 (`ci.yml` 의 lint 단계에 jq 비교 step).

## 새 서브명령 추가 절차

1. `api-server/src/tool-definitions.ts` 에 도구 추가 (또는 기존 항목 확인) — `dispatch: 'local' | 'server'`
2. (필요 시) DB `feature_costs` 에 `is_active=true, is_public=true, type='tool'` 등록
3. `pnpm tsx api-server/scripts/generate-mcp-tools.ts` 로 SDK / mcp-server 카탈로그 재생성
4. (로컬 도구이면) SDK `sdk/src/local-dispatcher.ts` 에 case 추가
5. `cli/src/commands/<name>.ts` + `<name>.test.ts` 작성. cli `src/index.ts` 에 등록
6. cli 게이트 통과 (typecheck / eslint / prettier / vitest) 후 cli minor bump 및 **npm publish**
7. **마지막**으로 본 패키지의 `commands/wireweave.md` 표에 행 추가, `.claude-plugin/plugin.json` description / argument-hint 갱신, README §Slash command 표 갱신
8. 본 플러그인 patch bump (3개 매니페스트 동시 bump)

이 순서를 거꾸로 진행하면 단일 진실 공급원 위반 — 플러그인이 cli 없는 기능을 노출하거나, cli 와 플러그인 surface 가 drift 한다.

## 마켓 등록 / 배포 절차

본 플러그인은 npm 채널이 아니라 **GitHub repo source** 로 Claude Code 마켓에 등록된다. 사용자는 다음으로 install 한다:

```text
/plugin marketplace add wireweave/wireweave-plugin
/plugin install wireweave@wireweave
```

배포 (릴리스) 절차:

1. **사전 게이트 — cli 가 npm 에 publish 되어 있어야 한다.**
   ```bash
   npm view @wireweave/cli version   # 404 면 cli 부터 publish 필요
   ```
   cli 가 `link:../sdk` 등 로컬 protocol 을 dependencies 에 두고 있으면 publish 불가 — cli 패키지를 먼저 정리한다 (`cli/package.json` 의 `@wireweave/sdk` 를 published version `^x.y.z` 로 교체).
2. cli 가 의존하는 `@wireweave/sdk` 도 npm 에 publish 되어 있어야 한다. sdk 가 의존하는 `@wireweave/core`, `@wireweave/language-data`, `@wireweave/ux-rules` 도 마찬가지.
3. 본 패키지의 매니페스트 3중 버전 일치 확인 (`package.json`, `plugin.json`, `marketplace.json`).
4. `pnpm lint` + `pnpm format:check` 통과 확인 (현재 코드 0 줄이므로 typecheck/test 단계 없음).
5. (선택) `pnpm publint` + `pnpm packlint` — npm publish 도 함께 한다면.
6. `commands/wireweave.md` 표 ↔ cli 실제 서브명령 일치 확인:
   ```bash
   npx -y @wireweave/cli --help
   ```
7. GitHub release tag 생성 (`vX.Y.Z`). main 브랜치 push.
8. 사용자 environment 에서 install 검증:
   ```text
   /plugin marketplace add wireweave/wireweave-plugin
   /plugin install wireweave@wireweave
   /wireweave --help
   ```
9. (npm 채널도 사용한다면) `pnpm publish --access public --tag beta` (또는 release-it).

이 절차를 건너뛰면 사용자가 install 한 직후 `/wireweave <subcommand>` 가 `npx` 404 로 즉시 실패한다.

## 도구체인 (참조: `wireweave/.claude/rules/tooling.md` §"Knip / Publint / Packlint 적용")

| 도구                | 본 패키지 적용     | 비고                                                  |
| ------------------- | ------------------ | ----------------------------------------------------- |
| ESLint flat config  | ✓                  | markdown / json 만 검증 (코드 없음)                   |
| Prettier            | ✓                  | `.prettierrc.json` 표준                               |
| Knip                | —                  | entry 가 없음 (코드 없음)                             |
| Publint             | ✓ (npm publish 시) | npm publish 전 검증                                   |
| Packlint            | ✓ (npm publish 시) | files 화이트리스트 검증                               |
| lint-staged + Husky | ✓                  | `wireweave/.claude/rules/git-hooks.md` 의 3-hook 체인 |

CI (`ci.yml`) 는 `lint` + `format:check` + (npm publish 시) `publint` + `packlint` + 매니페스트 버전 일치 검사를 실행 (`wireweave/.claude/rules/ci.md` 의 표준 ci.yml 형식 따름, build/test 단계 없음).
