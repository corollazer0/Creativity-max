# Unit AR-1 (Backend) — NFR Requirements

## 1. Performance Requirements

| ID | 항목 | 요구사항 | 측정 기준 |
|---|---|---|---|
| NFR-PERF-01 | 리뷰 처리 시간 | Webhook 수신 → GitLab 코멘트 작성 완료 5분 이내 | 일반적 MR 기준 (변경 파일 ≤ 50, Diff ≤ 5000라인) |
| NFR-PERF-02 | Webhook 응답 시간 | 202 Accepted 반환 500ms 이내 | 비동기 위임 후 즉시 응답 |
| NFR-PERF-03 | 대시보드 API 응답 | 목록/상세/검색 1초 이내 | 페이징 적용, 인덱스 활용 |
| NFR-PERF-04 | 통계 API 응답 | 3초 이내 | 집계 쿼리 최적화 |

## 2. Scalability Requirements

| ID | 항목 | 요구사항 | 설계 방안 |
|---|---|---|---|
| NFR-SCALE-01 | 동시 리뷰 처리 | 최소 10건 동시 처리 | Spring @Async ThreadPool (coreSize=10, maxSize=20) |
| NFR-SCALE-02 | 큐 백프레셔 | 대기 큐 100건 초과 시 거부 | ThreadPoolTaskExecutor queueCapacity=100 |

## 3. Reliability Requirements

| ID | 항목 | 요구사항 | 설계 방안 |
|---|---|---|---|
| NFR-REL-01 | Webhook 가용성 | 99% 이상 | 기존 Spring Boot 서버 가용성에 의존 |
| NFR-REL-02 | 재시도 로직 | LLM/GitLab API 실패 시 최대 3회 | Exponential backoff: 2초, 4초, 8초 |
| NFR-REL-03 | 멱등성 | 동일 MR 중복 Webhook 처리 방지 | (project_id, gitlab_mr_iid) UNIQUE + 상태 체크 |
| NFR-REL-04 | 실패 추적 | 모든 실패에 error_message 기록 | DB 저장 + 관리자 알림 |

## 4. Security Requirements

| ID | 항목 | 요구사항 | 설계 방안 |
|---|---|---|---|
| NFR-SEC-01 | Webhook 인증 | X-Gitlab-Token 헤더 검증 | 프로젝트별 webhook_secret 비교 |
| NFR-SEC-02 | 봇 토큰 보호 | AES-256 암호화 저장 | 기존 AES256Encryptor 재사용 |
| NFR-SEC-03 | API 인증 | JWT 기반 인증 | 기존 JwtTokenProvider 재사용 |
| NFR-SEC-04 | 접근 제어 | ADMIN: 설정 관리, 멤버: 대시보드 | 기존 권한 체계 활용 |
| NFR-SEC-05 | 코드 데이터 보호 | Diff/소스 코드는 프로젝트 멤버만 조회 | 대시보드 API에서 멤버십 확인 |

## 5. Data Requirements

| ID | 항목 | 요구사항 | 설계 방안 |
|---|---|---|---|
| NFR-DATA-01 | 데이터 보존 | 최소 1년 보관 | Phase 1에서는 자동 삭제 미구현 |
| NFR-DATA-02 | DB 인덱스 | 주요 쿼리 성능 보장 | requests(project_id, status), requests(created_at), issues(request_id) |

## 6. Observability Requirements

| ID | 항목 | 요구사항 | 설계 방안 |
|---|---|---|---|
| NFR-OBS-01 | 로깅 | 리뷰 파이프라인 각 단계 로그 | SLF4J + 기존 로깅 설정 |
| NFR-OBS-02 | 에러 로깅 | 실패 시 상세 에러 로그 | error_message DB 저장 + 로그 |
