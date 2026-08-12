---
name: create-pr
description: 현재 브랜치의 커밋된 변경사항을 분석해서 GitHub PR을 생성하는 스킬. git status/log/diff로 base 브랜치 대비 변경 내역을 확인하고, 영어(references/pr_template_en.md) 또는 한국어(references/pr_template_ko.md) PR 템플릿 중 하나를 골라 제목과 본문을 채운 뒤 사용자 승인을 받고, 승인 후 실제 push와 `gh pr create` 실행은 대화 컨텍스트를 그대로 상속하는 subagent_type: "fork" 서브에이전트에 위임해서 처리한다. 사용자가 "PR 만들어줘", "PR 올려줘", "풀리퀘 생성해줘", "PR 열어줘", "이 브랜치 PR로 올려줘", "create a PR", "open a pull request", "push this and make a PR"처럼 말하거나 작업을 마무리하며 GitHub에 PR을 만들고 싶어할 때 반드시 이 스킬을 사용한다. 단순히 로컬에 커밋만 남기고 싶은 요청에는 사용하지 않는다 — 그 경우는 commit 스킬을 사용한다.
context: fork
---

# PR 생성

현재 브랜치의 커밋된 변경사항을 분석해서 GitHub PR을 생성한다. Base 브랜치 대비 diff와 커밋 이력을 확인하고, 영어/한국어 PR 템플릿 중 하나를 선택해 제목과 본문을 채운 뒤 사용자 승인을 받는다. 승인 후 실제 push와 `gh pr create` 실행은 대화 컨텍스트를 그대로 상속하는 `fork` 서브에이전트에 위임해서, 이미 끝난 분석을 다시 반복하지 않고 곧바로 실행만 하게 한다.

## 절차

### 1. 변경사항 파악

- `git status`로 현재 브랜치와 uncommitted 변경 여부를 확인한다.
- `git rev-parse --abbrev-ref HEAD`로 현재 브랜치명을, base 브랜치(보통 `main`/`master`, 불확실하면 `git symbolic-ref refs/remotes/origin/HEAD` 등으로 확인)를 파악한다.
- `git log <base>..HEAD --oneline`과 `git diff <base>...HEAD`로 base 브랜치 이후 이 브랜치에만 있는 커밋과 변경 내용을 전부 읽는다. 최근 커밋 하나만 보지 않는다 — PR에는 브랜치 전체 변경이 들어간다.
- 현재 브랜치가 원격에 upstream이 설정되어 있는지, 있다면 최신 상태인지 확인한다(push 필요 여부 판단용).
- **uncommitted 변경사항이 있으면** 먼저 사용자에게 알린다. PR은 커밋된 내용만 반영하므로, 커밋할지(`commit` 스킬 사용 제안) 아니면 그대로 두고 진행할지 확인한다.
- git 저장소가 아니거나, base 브랜치 대비 커밋이 하나도 없으면 그 사실을 알리고 종료한다.

### 2. 템플릿 언어 선택

`references/pr_template_ko.md`(한국어)와 `references/pr_template_en.md`(영어) 중 하나를 고른다. 우선순위:

1. 사용자가 명시적으로 언어를 지정했다면 그것을 따른다.
2. 지정이 없다면 현재 세션에서 사용자와 대화하는 언어를 따른다.
3. 그래도 애매하면 `gh pr list --state all --limit 5`로 이 저장소의 기존 PR 본문 언어 관례를 확인해서 맞춘다.

### 3. 제목/본문 초안 작성

- 고른 템플릿 파일을 읽고, 1단계에서 파악한 커밋/diff 내용으로 각 섹션을 채운다. 채울 내용이 없는 섹션(예: "변경 사항"이 요약과 중복되면)은 통째로 생략해도 된다.
- 템플릿의 HTML 주석(`<!-- ... -->`)은 작성 가이드일 뿐이므로 최종 본문에는 남기지 않는다.
- PR 제목은 70자 이내로 짧게, 본문에 상세 내용을 담는다.
- Test plan/테스트 계획 섹션은 실제로 무엇을 어떻게 검증했는지(실행한 커맨드, 수동 확인 항목)를 근거로 채운다. 확인하지 않은 항목을 지어내지 않는다.

### 4. 사용자 승인

push와 PR 생성은 원격 저장소와 다른 사람에게 보이는 상태를 바꾸는 작업이다. **실행 전에 반드시** 다음을 사용자에게 보여주고 승인을 받는다:

- 대상 base 브랜치와 현재 브랜치
- push가 필요한지 여부
- 작성한 PR 제목 전체
- 작성한 PR 본문 전체

승인 없이 다음 단계로 넘어가지 않는다.

### 5. 실행은 fork 서브에이전트에 위임

승인을 받으면 실제 실행(필요 시 `git push -u`, 그리고 `gh pr create`)은 직접 하지 말고 **Agent 툴을 `subagent_type: "fork"`로 호출**해서 서브에이전트에게 맡긴다.

**왜 `fork`인가:** 다른 subagent_type(`general-purpose`, `Explore` 등)은 대화 기록이 없는 새 에이전트로 시작하기 때문에 diff·커밋 이력·승인된 제목/본문을 프롬프트에 전부 다시 옮겨 적어야 한다. `fork`는 지금까지의 대화 컨텍스트를 그대로 상속받는 특수 타입이라 이미 끝난 분석과 사용자 승인을 다시 설명할 필요 없이 곧바로 실행만 시키면 된다. 실행 결과(PR URL)는 이 자리에서 바로 사용자에게 보고해야 하므로 `run_in_background: false`로 호출해서 완료를 기다린다.

호출 예시:

```
Agent({
  description: "PR 생성 실행",
  subagent_type: "fork",
  run_in_background: false,
  prompt: "방금 승인받은 내용대로 PR을 생성해줘. 분석은 이미 끝났으니 다시 하지 말고 다음만 실행해:\n" +
          "1. 현재 브랜치(<branch>)에 upstream이 없으면 `git push -u origin <branch>` 실행. 이미 최신이면 스킵.\n" +
          "2. `gh pr create --title \"<승인된 제목>\" --body \"$(cat <<'EOF'\n<승인된 본문 전체>\nEOF\n)\"` 실행.\n" +
          "3. `<base>` 브랜치로 직접 push하거나 --force를 쓰지 마라. 승인된 제목/본문 외의 내용을 추가하거나 바꾸지 마라.\n" +
          "4. 결과로 생성된 PR URL만 응답으로 반환해."
})
```

`<branch>`, `<base>`, `<승인된 제목>`, `<승인된 본문 전체>`는 실제 값으로 채워서 호출한다.

### 6. 결과 보고

fork 서브에이전트가 반환한 PR URL을 사용자에게 전달한다. 실패했다면(예: `gh` 미인증, 권한 없음) 에러 내용을 그대로 보여주고, 필요한 조치(예: `gh auth login`)를 안내한다.

## 지켜야 할 것

- push, `gh pr create` 등 원격/공유 상태에 영향을 주는 작업은 4단계의 승인 없이 절대 실행하지 않는다. fork 서브에이전트 프롬프트에도 이 경계를 명시해서, 서브에이전트가 스스로 판단해 추가 작업을 벌이지 않게 한다.
- base 브랜치(`main`/`master` 등)로 직접 push하지 않는다. 현재 브랜치가 base와 같다면 사용자에게 알리고 새 브랜치를 만들지 확인한다.
- `--force` push, 기존 PR 강제 갱신/재작성은 사용자가 명시적으로 요청하지 않는 한 하지 않는다.
- 두 템플릿 파일(`references/pr_template_ko.md`, `references/pr_template_en.md`) 자체를 요청 없이 수정하지 않는다. 채워 넣은 결과는 항상 별도의 PR 본문 문자열로 다루고, 템플릿 원본은 그대로 둔다.
- 이미 같은 브랜치로 열려 있는 PR이 있는지(`gh pr view` 등) 확인하지 않은 채 새 PR을 만들지 않는다. 이미 있다면 새로 만들지 말고 사용자에게 알린다.

## 예시

**상황**: `feature/prompt-limit` 브랜치에 커밋 2개, base는 `master`. 사용자가 한국어로 "이거 PR 올려줘"라고 요청.

**진행**:
1. `git log master..HEAD --oneline`, `git diff master...HEAD`로 두 커밋의 전체 변경 확인.
2. 명시적 언어 지정 없음 → 대화 언어(한국어) → `references/pr_template_ko.md` 선택.
3. 요약/변경 사항/테스트 계획을 채운 초안 작성.
4. 사용자에게 "master ← feature/prompt-limit, push 필요함, 제목: '...', 본문: (전체)"을 보여주고 승인 요청.
5. 승인 후 `subagent_type: "fork"`, `run_in_background: false`로 Agent 호출 → push + `gh pr create` 실행.
6. 반환된 PR URL을 사용자에게 전달.
