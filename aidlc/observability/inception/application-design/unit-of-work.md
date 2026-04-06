# Observability Platform — Unit of Work

## Unit 구성

| Unit | 이름 | 범위 | 실행 순서 |
|---|---|---|---|
| Unit OB-1 | Observability Infrastructure | Docker Compose + OTel Collector + Tempo + Loki + Prometheus + Grafana + 대시보드 + 알림 | 1st |
| Unit OB-2 | Service Instrumentation | Java Agent + Python 계측 + Frontend Faro + LoggingFilter 수정 | 2nd |

---

## Unit OB-1: Observability Infrastructure

### 책임
- Docker Compose에 관측성 서비스 5개 추가
- OTel Collector 설정 (OTLP 수신 → 백엔드 라우팅)
- Grafana 데이터소스 프로비저닝 (Tempo, Loki, Prometheus)
- Grafana 대시보드 4개 프로비저닝 (서비스 개요, 에러 추적, 요청 흐름, 프론트엔드 성능)
- Grafana 알림 규칙 (에러율, 서비스 다운)

### 코드 위치
```
docker-compose.dev.yml              (서비스 추가)
observability/
  otel-collector-config.yaml        (OTel Collector 설정)
  prometheus.yml                    (Prometheus scrape 설정)
  loki-config.yaml                  (Loki 설정)
  tempo-config.yaml                 (Tempo 설정)
  grafana/
    provisioning/
      datasources/datasources.yaml  (데이터소스 자동 등록)
      dashboards/dashboards.yaml    (대시보드 프로비저닝 설정)
    dashboards/
      service-overview.json         (서비스 개요 대시보드)
      error-tracking.json           (에러 추적 대시보드)
      request-tracing.json          (요청 흐름 추적 대시보드)
      frontend-performance.json     (프론트엔드 성능 대시보드)
    alerting/
      alert-rules.yaml              (알림 규칙)
```

---

## Unit OB-2: Service Instrumentation

### 책임
- Java Backend: OTel Java Agent 적용 (Dockerfile + docker-compose 환경변수)
- Python Backend: opentelemetry-instrument 래퍼 적용 (Dockerfile command 변경 + 의존성 추가)
- Frontend: Grafana Faro Web SDK 초기화
- Java LoggingFilter: requestId → traceId short form 전환

### 코드 위치
```
backend-java/
  Dockerfile                        (Agent JAR 다운로드 + JAVA_TOOL_OPTIONS)
backend-python/
  pyproject.toml                    (OTel 의존성 추가)
  Dockerfile                        (opentelemetry-instrument 래퍼)
frontend/
  src/lib/observability.ts          (Faro SDK 초기화)
  src/main.tsx                      (Faro 초기화 호출)
  package.json                      (@grafana/faro-web-sdk 추가)
backend-java/src/.../LoggingFilter.java  (traceId 전환)
```

---

## 실행 순서

```
Unit OB-1 (Infrastructure)  ──→  Unit OB-2 (Instrumentation)  ──→  Build & Test
       1st                              2nd                           3rd
```

- **OB-1 선행**: 수집 인프라가 먼저 떠 있어야 계측 데이터를 수신 가능
- **OB-2 후행**: 인프라 준비 후 각 서비스에 계측 적용
