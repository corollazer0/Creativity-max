# Unit OB-2 (Instrumentation) — Functional Design

## 1. Java Backend 계측

### 1.1 OTel Java Agent 적용

**Dockerfile 변경:**
```
기존 Dockerfile에 추가:
  1. OTel Java Agent JAR 다운로드 (빌드 시)
     ADD https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/latest/download/opentelemetry-javaagent.jar /app/opentelemetry-javaagent.jar
  2. JAVA_TOOL_OPTIONS 환경변수로 Agent 활성화
```

**docker-compose.dev.yml 환경변수 추가:**
```
java-backend:
  environment:
    JAVA_TOOL_OPTIONS: >-
      -javaagent:/app/opentelemetry-javaagent.jar
    OTEL_SERVICE_NAME: java-backend
    OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4317
    OTEL_EXPORTER_OTLP_PROTOCOL: grpc
    OTEL_RESOURCE_ATTRIBUTES: service.namespace=aidrivenhub,deployment.environment=dev
    OTEL_LOGS_EXPORTER: otlp
    OTEL_METRICS_EXPORTER: otlp
    OTEL_TRACES_EXPORTER: otlp
  depends_on:
    otel-collector:
      condition: service_started
```

### 1.2 자동 계측 범위 (코드 변경 없음)
- HTTP 서버 요청 (Spring MVC)
- HTTP 클라이언트 (WebClient → Python 호출)
- DB 쿼리 (MyBatis/JDBC)
- Redis 명령
- W3C TraceContext 자동 전파 (Java→Python)

### 1.3 LoggingFilter 수정

```
변경 내용:
  기존: requestId = UUID.randomUUID().toString().substring(0, 8)
  변경: requestId = Span.current().getSpanContext().getTraceId().substring(0, 8)
        MDC.put("requestId", requestId)
        MDC.put("traceId", Span.current().getSpanContext().getTraceId())
        MDC.put("spanId", Span.current().getSpanContext().getSpanId())

  OTel Agent가 로드되지 않은 경우 (테스트 등):
    fallback으로 기존 UUID 방식 유지
    Span.current().getSpanContext().isValid() == false이면 UUID 사용

로그 포맷 (logback):
  기존: REQ {} {} requestId={} userId={}
  변경: REQ {} {} requestId={} traceId={} userId={}
```

### 1.4 Actuator Prometheus 엔드포인트

```
build.gradle 의존성 확인:
  implementation 'io.micrometer:micrometer-registry-prometheus'
  (이미 있으면 변경 없음)

application.yml:
  management.endpoints.web.exposure.include: health,prometheus
  management.metrics.tags.application: aidrivenhub
```

---

## 2. Python Backend 계측

### 2.1 의존성 추가 (pyproject.toml)

```
추가 패키지:
  opentelemetry-distro
  opentelemetry-exporter-otlp
  opentelemetry-instrumentation-fastapi
  opentelemetry-instrumentation-httpx  (또는 requests)
```

### 2.2 Dockerfile command 변경

```
기존: uvicorn app.main:app --host 0.0.0.0 --port 8081 --reload
변경: opentelemetry-instrument uvicorn app.main:app --host 0.0.0.0 --port 8081 --reload
```

### 2.3 docker-compose.dev.yml 환경변수 추가

```
python-backend:
  environment:
    OTEL_SERVICE_NAME: python-backend
    OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4317
    OTEL_EXPORTER_OTLP_PROTOCOL: grpc
    OTEL_RESOURCE_ATTRIBUTES: service.namespace=aidrivenhub,deployment.environment=dev
    OTEL_LOGS_EXPORTER: otlp
    OTEL_PYTHON_LOGGING_AUTO_INSTRUMENTATION_ENABLED: "true"
  depends_on:
    otel-collector:
      condition: service_started
```

### 2.4 자동 계측 범위 (코드 변경 없음)
- FastAPI 요청 핸들링
- HTTP 클라이언트 (httpx/requests → LLM 호출)
- W3C TraceContext 자동 수신 (Java에서 전파된 trace 연결)
- Python 로그에 traceId/spanId 자동 주입

---

## 3. Frontend 계측 (Grafana Faro)

### 3.1 의존성 추가 (package.json)

```
추가 패키지:
  @grafana/faro-web-sdk
  @grafana/faro-web-tracing
```

### 3.2 Faro 초기화 (lib/observability.ts)

```typescript
초기화 설정:
  app:
    name: 'aidrivenhub-frontend'
    version: '1.0.0'
    environment: 'dev'
  url: 'http://localhost:4318/v1/traces'  (OTel Collector HTTP)
  instrumentations:
    - 페이지 뷰 자동 추적
    - JS 에러 자동 수집 (unhandledrejection, error)
    - fetch/XHR 자동 계측 (API 호출 성능)
    - W3C Trace Context 전파 (traceparent 헤더 주입)
```

### 3.3 main.tsx에서 초기화 호출

```
앱 렌더링 전에 initObservability() 호출
환경변수로 ON/OFF 제어: VITE_FARO_ENABLED=true
```

### 3.4 수집 데이터
- 페이지 뷰 이벤트 (라우트 변경 시)
- JS 에러 (미처리 예외, Promise rejection)
- API 호출 (URL, 상태코드, 응답시간)
- traceparent 헤더 → 백엔드 trace와 연결

---

## 4. 변경 파일 요약

| 파일 | 변경 유형 | 내용 |
|---|---|---|
| `backend-java/Dockerfile` | 수정 | OTel Agent JAR 추가 |
| `docker-compose.dev.yml` | 수정 | Java/Python OTel 환경변수 + depends_on |
| `backend-java/.../LoggingFilter.java` | 수정 | requestId → traceId short form |
| `backend-python/pyproject.toml` | 수정 | OTel 의존성 추가 |
| `backend-python/Dockerfile` | 수정 | opentelemetry-instrument 래퍼 |
| `frontend/package.json` | 수정 | Faro SDK 추가 |
| `frontend/src/lib/observability.ts` | 신규 | Faro 초기화 |
| `frontend/src/main.tsx` | 수정 | Faro 초기화 호출 |
