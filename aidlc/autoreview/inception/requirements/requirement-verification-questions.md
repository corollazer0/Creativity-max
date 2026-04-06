# AutoReview — Requirements Verification Questions

AutoReview 기능의 요구사항을 명확히 하기 위한 질문입니다.
각 질문의 `[Answer]:` 태그 뒤에 선택지 알파벳을 입력해주세요.

---

## Question 1
AutoReview가 트리거되는 GitLab MR 이벤트 범위는 어떻게 할까요?

A) MR 생성 시에만 (opened)
B) MR 생성 + 업데이트(새 커밋 push) 시
C) MR 생성 + 업데이트 + Draft 해제 시
D) 모든 MR 이벤트 (opened, updated, merged, closed 등)
E) Other (please describe after [Answer]: tag below)

[Answer]: E, MR 생성 및 해당 gitlab에서, AI-REVIEW-REQ 라벨이 추가되는 MR에 대하여만 해당. 이 라벨 기준은 각 업무 gitlab에서 결정

---

## Question 2
AI 리뷰 결과를 GitLab MR에 코멘트로 작성할 때 방식은?

A) MR 전체에 대한 단일 Note (요약 코멘트 1개)
B) 파일별/라인별 Inline Discussion (코드 라인에 직접 코멘트)
C) 요약 Note 1개 + 주요 이슈는 Inline Discussion으로 병행
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 3
리뷰 데이터 대시보드에서 제공할 핵심 뷰는 어떤 것들이 필요할까요? (복수 선택 가능, 쉼표로 구분)

A) 리뷰 이력 목록 (MR별 리뷰 결과 리스트)
B) 통계 대시보드 (기간별 리뷰 건수, 이슈 유형 분포, 팀/개인별 통계)
C) 리뷰 상세 조회 (특정 MR의 AI 리뷰 내용 + 원본 코드 diff)
D) 검색 기능 (리뷰 내용, 파일명, 작성자 등으로 검색)
E) All of the above (A~D 전부)
F) Other (please describe after [Answer]: tag below)

[Answer]: E

---

## Question 4
아리톡 알림의 상세 수준은?

A) 간단 알림 (MR 제목 + 리뷰 완료 여부 + 링크)
B) 요약 알림 (MR 제목 + 주요 이슈 개수/심각도 + 링크)
C) 상세 알림 (MR 제목 + 이슈 목록 요약 + 심각도별 분류 + 링크)
D) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question 5
AI 리뷰 분석 항목의 범위는? (복수 선택 가능, 쉼표로 구분)

A) 코딩 컨벤션 위반 (네이밍, 포맷팅, 스타일)
B) 잠재적 버그/에러 패턴
C) 보안 취약점 (SQL Injection, XSS 등)
D) 성능 이슈 (N+1 쿼리, 불필요한 루프 등)
E) All of the above (A~D 전부)
F) Other (please describe after [Answer]: tag below)

[Answer]: E

---

## Question 6
사내 코딩 컨벤션 가이드는 현재 어떤 형태로 존재하나요? (RAG 없이 초기 구현 시 프롬프트에 주입할 방식 결정에 필요)

A) Markdown/문서 파일로 정리되어 있음 (프롬프트에 직접 주입 가능)
B) Confluence/Wiki 등에 산재되어 있음 (수동 정리 필요)
C) 아직 정리된 문서가 없음 (일반적인 best practice로 시작)
D) Linter/Formatter 설정 파일로만 존재 (ESLint, Checkstyle 등)
E) Other (please describe after [Answer]: tag below)

[Answer]: E, 마크다운 정도만 준비된 업무도있고 아예 없는 업무도 있음.

---

## Question 7
GitLab 연동 시 인증 방식은?

A) Project Access Token (프로젝트별 토큰)
B) Group Access Token (그룹 단위 토큰)
C) 관리자가 플랫폼 설정에서 단일 토큰 등록 (전체 프로젝트 대상)
D) 프로젝트별로 개별 토큰 등록 (AutoReview 설정 화면에서)
E) Other (please describe after [Answer]: tag below)

[Answer]: E, 추천해주세요. 제가 생각한건, gitlab project에 ai-review-bot 계정 권한을 주고 권한이 적절한 API KEY를 발급하려고했음.

---

## Question 8
리뷰 처리 방식은?

A) 동기 처리 (Webhook 수신 → 즉시 처리 → 응답)
B) 비동기 처리 (Webhook 수신 → 큐에 적재 → 백그라운드 처리)
C) 비동기 처리 + 재시도 로직 (실패 시 자동 재시도)
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 9
AutoReview 기능의 대상 프로그래밍 언어 범위는?

A) Java만 (현재 팀 주력 언어)
B) Java + Python
C) Java + Python + TypeScript/JavaScript
D) 언어 무관 (LLM이 지원하는 모든 언어)
E) Other (please describe after [Answer]: tag below)

[Answer]: D

---

## Question 10
휴먼 리뷰어의 AI 리뷰 피드백 기능은 Phase 1에 포함할까요?

A) 포함 — AI 리뷰 결과에 동의/수정/반려 피드백 기능
B) 미포함 — Phase 1에서는 AI 리뷰 결과 조회만, 피드백은 Phase 2
C) 간단한 형태만 — 리뷰 결과에 👍/👎 정도만
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 11
AutoReview 활성화/비활성화 단위는?

A) 플랫폼 전체 ON/OFF (관리자 설정)
B) GitLab 프로젝트별 ON/OFF
C) GitLab 프로젝트별 ON/OFF + 브랜치 패턴 필터 (예: main, develop만)
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 12
플랫폼 내 실시간 알림(SSE/WebSocket) 구현 범위는?

A) 기존 ai-driven-hub의 SSE 인프라 활용 (SseProxyService 확장)
B) 별도 WebSocket 채널 신규 구축
C) Phase 1에서는 플랫폼 내 알림 없이 아리톡 + GitLab 알림만
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question: Security Extensions
AutoReview 프로젝트에 security extension rules를 적용할까요?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)
B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)
C) Other (please describe after [Answer]: tag below)

[Answer]: B

---
