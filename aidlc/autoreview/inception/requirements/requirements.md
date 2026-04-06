# AutoReview — Requirements Document

## Intent Analysis

| 항목 | 내용 |
|---|---|
| **Feature Name** | AutoReview (자동 코드리뷰) |
| **Request Type** | New Feature |
| **Scope** | Multiple Components (Java Backend, Python Backend, Frontend, GitLab API, 아리톡) |
| **Complexity** | Complex |
| **Parent Project** | AI-Driven Hub (기존 플랫폼에 통합) |
| **RAG** | 옵셔널 — Phase 1은 프롬프트 직접 주입, 컨벤션 문서가 있는 경우만 RAG 확장 가능 |

---

## 1. Functional Requirements

### FR-AR-01: GitLab Webhook 수신 및 트리거

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-01-01 | Webhook 엔드포인트 | `POST /api/autoreview/webhook/gitlab` — GitLab MR Webhook 수신 |
| FR-AR-01-02 | 트리거 조건 | MR 생성(opened) 이벤트 + `AI-REVIEW-REQ` 라벨이 부착된 MR만 처리 |
| FR-AR-01-03 | 라벨 기반 필터링 | Webhook payload에서 labels 확인, `AI-REVIEW-REQ` 라벨 없으면 무시 (200 OK 반환) |
| FR-AR-01-04 | Webhook 검증 | GitLab Secret Token 기반 요청 검증 (X-Gitlab-Token 헤더) |
| FR-AR-01-05 | 프로젝트 매칭 | Webhook의 project_id를 플랫폼에 등록된 프로젝트와 매칭 |

### FR-AR-02: GitLab 코드 수집

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-02-01 | MR Diff 조회 | GitLab API로 MR의 변경 내역(Diff) 조회 |
| FR-AR-02-02 | 원본 파일 조회 | 변경된 파일의 전체 소스 코드 조회 (컨텍스트 제공용) |
| FR-AR-02-03 | 대용량 MR 처리 | 변경 파일 수/Diff 크기 제한 설정 (초과 시 요약 리뷰 또는 스킵) |

### FR-AR-03: AI 코드 분석

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-03-01 | LLM 기반 분석 | 수집된 코드를 LLM에 전송하여 리뷰 수행 |
| FR-AR-03-02 | 분석 항목 | 코딩 컨벤션 위반, 잠재적 버그, 보안 취약점, 성능 이슈 |
| FR-AR-03-03 | 정형화된 응답 | LLM 응답을 JSON 포맷으로 구조화 (이슈 목록, 심각도, 파일/라인 위치, 설명, 제안) |
| FR-AR-03-04 | 컨벤션 가이드 주입 | 프로젝트별 코딩 컨벤션 Markdown이 등록된 경우 프롬프트에 주입, 미등록 시 일반 best practice 적용 |
| FR-AR-03-05 | 언어 무관 | LLM이 지원하는 모든 프로그래밍 언어 대상 |
| FR-AR-03-06 | RAG 옵셔널 | Phase 1은 프롬프트 직접 주입. 향후 RAG 파이프라인 확장 가능한 인터페이스 설계 |

### FR-AR-04: GitLab 코멘트 작성

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-04-01 | 요약 Note | MR에 전체 리뷰 요약 코멘트 1개 작성 (POST /api/v4/projects/:id/merge_requests/:iid/notes) |
| FR-AR-04-02 | Inline Discussion | 주요 이슈는 파일별/라인별 Inline Discussion으로 작성 (POST /api/v4/projects/:id/merge_requests/:iid/discussions) |
| FR-AR-04-03 | Markdown 포맷 | 코멘트는 Markdown 형식 (심각도 배지, 코드 블록, 제안 포함) |
| FR-AR-04-04 | Bot 식별 | 코멘트에 `🤖 AutoReview` 접두사로 AI 리뷰임을 명시 |

### FR-AR-05: 리뷰 데이터 저장 (자산화)

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-05-01 | 리뷰 결과 저장 | MR 메타데이터, Diff, AI 리뷰 결과, 타임스탬프를 DB에 저장 |
| FR-AR-05-02 | 이슈 단위 저장 | 개별 이슈(파일, 라인, 심각도, 카테고리, 설명, 제안)를 별도 레코드로 저장 |
| FR-AR-05-03 | 휴먼 피드백 저장 | 👍/👎 피드백을 이슈 레코드에 연결 저장 |

### FR-AR-06: 리뷰 데이터 대시보드

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-06-01 | 리뷰 이력 목록 | MR별 리뷰 결과 리스트 (날짜, MR 제목, 이슈 수, 상태) |
| FR-AR-06-02 | 통계 대시보드 | 기간별 리뷰 건수, 이슈 유형 분포, 심각도 분포, 팀/개인별 통계 |
| FR-AR-06-03 | 리뷰 상세 조회 | 특정 MR의 AI 리뷰 내용 + 원본 코드 Diff 뷰 |
| FR-AR-06-04 | 검색 기능 | 리뷰 내용, 파일명, 작성자, 프로젝트명으로 검색 |
| FR-AR-06-05 | 휴먼 피드백 UI | 각 이슈에 👍/👎 버튼 |

### FR-AR-07: 알림 시스템

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-07-01 | 아리톡 알림 | Incoming Webhook으로 요약 알림 발송 (MR 제목 + 이슈 개수/심각도 + 플랫폼 링크) |
| FR-AR-07-02 | 플랫폼 내 알림 | 기존 SSE 인프라(SseProxyService) 활용, 대시보드 내 Toast 알림 |
| FR-AR-07-03 | 알림 대상 | MR 작성자에게 알림 발송 |

### FR-AR-08: AutoReview 설정 관리

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-08-01 | 프로젝트 등록 | GitLab 프로젝트를 AutoReview에 등록 (프로젝트 URL, Webhook Secret) |
| FR-AR-08-02 | 프로젝트별 ON/OFF | 등록된 프로젝트별 AutoReview 활성화/비활성화 |
| FR-AR-08-03 | 브랜치 패턴 필터 | 프로젝트별 대상 브랜치 패턴 설정 (예: `main`, `develop`, `release/*`) |
| FR-AR-08-04 | 컨벤션 가이드 등록 | 프로젝트별 코딩 컨벤션 Markdown 텍스트 등록 (선택사항) |
| FR-AR-08-05 | GitLab 인증 설정 | ai-review-bot 계정의 Personal Access Token 등록 (scope: `api`, `read_repository`) |

### FR-AR-09: 비동기 처리 및 재시도

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-AR-09-01 | 비동기 큐 | Webhook 수신 후 즉시 202 Accepted 반환, 백그라운드에서 리뷰 처리 |
| FR-AR-09-02 | 재시도 로직 | LLM 호출 또는 GitLab API 실패 시 자동 재시도 (최대 3회, exponential backoff) |
| FR-AR-09-03 | 처리 상태 추적 | 리뷰 요청별 상태 관리 (PENDING → PROCESSING → COMPLETED / FAILED) |

---

## 2. Non-Functional Requirements

| ID | 항목 | 요구사항 |
|---|---|---|
| NFR-AR-01 | 처리 시간 | Webhook 수신 → GitLab 코멘트 작성 완료까지 5분 이내 (일반적 MR 기준) |
| NFR-AR-02 | 동시 처리 | 최소 10건의 리뷰 요청 동시 처리 가능 |
| NFR-AR-03 | 데이터 보존 | 리뷰 데이터 최소 1년 보관 |
| NFR-AR-04 | 가용성 | Webhook 수신 엔드포인트 99% 이상 가용성 |
| NFR-AR-05 | 확장성 | RAG 파이프라인 추가 가능한 인터페이스 설계 |

---

## 3. GitLab 인증 방식 (추천)

사용자가 제안한 `ai-review-bot` 계정 방식이 적합합니다. 추천 구성:

| 항목 | 설정 |
|---|---|
| **계정** | `ai-review-bot` (GitLab 서비스 계정) |
| **Token 유형** | Personal Access Token (PAT) |
| **Scope** | `api` (MR 코멘트 작성), `read_repository` (코드 조회) |
| **저장** | 플랫폼 DB에 암호화 저장 (AES-256, 기존 FR-01 패턴 활용) |
| **관리** | AutoReview 설정 화면에서 관리자가 등록/갱신 |
| **프로젝트 권한** | 각 GitLab 프로젝트에 ai-review-bot을 Developer 이상으로 추가 |

이 방식의 장점:
- 프로젝트별 토큰 관리 불필요 (단일 봇 계정)
- GitLab 감사 로그에서 봇 활동 추적 용이
- 토큰 갱신 시 플랫폼 설정 1곳만 변경

---

## 4. 컨벤션 가이드 전략

| 상황 | 처리 방식 |
|---|---|
| Markdown 컨벤션 문서 등록됨 | 프롬프트에 직접 주입 (시스템 프롬프트 내 컨텍스트) |
| 컨벤션 문서 미등록 | 일반적인 언어별 best practice + clean code 원칙 적용 |
| 향후 RAG 확장 시 | 컨벤션 문서를 벡터 DB에 인덱싱, 관련 규칙만 검색 후 주입 |

---

## 5. Extension Configuration

| Extension | Enabled | Decided At |
|---|---|---|
| Security Baseline | No | Requirements Analysis |
