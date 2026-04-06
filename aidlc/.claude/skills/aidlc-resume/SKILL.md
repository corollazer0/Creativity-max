---
name: aidlc-resume
description: 기존 AIDLC 세션을 재개합니다. aidlc-state.md를 읽고 중단된 곳에서 계속합니다.
disable-model-invocation: true
---

# AIDLC 세션 재개

## 실행 절차

1. `aidlc-docs/aidlc-state.md`를 읽어 현재 상태 파악
2. `.aidlc-rule-details/common/session-continuity.md`의 재개 절차를 따름
3. 이전 단계의 산출물을 자동 로드:
   - `inception/requirements/`, `inception/user-stories/`, `inception/application-design/`
   - `construction/{unit-name}/` 하위 설계 문서
4. 사용자에게 현재 상태와 재개 옵션 제시:
   - A) 중단된 곳에서 계속
   - B) 이전 단계 검토
5. 사용자 선택에 따라 워크플로우 재개

## 규칙

- 한국어로 응답 (기술 용어는 영어 유지)
- 재개 시 이전 산출물을 반드시 로드하여 컨텍스트 유지
- `audit.md`에 세션 재개를 기록
