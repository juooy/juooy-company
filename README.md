# 업무 도구 모음

회사 업무를 돕는 도구를 모으는 리포다. 지금은 생성형 AI 업무 자동화 흐름과 기획자용 도구를 GitHub Copilot(VS Code)에서 쓰는 Agent Skills와 프롬프트 파일로 담고 있다.

| 폴더 | 내용 |
|---|---|
| `skills/` | Agent Skills (`work-*`). 도구가 필요한 skill은 `scripts/`에 함께 둔다 |
| `prompts/` | 같은 지침의 VS Code 프롬프트 파일 (Agent Skills를 못 쓸 때) |
| `guides/` | 사용 안내 문서 — 기획자용: `guides/planner-guide.md` |

새 도구는 종류별 폴더로 추가하고 이 표와 `install.mjs`에 함께 반영한다.

## Agent Skills

| 이름 | 하는 일 |
|---|---|
| `work-doc-draft` | 문서 기획 가이드라인 → 확인 → 본문 |
| `work-video-report` | 영상 요약 텍스트 → 팀 업무 리포트 |
| `work-research-table` | 검색 질문 → 웹·학술 자료 → 출처 표 |
| `work-excel-formula` | 열 구조 설명 → 엑셀 수식 표 → 결과 인사이트 |
| `work-web-to-doc` | 웹 페이지 → 마크다운 → 양식 문서(→ Word) |
| `work-slides` | 논리 구조 → 슬라이드(Marp → PowerPoint) |
| `work-weekly-report` | 회의 메모 → 주간 보고서 |
| `work-prototype` | 화면설계서 → 화면 명세 표 → HTML/CSS/JS 클릭 시안 |
| `work-vue-inspect` | Vue 운영 페이지에서 고른 요소 → 구조·이상한 점·이유(추정)·개선안 |

## 설치

Node.js가 필요하다.

```
git clone https://github.com/juooy/juooy-company
cd juooy-company
node install.mjs
```

- Agent Skills: `<홈>/.copilot/skills/work-*`
- 프롬프트 파일: VS Code 사용자 프롬프트 폴더(`work-*.prompt.md`)
  - Windows `%APPDATA%\Code\User\prompts`
  - macOS `<홈>/Library/Application Support/Code/User/prompts`
  - Linux `<홈>/.config/Code/User/prompts`

설치 대상의 `work-*` 항목만 덮어쓴다. 다른 skill·프롬프트 파일은 건드리지 않는다.
하나만 설치하려면 `node install.mjs --skills-only` 또는 `--prompts-only`.

## 갱신

```
git pull
node install.mjs
```

## 쓰는 법

Copilot Chat을 agent 모드로 두고 `/work-weekly-report` 처럼 이름 뒤에 자료를 붙여 보낸다.

- Agent Skills가 켜져 있으면 skill로 동작한다.
- Agent Skills를 쓸 수 없는 환경이면 같은 이름의 프롬프트 파일(`/work-…`)이 같은 지침으로 동작한다.
  프롬프트 파일은 VS Code의 Local 세션에서만 동작하고, VS Code 문서상 Local 세션은 2027년 2월 제거 예정이다. 그 뒤에는 Agent Skills만 쓴다.
- `/` 메뉴에 프롬프트 파일이 안 보이면 설치 폴더가 VS Code 프로필 폴더와 다른 것이다. 명령 팔레트의 "Chat: New Prompt File"로 사용자 프롬프트를 하나 만들어 위치를 확인하고, 그 폴더에 `prompts/` 안의 파일을 복사한다.

Word·PowerPoint 변환에는 각각 Pandoc(https://pandoc.org/installing.html), Marp CLI(`npx @marp-team/marp-cli`)가 쓰인다.

`work-web-to-doc`은 skill 안의 `scripts/web2md.mjs`(Node.js, Readability + Turndown)로 웹 페이지 본문을 이 컴퓨터에서 마크다운으로 바꾼다. 페이지를 외부 변환 서비스로 보내지 않는다. `install.mjs`가 그 폴더에서 `npm ci`를 실행한다(npm 레지스트리 접속 필요). 직접 쓸 때:

```
node <skills 폴더>/work-web-to-doc/scripts/web2md.mjs <URL 또는 저장한 파일.html> -o page.md
```

## 규칙

- 공개 리포다. 회사명·고객·동료·내부 자료를 이 리포에 쓰지 않는다. 이슈·PR도 마찬가지.
- 업무 기기에서는 pull만 한다. 수정은 원본에서 하고 다시 내보낸다.
- 이 리포의 파일은 생성물이다. 직접 고치지 않는다.
