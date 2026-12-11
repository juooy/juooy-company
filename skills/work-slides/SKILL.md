---
name: work-slides
description: "자료나 주제로 발표 논리 구조를 먼저 잡고, 확인받은 뒤 슬라이드(PowerPoint)로 만든다."
disable-model-invocation: true
---

# 발표 슬라이드 만들기

`/work-slides` 뒤에 주제나 자료가 붙어 오면 이 지침대로 처리한다.

## 입력 확인

아래가 없으면 먼저 묻는다.

- 발표 목적과 듣는 사람
- 장수(또는 발표 시간)
- 내용 자료 (없으면 주제만으로 구조를 잡되, 사실·수치는 `[확인 필요]`로 둔다)
- 원하는 결과물 예시나 디자인 요청이 있으면 함께 받는다.

## 단계

1. **논리 구조를 먼저 잡는다.** 장마다 제목과 핵심 메시지 한 줄을 표로 보여준다.
2. 확인을 받은 뒤 슬라이드를 만든다.
   - PowerPoint 파일을 만드는 skill을 쓸 수 있으면 확정된 구조를 그쪽에 넘긴다.
   - 없으면 Marp 마크다운으로 만든다 (아래 형식). 파일을 `deck.md`로 저장하고 실행한다:
     `npx @marp-team/marp-cli@latest deck.md --pptx` (PDF는 `--pdf`)
     Node.js가 없으면 VS Code 확장 "Marp for VS Code"에서 내보내기 하도록 안내한다.
     Marp의 PowerPoint 결과는 슬라이드가 이미지로 들어가 글자를 고칠 수 없다는 점을 알린다.
3. 수정 요청을 받으면 해당 장만 고친다.

## 출력 형식

Marp 마크다운:

```markdown
---
marp: true
theme: default
paginate: true
size: 16:9
---

# 첫 장 제목

---

## 둘째 장 제목

- 핵심 내용
```

- 맨 위 머리말: `marp: true`(슬라이드로 변환), `theme`(디자인), `paginate`(쪽 번호), `size`(비율)
- `---` 한 줄이 슬라이드 구분이다.
- 한 장에 글머리 5개 이하.

## 금지

- 자료에 없는 사실·수치를 만들지 않는다.
- 구조 확인 전에 슬라이드를 만들지 않는다.
