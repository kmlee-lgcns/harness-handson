#!/usr/bin/env bash
# PreToolUse(Write|Edit) 훅: .ts/.tsx 파일을 생성·수정하기 전에 .claude/rules/tdd.md TDD 규칙을 리마인드한다.
input="$(cat)"

file_path=$(printf '%s' "$input" | grep -o '"file_path"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed -E 's/.*"file_path"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/')

case "$file_path" in
  *.ts|*.tsx)
    message="TDD 리마인더(.claude/rules/tdd.md): 이 .ts/.tsx 변경을 진행하기 전에 스스로 점검하라. (1) 이 코드가 비즈니스 로직/API 핸들러/유틸 함수/버그 수정처럼 TDD 적용 대상인가, 아니면 타입 정의/설정/순수 마크업처럼 예외 대상인가. (2) 적용 대상이라면 실패하는 테스트(RED)를 먼저 작성하고 실행해서 실패를 확인했는가, 혹시 프로덕션 코드부터 작성하려는 것은 아닌가. (3) 이미 테스트 없이 프로덕션 코드를 작성했다면 규칙에 따라 그 코드를 삭제하고 RED부터 다시 시작해야 한다. (4) 지금이 GREEN 단계라면 테스트를 통과시키는 최소한의 코드만 작성하고 있는가(YAGNI). (5) 지금이 REFACTOR 단계라면 새로운 동작을 추가하지 않고 있는가."
    printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"%s"}}\n' "$message"
    ;;
esac

exit 0
