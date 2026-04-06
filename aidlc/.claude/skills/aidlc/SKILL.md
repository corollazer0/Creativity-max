---
name: aidlc
description: AIDLC 워크플로우를 시작합니다. 소프트웨어 개발 요청을 Inception → Construction → Operations 3단계 프로세스로 수행합니다. 소프트웨어 개발, 기능 추가, 시스템 설계 요청 시 사용합니다.
argument-hint: <개발 요청 내용>
disable-model-invocation: true
---

# AIDLC 워크플로우 시작

사용자 요청: $ARGUMENTS

## 실행 절차

1. `.aidlc-rule-details/common/welcome-message.md`를 읽고 사용자에게 표시
2. `.aidlc-rule-details/common/process-overview.md` 로드
3. `.aidlc-rule-details/common/session-continuity.md` 로드
4. `.aidlc-rule-details/common/content-validation.md` 로드
5. `.aidlc-rule-details/common/question-format-guide.md` 로드
6. `extensions/` 디렉토리에서 `*.opt-in.md` 파일만 로드
7. Workspace Detection 실행 (`.aidlc-rule-details/inception/workspace-detection.md`)
8. 워크플로우를 순서대로 진행 — 각 단계마다 사용자 승인 필수

## 규칙

- 한국어로 응답 (기술 용어는 영어 유지)
- 모든 단계에서 사용자 승인 없이 다음 단계로 진행하지 않음
- 모든 사용자 입력과 AI 응답을 `aidlc-docs/audit.md`에 기록
- 사용자 입력은 원문 그대로 기록 (요약 금지)
- 질문은 객관식 형식(A/B/C/D/E)으로 `.md` 파일에 작성
- 애플리케이션 코드는 워크스페이스 루트에, 문서는 `aidlc-docs/`에만 생성
