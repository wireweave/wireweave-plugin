# thin-shell — `@wireweave/wireweave-plugin` 패키지 룰

본 패키지는 Claude Code 플러그인 마켓용 thin shell. 로직 0 줄.

공개 CLI에 위임하는 명령만 안내한다. 실행 결과와 지원 범위는 실제 호출한 CLI 버전으로 확인한다.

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
- 도구 분류 (`local` / `server`) — 호출한 CLI와 SDK가 판정한다.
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

1. 대상 CLI 버전의 도움말과 [공개 워크스페이스](https://github.com/wireweave/wireweave)의 같은 판본 `packages/cli`를 대조한다. 지원되지 않는 명령은 노출하지 않는다.
2. 지원하는 명령만 슬래시 명령 본문과 인자 안내, README에 맞춘다. 플러그인 변경을 위해 다른 서비스의 데이터나 카탈로그를 변경하지 않는다.
3. 직접 호출과 플러그인 경유 호출에서 같은 인자의 결과와 잘못된 입력의 오류를 비교한다. 확인한 CLI와 플러그인 버전을 함께 기록한다.

## 마켓 등록 / 배포 절차

본 플러그인은 npm 채널이 아니라 **GitHub repo source** 로 Claude Code 마켓에 등록된다. 사용자는 다음으로 install 한다:

```text
/plugin marketplace add wireweave/wireweave-plugin
/plugin install wireweave@wireweave
```

별도로 릴리스가 승인된 경우에만 다음 절차를 적용한다.

1. **사전 게이트 — cli 가 npm 에 publish 되어 있어야 한다.**
   ```bash
   npm view @wireweave/cli version   # 404 면 cli 부터 publish 필요
   ```
   설치할 수 없으면 호환성 검증을 보류하고 대상 버전을 기록한다.
2. cli 가 의존하는 `@wireweave/sdk` 도 npm 에 publish 되어 있어야 한다. sdk 가 의존하는 `@wireweave/core`, `@wireweave/language-data`, `@wireweave/ux-rules` 도 마찬가지.
3. 본 패키지의 매니페스트 3중 버전 일치 확인 (`package.json`, `plugin.json`, `marketplace.json`).
4. `pnpm lint` + `pnpm format:check` 통과 확인 (현재 코드 0 줄이므로 typecheck/test 단계 없음).
5. CI와 동일하게 `pnpm publint`와 `pnpm packlint`를 확인한다.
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

## 도구체인

[CI](../../.github/workflows/ci.yml)는 lint, 포맷, 패키지 검사와 매니페스트 버전·이름 일치를 확인한다. 로컬 훅은 `.husky/`와 `package.json`의 `lint-staged`를 따른다. 이 검사만으로 설치 후 CLI 실행이 검증되지는 않는다.
