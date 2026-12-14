# 기획자 안내 — 프로토타입 · Vue 페이지 분석

VS Code의 GitHub Copilot Chat 또는 Claude 채팅(웹·앱)에서 쓰는 skill 두 가지 사용법이다.

## 준비 (처음 한 번)

1. VS Code와 GitHub Copilot을 설치하고 로그인한다.
2. Node.js(LTS)를 설치한다.
3. 터미널에서:
   ```
   git clone https://github.com/juooy/juooy-company
   cd juooy-company
   node install.mjs
   ```
4. VS Code를 다시 연다. Copilot Chat을 agent 모드로 두고 `/`를 입력해 `work-prototype`, `work-vue-inspect`가 보이는지 확인한다.

갱신은 `git pull` 후 `node install.mjs`를 다시 실행한다.

Claude 채팅에서 쓰려면 README의 「Claude 채팅에서 쓰기」대로 `work-prototype.zip`, `work-vue-inspect.zip`을 올린다.
Claude 채팅에서는 `/` 대신 요청 문장으로 부른다(예: "work-prototype으로 이 화면설계서 시안 만들어줘").

## 1. 프로토타입 만들기 — `/work-prototype`

화면설계서 수준의 문서로 브라우저에서 바로 열리는 클릭 시안을 만든다.

1. VS Code에서 작업 폴더를 연다(빈 폴더도 된다).
2. Copilot Chat에 `/work-prototype`을 입력하고 기획 내용을 붙여 넣는다. 와이어프레임 이미지가 있으면 첨부한다.
   적어 두면 좋은 것: 화면 목록, 화면별 요소와 동작, 보여줄 상태(빈 목록·오류·로딩), 대상 기기(모바일·PC).
3. Copilot이 **화면 명세 표**를 먼저 보여준다. `[미정]` 항목을 채우거나 고칠 점을 말한다.
4. "좋아"라고 하면 `prototype/` 폴더가 만들어진다.
5. `prototype/index.html`을 더블클릭해 브라우저로 연다.
   - 화면 오른쪽 아래 상태 패널, 또는 주소 끝 `?state=empty` 같은 방식으로 상태를 바꿔 본다.
   - 개발자 도구(F12)의 기기 모드로 모바일 폭을 확인한다.
6. 수정은 "tour-list 화면의 카드에 별점 추가해줘"처럼 화면 이름을 붙여 요청한다.

**Claude 채팅에서는** 폴더 대신 파일 하나(`prototype.html`)로 만든다.

1. 기획 내용을 붙여 넣고(이미지 첨부 가능) "프로토타입 만들어줘"라고 한다.
2. 화면 명세 표를 확인하고 "좋아"라고 한다.
3. 오른쪽 결과물 창에서 시안을 확인한다. 화면 목록의 링크로 화면을 옮기고, 오른쪽 아래 패널로 상태(빈 목록·오류 등)와 모바일·PC 폭을 바꿔 본다.
4. 결과물 창의 다운로드로 `prototype.html`과 `spec.md`를 받는다(다운로드 메뉴가 없으면 내용을 복사해 같은 이름으로 저장). `prototype.html`은 더블클릭하면 브라우저에서 같은 화면이 열리므로 그대로 메일·메신저로 공유한다.

결과물은 회의·검토용 시안이다. 실제 개발은 별도로 진행한다.
샘플 데이터는 가짜 값이다. 실제 고객·직원 정보를 넣지 않는다.

## 2. 운영 중인 Vue 페이지 분석 — `/work-vue-inspect`

화면의 한 부분을 골라 "왜 이렇게 만들어졌는지, 무엇이 이상한지, 어떻게 고치면 좋을지"를 분석한다. 소스 코드 없이 배포된 화면만으로 분석하므로, 개발 이유는 **추정**으로 나온다.

### 처음 한 번 — 스니펫 저장

1. Chrome에서 아무 페이지나 열고 F12로 개발자 도구를 연다.
2. Sources 탭 → 왼쪽 `>>`에서 Snippets → New snippet.
3. 설치된 skill 폴더의 `snippets/inspect-element.js` 내용을 전부 복사해 붙여 넣는다.
   - 위치: 사용자 홈 아래 `.copilot/skills/work-vue-inspect/snippets/inspect-element.js`
   - Claude 채팅: 채팅에 "work-vue-inspect 스니펫 보여줘"라고 하면 내용을 보여 준다. 또는 내려받은 리포의 `claude/work-vue-inspect/snippets/inspect-element.js`.
   - 붙여넣기가 막히면 Console 탭에 `allow pasting`을 입력하고 Enter 후 다시 붙여 넣는다.
4. 이름을 `inspect-element`로 바꾸고 Ctrl+S(Mac: Cmd+S)로 저장한다.

### 분석할 때마다

1. 분석할 페이지를 연다. F12.
2. Ctrl+Shift+C(Mac: Cmd+Shift+C)를 누르고 화면에서 궁금한 부분을 클릭한다. Elements 탭에 그 요소가 선택된다.
3. Sources → Snippets → `inspect-element`를 고르고 Ctrl+Enter(Mac: Cmd+Enter).
   Elements 탭을 떠나기 싫으면 Ctrl+P(Mac: Cmd+P)를 누르고 `!inspect-element`를 입력해 실행해도 된다.
   Console에 "클립보드에 복사했습니다"가 나오면 된다. "직접 복사" 안내가 나오면 Console에 출력된 내용을 복사한다.
4. Copilot Chat에 `/work-vue-inspect`를 입력하고 붙여 넣는다(Claude 채팅은 그냥 붙여 넣고 "분석해줘"). 궁금한 점을 한 줄 덧붙이면 더 정확하다.
   예: "모바일에서 이 버튼 글자가 잘리는 이유가 궁금해"

### 알아 둘 것

- 스니펫은 페이지를 바꾸지 않고 정보만 읽는다.
- 페이지 주소는 경로까지만 복사하고, 주소 뒤에 붙은 값(`?id=…`)은 이름만 남긴다.
- 이메일·전화번호·6자리 이상 숫자는 `***`로 가려서 복사한다. 그래도 고객 정보가 보이는 화면이라면 붙여 넣기 전에 내용을 한 번 훑어본다.
- Vue 3 운영 사이트에서도 컴포넌트(화면 조각) 이름을 찾아낸다. 다만 사이트가 이름을 지운 채 배포했다면 `vue.components`가 비어 있고, 이때는 클래스 이름 등으로 추정한다. Vue 2 사이트는 아직 확인하지 않았다.
- 다른 도메인에서 불러온 스타일시트는 읽을 수 없어 분석에서 빠질 수 있다(`unreadableSheets` 수로 표시).
- 같은 요소를 모바일 폭에서 다시 뽑아 "비교해줘"라고 하면 차이를 정리해 준다.
