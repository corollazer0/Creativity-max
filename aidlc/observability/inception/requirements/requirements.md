# Observability Platform — Requirements Document

## Intent Analysis

| 항목 | 내용 |
|---|---|
| **Feature Name** | Observability Platform (관측성 플랫폼) |
| **Request Type** | New Feature (인프라 + 계측 + 대시보드) |
| **Scope** | System-wide (Java, Python, Frontend, Docker Compose) |
| **Complexity** | Complex |
| **Parent Project** | AI-Driven Hub |

---

## 1. Functional Requirements

### FR-OB-01: 관측성 인프라 (Docker Compose)

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-01-01 | OpenTelemetry Collector | OTLP 수신 → Tempo/Loki/Prometheus로 라우팅 |
| FR-OB-01-02 | Grafana Tempo | 분산 추적 저장소, 30일 보존 |
| FR-OB-01-03 | Grafana Loki | 로그 집계 저장소, 30일 보존 |
| FR-OB-01-04 | Prometheus | 메트릭 수집/저장, 30일 보존 |
| FR-OB-01-05 | Grafana | 통합 대시보드, 별도 포트 노출, 자체 인증 |
| FR-OB-01-06 | Docker Compose 통합 | 기존 docker-compose.dev.yml에 관측성 서비스 추가 |

### FR-OB-02: Java Backend 계측

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-02-01 | OTel Java Agent | JVM 옵션으로 자동 계측 (코드 변경 없음) |
| FR-OB-02-02 | 자동 계측 범위 | HTTP 요청, DB 쿼리(MyBatis), Redis, 외부 HTTP 호출 |
| FR-OB-02-03 | TraceContext 전파 | Java→Python 호출 시 W3C TraceContext 헤더 자동 전파 |
| FR-OB-02-04 | requestId 전환 | MDC requestId를 traceId short form(앞 8자리)으로 대체 + traceId 전체도 MDC에 추가 |
| FR-OB-02-05 | 로그 포맷 | 기존 로그에 traceId, spanId 포함 → Loki에서 검색 가능 |

### FR-OB-03: Python Backend 계측

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-03-01 | opentelemetry-instrument | uvicorn 래퍼로 자동 계측 (코드 변경 최소) |
| FR-OB-03-02 | 자동 계측 범위 | FastAPI 요청, HTTP 클라이언트(httpx/requests) |
| FR-OB-03-03 | TraceContext 수신 | Java에서 전파된 W3C TraceContext 자동 수신/연결 |
| FR-OB-03-04 | 로그 연결 | Python 로그에 traceId, spanId 포함 |

### FR-OB-04: Frontend 계측 (Grafana Faro)

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-04-01 | Faro Web SDK | 브라우저에서 관측성 데이터 수집 |
| FR-OB-04-02 | 페이지 뷰 추적 | 라우트 변경 시 페이지 뷰 이벤트 |
| FR-OB-04-03 | JS 에러 수집 | 미처리 예외, Promise rejection 자동 수집 |
| FR-OB-04-04 | API 호출 성능 | fetch/XHR 요청의 응답시간, 상태코드 수집 |
| FR-OB-04-05 | TraceContext 연결 | API 호출 시 traceparent 헤더 주입 → 백엔드 trace와 연결 |

### FR-OB-05: Grafana 대시보드

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-05-01 | 서비스 개요 | RED 메트릭 (Rate, Error, Duration) — 서비스별 |
| FR-OB-05-02 | 에러 추적 | 에러 TOP N API, 에러 타임라인, 에러 상세 (traceId 링크) |
| FR-OB-05-03 | 요청 흐름 추적 | Trace ID로 Frontend→Java→Python 전체 워터폴 뷰 |
| FR-OB-05-04 | 프론트엔드 성능 | 페이지별 로딩 시간, JS 에러율, API 실패율 |
| FR-OB-05-05 | 대시보드 프로비저닝 | JSON 파일로 대시보드 자동 배포 (Grafana provisioning) |

### FR-OB-06: 알림

| ID | 요구사항 | 구현 상세 |
|---|---|---|
| FR-OB-06-01 | 에러율 알림 | 5분간 에러율 > 10% 시 알림 |
| FR-OB-06-02 | 서비스 다운 알림 | 헬스체크 실패 시 알림 |
| FR-OB-06-03 | 알림 채널 | Grafana 내장 알림 (Webhook/이메일) |

---

## 2. Non-Functional Requirements

| ID | 항목 | 요구사항 |
|---|---|---|
| NFR-OB-01 | 데이터 보존 | Trace/Log 30일, 메트릭 90일 |
| NFR-OB-02 | 성능 오버헤드 | 계측으로 인한 응답시간 증가 < 5% |
| NFR-OB-03 | 리소스 사용 | 관측성 스택 전체 메모리 < 2GB (개발 환경) |
| NFR-OB-04 | 접근 제어 | Grafana 자체 인증 (admin 계정), 별도 포트 |
| NFR-OB-05 | 코드 변경 최소화 | Java: 코드 변경 없음 (Agent), Python: 최소 변경, Frontend: Faro SDK 초기화만 |

---

## 3. Extension Configuration

| Extension | Enabled | Decided At |
|---|---|---|
| Security Baseline | No | Requirements Analysis |
