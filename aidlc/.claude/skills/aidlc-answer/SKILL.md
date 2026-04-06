---
name: aidlc-answer
description: AIDLC 워크플로우에서 생성된 질문 파일에 답변합니다. 프로젝트 컨텍스트와 베스트 프랙티스를 기반으로 [Answer] 태그에 답변을 작성합니다.
argument-hint: <질문 파일 경로>
disable-model-invocation: true
---

# AIDLC 질문 답변

질문 파일: $ARGUMENTS

## 실행 절차

1. 지정된 질문 파일을 읽음
2. 프로젝트 컨텍스트 로드:
   - `aidlc-docs/aidlc-state.md`
   - `aidlc-docs/inception/requirements/`
   - `aidlc-docs/inception/user-stories/`
   - `aidlc-docs/inception/application-design/`
   - 이전에 답변된 질문 파일들
3. 답변 우선순위:
   - 1순위: 프로젝트 산출물에 명시된 정보
   - 2순위: 업계 베스트 프랙티스
   - 3순위: 웹 리서치
4. `[Answer]:` 태그에 답변을 작성하고 파일 저장

## 규칙

- 한국어로 답변 (기술 용어는 영어 유지)
- 이전 답변과의 일관성 유지
- 불확실한 경우 명시적으로 표시
