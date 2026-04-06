# Unit AR-1 (Backend) — Tech Stack Decisions

## 기존 ai-driven-hub 기술 스택 재사용

AutoReview는 기존 플랫폼에 통합되므로 별도 기술 선택이 아닌 기존 스택을 그대로 활용합니다.

| 영역 | 기술 | 근거 |
|---|---|---|
| Java Backend | Spring Boot 3.x | 기존 플랫폼 동일 |
| ORM | MyBatis | 기존 플랫폼 동일 |
| Python Backend | FastAPI | 기존 플랫폼 동일 |
| DB | PostgreSQL | 기존 인스턴스에 테이블 추가 |
| 비동기 처리 | Spring @Async + ThreadPoolTaskExecutor | 별도 메시지 큐 불필요 (동시 10건 수준) |
| HTTP Client | Spring WebClient (reactive) | GitLab API 호출용, 기존 SseProxyService 패턴 |
| 암호화 | AES-256 (기존 유틸) | 봇 토큰 암호화 |
| 인증 | JWT (기존) | API 인증 |
| SSE | 기존 SseProxyService | 플랫폼 내 알림 |

## 신규 의존성

| 라이브러리 | 용도 | 비고 |
|---|---|---|
| (없음) | — | 기존 의존성으로 충분, 신규 라이브러리 추가 불필요 |

## 비동기 처리 설계 결정

### 왜 @Async인가 (vs 메시지 큐)

| 기준 | @Async | 메시지 큐 (Redis/RabbitMQ) |
|---|---|---|
| 동시 처리 10건 | ✅ 충분 | 오버스펙 |
| 인프라 복잡도 | 낮음 (JVM 내) | 높음 (별도 서비스) |
| 재시도 | 코드 레벨 구현 | 내장 지원 |
| 서버 재시작 시 | 진행 중 작업 유실 가능 | 메시지 보존 |
| 결론 | **Phase 1 적합** | Phase 2에서 필요 시 전환 |

서버 재시작 시 PROCESSING 상태 요청은 startup 시 FAILED로 전환하는 복구 로직 추가.

## 확장 포인트 (Phase 2 대비)

| 영역 | Phase 1 | Phase 2 확장 |
|---|---|---|
| 비동기 처리 | @Async | Redis Queue 또는 SQS |
| AI 분석 | 프롬프트 직접 주입 | RAG (벡터 DB + 컨벤션 검색) |
| 알림 | 아리톡 + SSE | 이메일, Slack 등 추가 채널 |
| 통계 | 실시간 집계 쿼리 | 사전 집계 테이블 또는 OLAP |
