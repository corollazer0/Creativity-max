# Unit AR-1 (Backend) — Business Rules

## 1. Webhook 검증 규칙

| Rule ID | 규칙 | 실패 시 동작 |
|---|---|---|
| BR-WH-01 | object_kind == "merge_request" | 무시 (200 OK) |
| BR-WH-02 | action ∈ {"open", "update"} | 무시 (200 OK) |
| BR-WH-03 | labels에 "AI-REVIEW-REQ" 포함 | 무시 (200 OK) |
| BR-WH-04 | project_id가 autoreview_projects에 등록됨 | 무시 (200 OK) |
| BR-WH-05 | project.enabled == true | 무시 (200 OK) |
| BR-WH-06 | X-Gitlab-Token == project.webhook_secret | 401 Unauthorized |
| BR-WH-07 | target_branch가 branch_pattern에 매칭 | 무시 (200 OK) |
| BR-WH-08 | 동일 MR에 PENDING/PROCESSING 요청 없음 | 무시 (200 OK, 중복 방지) |

## 2. 비동기 처리 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-ASYNC-01 | Webhook 응답은 즉시 202 Accepted | 리뷰 처리는 백그라운드 |
| BR-ASYNC-02 | 재시도 최대 3회 | exponential backoff: 2초, 4초, 8초 |
| BR-ASYNC-03 | 최종 실패 시 FAILED 상태 | error_message 저장 + 관리자 알림 |
| BR-ASYNC-04 | 상태 전이: PENDING → PROCESSING → COMPLETED/FAILED | 역방향 전이 불가 |

## 3. 대용량 MR 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-SIZE-01 | 변경 파일 수 > 50 → 요약 모드 | 원본 소스 조회 생략, Diff만 분석 |
| BR-SIZE-02 | 총 Diff 라인 > 5000 → 요약 모드 | 상동 |

## 4. AI 분석 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-AI-01 | 심각도 3단계 | CRITICAL, WARNING, INFO |
| BR-AI-02 | 카테고리 4종 | CONVENTION, BUG, SECURITY, PERFORMANCE |
| BR-AI-03 | 컨벤션 가이드 있으면 프롬프트 주입 | 없으면 일반 best practice |
| BR-AI-04 | LLM 응답은 JSON 포맷 강제 | 파싱 실패 시 재시도 |

## 5. GitLab 코멘트 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-CMT-01 | 요약 Note 항상 1개 작성 | 이슈 0건이어도 "이슈 없음" Note 작성 |
| BR-CMT-02 | Inline Discussion은 Critical/Warning만 | Info는 요약 Note에만 포함 |
| BR-CMT-03 | lineNumber가 null이면 Inline 생략 | 요약 Note에만 포함 |
| BR-CMT-04 | 모든 코멘트에 "🤖 AutoReview" 접두사 | Bot 식별용 |

## 6. 접근 권한 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-AUTH-01 | 설정 관리 API는 ADMIN만 | 프로젝트 등록/수정/삭제, 토큰 관리 |
| BR-AUTH-02 | 대시보드 API는 프로젝트 멤버만 | project_members 테이블 기반 확인 |
| BR-AUTH-03 | 피드백은 로그인 사용자 누구나 | 단, 해당 프로젝트 멤버여야 함 |
| BR-AUTH-04 | 피드백은 이슈당 사용자당 1개 | UPSERT (변경 가능) |

## 7. 알림 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-NTF-01 | 아리톡 알림은 aritalk_webhook_url 설정 시만 | 미설정이면 스킵 |
| BR-NTF-02 | SSE 알림은 MR 작성자에게 | 플랫폼 로그인 상태일 때만 수신 |
| BR-NTF-03 | 실패 알림은 관리자에게 | ADMIN 역할 사용자 전체 |

## 8. 데이터 보존 규칙

| Rule ID | 규칙 | 상세 |
|---|---|---|
| BR-DATA-01 | 리뷰 데이터 최소 1년 보관 | 자동 삭제 미구현 (Phase 1) |
| BR-DATA-02 | 봇 토큰 AES-256 암호화 저장 | 기존 암호화 유틸 재사용 |
| BR-DATA-03 | Webhook Secret 평문 저장 | GitLab에서 헤더로 전송하므로 비교용 |
