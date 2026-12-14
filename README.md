# 업무 도구 모음

회사 업무를 돕는 도구를 모으는 리포다. 지금은 생성형 AI 업무 자동화 흐름과 기획자용 도구를 GitHub Copilot(VS Code)에서 쓰는 Agent Skills와 프롬프트 파일, Claude 채팅(웹·앱)에 올리는 skill로 담고 있다.

| 폴더 | 내용 |
|---|---|
| `skills/` | Agent Skills (`work-*`). 도구가 필요한 skill은 `scripts/`에 함께 둔다 |
| `prompts/` | 같은 지침의 VS Code 프롬프트 파일 (Agent Skills를 못 쓸 때) |
| `claude/` | 같은 skill의 Claude 채팅 업로드용 사본 |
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

## Claude 채팅에서 쓰기 (개인 계정)

Claude 채팅은 skill을 ZIP으로 하나씩 올린다. 메뉴 이름은 Claude 화면 개편에 따라 다를 수 있다. 처음 한 번:

1. Claude 채팅 설정 → 기능(Capabilities)에서 **코드 실행 및 파일 생성**을 켠다. 꺼져 있으면 skill이 동작하지 않는다.
2. ZIP을 만든다.
   - Node.js가 있으면 리포 폴더에서 `node install.mjs --claude-zip`. `claude-zip/` 폴더에 `work-*.zip` 9개가 생긴다.
   - Node.js가 없으면 GitHub에서 리포를 ZIP으로 내려받아 풀고, `claude/` 안의 `work-*` 폴더를 하나씩 압축한다(폴더 우클릭 → 압축). ZIP 안 맨 위가 `work-…` 폴더여야 한다.
3. 설정 → 기능 → Skills에서 skill 업로드로 ZIP을 하나씩 올리고 켠다.

갱신: `git pull` 후 `node install.mjs --claude-zip`, 바뀐 skill의 ZIP을 다시 올린다. 같은 이름 skill이 이미 있으면 기존 것을 지운 뒤 올린다.

쓰는 법: `/` 없이 "이 화면설계서로 프로토타입 만들어줘"처럼 요청하면 맞는 skill을 고른다. 확실히 하려면 "work-prototype으로"처럼 이름을 적는다.
프로토타입은 채팅 오른쪽 결과물 창에서 먼저 확인하고, 파일로 받은 `prototype.html`을 그대로 공유한다. 다운로드 메뉴가 없으면 내용을 복사해 `prototype.html`로 저장한다.

Word·PowerPoint 변환에는 각각 Pandoc(https://pandoc.org/installing.html), Marp CLI(`npx @marp-team/marp-cli`)가 쓰인다.

`work-web-to-doc`은 skill 안의 `scripts/web2md.mjs`(Node.js, Readability + Turndown)로 웹 페이지 본문을 이 컴퓨터에서 마크다운으로 바꾼다. 페이지를 외부 변환 서비스로 보내지 않는다. `install.mjs`가 그 폴더에서 `npm ci`를 실행한다(npm 레지스트리 접속 필요). 직접 쓸 때:

```
node <skills 폴더>/work-web-to-doc/scripts/web2md.mjs <URL 또는 저장한 파일.html> -o page.md
```

## 규칙

- 공개 리포다. 회사명·고객·동료·내부 자료를 이 리포에 쓰지 않는다. 이슈·PR도 마찬가지.
- 업무 기기에서는 pull만 한다. 수정은 원본에서 하고 다시 내보낸다.
- 이 리포의 파일은 생성물이다. 직접 고치지 않는다.
