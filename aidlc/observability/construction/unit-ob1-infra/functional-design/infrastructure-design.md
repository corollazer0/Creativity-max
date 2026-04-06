# Unit OB-1 (Infrastructure) — Functional Design

## 1. Docker Compose 서비스 구성

### 1.1 서비스 목록

| 서비스 | 이미지 | 포트 | 역할 |
|---|---|---|---|
| otel-collector | otel/opentelemetry-collector-contrib:latest | 4317(gRPC), 4318(HTTP) | OTLP 수신 → 백엔드 라우팅 |
| tempo | grafana/tempo:latest | 3200 | 분산 추적 저장 |
| loki | grafana/loki:latest | 3100 | 로그 집계 저장 |
| prometheus | prom/prometheus:latest | 9090 | 메트릭 수집/저장 |
| grafana | grafana/grafana:latest | 3001 | 통합 대시보드 |

### 1.2 네트워크
- 기존 `aidrivenhub-net` 공유 (모든 서비스가 같은 네트워크)

### 1.3 볼륨
- `tempo_data` — Trace 데이터 (30일)
- `loki_data` — Log 데이터 (30일)
- `prometheus_data` — Metric 데이터 (90일)
- `grafana_data` — Grafana 설정/대시보드

---

## 2. OTel Collector 설정

### 2.1 otel-collector-config.yaml

```
수신 (receivers):
  otlp:
    protocols:
      grpc: (endpoint: 0.0.0.0:4317)
      http: (endpoint: 0.0.0.0:4318)

처리 (processors):
  batch:
    timeout: 5s
    send_batch_size: 1024
  resource:
    attributes:
      - key: deployment.environment
        value: dev
        action: upsert

내보내기 (exporters):
  otlp/tempo:
    endpoint: tempo:4317
    tls: { insecure: true }
  loki:
    endpoint: http://loki:3100/loki/api/v1/push
  prometheus:
    endpoint: 0.0.0.0:8889

파이프라인 (service.pipelines):
  traces:
    receivers: [otlp]
    processors: [batch, resource]
    exporters: [otlp/tempo]
  logs:
    receivers: [otlp]
    processors: [batch, resource]
    exporters: [loki]
  metrics:
    receivers: [otlp]
    processors: [batch, resource]
    exporters: [prometheus]
```

---

## 3. Tempo 설정

### 3.1 tempo-config.yaml

```
server:
  http_listen_port: 3200

distributor:
  receivers:
    otlp:
      protocols:
        grpc: {}

storage:
  trace:
    backend: local
    local:
      path: /var/tempo/traces
    wal:
      path: /var/tempo/wal
    block:
      bloom_filter_false_positive: 0.05

compactor:
  compaction:
    block_retention: 720h  # 30일

metrics_generator:
  storage:
    path: /var/tempo/generator/wal
    remote_write:
      - url: http://prometheus:9090/api/v1/write
```

---

## 4. Loki 설정

### 4.1 loki-config.yaml

```
auth_enabled: false

server:
  http_listen_port: 3100

common:
  path_prefix: /loki
  storage:
    filesystem:
      chunks_directory: /loki/chunks
      rules_directory: /loki/rules
  replication_factor: 1
  ring:
    kvstore:
      store: inmemory

limits_config:
  retention_period: 720h  # 30일

schema_config:
  configs:
    - from: 2024-01-01
      store: tsdb
      object_store: filesystem
      schema: v13
      index:
        prefix: index_
        period: 24h
```

---

## 5. Prometheus 설정

### 5.1 prometheus.yml

```
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'otel-collector'
    static_configs:
      - targets: ['otel-collector:8889']

  - job_name: 'java-backend'
    metrics_path: '/actuator/prometheus'
    static_configs:
      - targets: ['java-backend:8080']

  - job_name: 'tempo'
    static_configs:
      - targets: ['tempo:3200']

  - job_name: 'loki'
    static_configs:
      - targets: ['loki:3100']

storage:
  tsdb:
    retention.time: 90d  # 90일
```

---

## 6. Grafana 설정

### 6.1 데이터소스 프로비저닝 (datasources.yaml)

```
apiVersion: 1
datasources:
  - name: Tempo
    type: tempo
    access: proxy
    url: http://tempo:3200
    jsonData:
      tracesToLogsV2:
        datasourceUid: loki
        filterByTraceID: true
      tracesToMetrics:
        datasourceUid: prometheus
      serviceMap:
        datasourceUid: prometheus

  - name: Loki
    type: loki
    access: proxy
    url: http://loki:3100
    jsonData:
      derivedFields:
        - datasourceUid: tempo
          matcherRegex: "traceId=(\\w+)"
          name: TraceID
          url: "$${__value.raw}"

  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
```

### 6.2 대시보드 프로비저닝 (dashboards.yaml)

```
apiVersion: 1
providers:
  - name: 'default'
    folder: 'AI-Driven Hub'
    type: file
    options:
      path: /var/lib/grafana/dashboards
```

---

## 7. Grafana 대시보드 설계

### 7.1 서비스 개요 (service-overview.json)

```
패널 구성:
  Row 1: 서비스 상태 요약
    - 서비스별 상태 (UP/DOWN) — Stat 패널
    - 전체 요청 처리량 (req/s) — Stat 패널
    - 전체 에러율 (%) — Gauge 패널

  Row 2: RED 메트릭 (Rate, Error, Duration)
    - 요청 처리량 타임시리즈 (서비스별) — Time Series
    - 에러율 타임시리즈 (서비스별) — Time Series
    - 응답시간 P50/P95/P99 — Time Series

  Row 3: 서비스 맵
    - Tempo Service Graph — Node Graph 패널

데이터소스: Prometheus + Tempo
```

### 7.2 에러 추적 (error-tracking.json)

```
패널 구성:
  Row 1: 에러 요약
    - 에러 건수 (최근 1시간) — Stat
    - 에러율 추이 — Time Series

  Row 2: 에러 TOP N
    - 에러 TOP 10 API (status >= 500) — Table
    - 에러 타입별 분포 — Pie Chart

  Row 3: 에러 상세
    - 최근 에러 로그 (Loki) — Logs 패널
    - 에러 Trace 링크 (traceId → Tempo) — Table with links

데이터소스: Prometheus + Loki + Tempo
변수: $service (java-backend, python-backend), $timeRange
```

### 7.3 요청 흐름 추적 (request-tracing.json)

```
패널 구성:
  Row 1: Trace 검색
    - Trace ID 입력 → Tempo 검색 — Tempo Search 패널
    - 서비스별 최근 Trace 목록 — Table

  Row 2: Trace 상세
    - 워터폴 뷰 (Frontend → Java → Python → DB) — Traces 패널
    - 관련 로그 (traceId 기반 Loki 쿼리) — Logs 패널

데이터소스: Tempo + Loki
변수: $traceId (텍스트 입력)
```

### 7.4 프론트엔드 성능 (frontend-performance.json)

```
패널 구성:
  Row 1: 프론트엔드 요약
    - 페이지 뷰 수 — Stat
    - JS 에러 수 — Stat
    - API 실패율 — Gauge

  Row 2: 페이지별 성능
    - 페이지별 로딩 시간 — Bar Chart
    - 페이지별 에러 수 — Table

  Row 3: API 호출 성능
    - API 엔드포인트별 응답시간 — Time Series
    - API 실패 목록 — Table

데이터소스: Loki (Faro 데이터) + Prometheus
변수: $page (라우트 경로)
```

---

## 8. 알림 규칙

### 8.1 에러율 알림

```
조건: 5분간 에러율 > 10%
쿼리: rate(http_server_request_duration_seconds_count{http_response_status_code=~"5.."}[5m])
      / rate(http_server_request_duration_seconds_count[5m]) > 0.1
알림 메시지: "[AI-Driven Hub] 에러율 급증 — {service}: {value}%"
채널: Grafana 내장 (Webhook 설정 가능)
```

### 8.2 서비스 다운 알림

```
조건: 헬스체크 실패 (up == 0)
쿼리: up{job=~"java-backend|python-backend"} == 0
알림 메시지: "[AI-Driven Hub] 서비스 다운 — {job}"
채널: Grafana 내장
```

---

## 9. 디렉토리 구조

```
observability/
├── otel-collector-config.yaml
├── prometheus.yml
├── loki-config.yaml
├── tempo-config.yaml
└── grafana/
    ├── provisioning/
    │   ├── datasources/
    │   │   └── datasources.yaml
    │   ├── dashboards/
    │   │   └── dashboards.yaml
    │   └── alerting/
    │       └── alert-rules.yaml
    └── dashboards/
        ├── service-overview.json
        ├── error-tracking.json
        ├── request-tracing.json
        └── frontend-performance.json
```
