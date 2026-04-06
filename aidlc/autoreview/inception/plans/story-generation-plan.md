# AutoReview — Story Generation Plan

## Story Development Methodology

### Plan Checklist
- [x] 1. 페르소나 정의
- [x] 2. Epic 구조 설계
- [x] 3. User Stories 작성 (Epic별)
- [x] 4. Acceptance Criteria 작성
- [x] 5. Story 간 의존성 매핑

### Story Breakdown Approach
Feature-Based + Persona-Based 하이브리드 방식:
- Epic 단위는 기능 영역(Feature)으로 구분
- 각 Story는 특정 페르소나 관점에서 작성

### Proposed Epic Structure
| Epic | 기능 영역 | 예상 Story 수 |
|---|---|---|
| Epic-AR-01 | AutoReview 설정 관리 | 3~4 |
| Epic-AR-02 | Webhook 수신 및 AI 리뷰 파이프라인 | 4~5 |
| Epic-AR-03 | 리뷰 데이터 대시보드 | 4~5 |
| Epic-AR-04 | 알림 시스템 | 2~3 |

---

## Clarifying Questions

아래 질문에 답변해주세요.

### Question 1
기존 ai-driven-hub의 페르소나(이개발-IT USER, 김관리-ADMIN 등)를 AutoReview에도 재사용할까요?

A) 재사용 — 기존 페르소나에 AutoReview 역할 추가
B) 별도 정의 — AutoReview 전용 페르소나 새로 생성
C) 재사용 + 확장 — 기존 페르소나 기반으로 AutoReview 특화 속성 추가
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — 기존 플랫폼에 통합하는 기능이므로 이개발(개발자), 김관리(ADMIN) 페르소나를 그대로 재사용하는 것이 일관성 있음. 별도 속성이 필요할 만큼 역할이 다르지 않음.

[Answer]: A

### Question 2
AutoReview 설정(프로젝트 등록, 토큰 관리 등)은 누가 할 수 있어야 하나요?

A) ADMIN만 가능
B) ADMIN + 프로젝트 PM
C) 모든 사용자 (자기 프로젝트에 한해)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — GitLab 봇 토큰은 보안 민감 정보이고, Webhook Secret도 관리 필요. ADMIN이 중앙에서 관리하는 것이 안전. 프로젝트별 ON/OFF나 브랜치 필터 같은 세부 설정은 추후 PM에게 위임 가능.

[Answer]: A

### Question 3
리뷰 대시보드 접근 권한은?

A) 모든 사용자 — 전체 프로젝트 리뷰 데이터 조회 가능
B) 프로젝트 멤버만 — 자기가 속한 프로젝트의 리뷰만 조회
C) 계층적 — 본인 리뷰는 전체, 팀 리뷰는 팀원만, 전체 통계는 모두
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: B** — 코드 리뷰 데이터에는 소스 코드 Diff가 포함되므로 프로젝트 멤버로 제한하는 것이 적절. 전체 통계(익명화된 집계)는 모든 사용자에게 공개해도 무방하지만, Phase 1에서는 단순하게 멤버 기반으로 시작하는 것이 구현 비용 대비 효율적.

[Answer]: B

### Question 4
AI 리뷰 결과의 심각도 분류 체계는?

A) 3단계 (Critical / Warning / Info)
B) 4단계 (Critical / Major / Minor / Info)
C) 2단계 (Issue / Suggestion)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — 3단계가 직관적이고 개발자가 빠르게 우선순위 판단 가능. 4단계는 Major/Minor 경계가 모호해지기 쉽고, 2단계는 너무 단순해서 통계 분석 시 유용성이 떨어짐.

[Answer]: A

### Question 5
대시보드에서 GitLab MR로의 직접 링크가 필요한가요?

A) 필요 — 리뷰 상세에서 GitLab MR 페이지로 바로 이동
B) 불필요 — 플랫폼 내에서만 조회
C) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — 개발자가 리뷰 확인 후 바로 MR에서 코드를 수정해야 하므로 직접 링크는 필수적인 DX 요소. MR URL은 Webhook payload에 이미 포함되어 있어 구현 비용도 거의 없음.

[Answer]: A

---
