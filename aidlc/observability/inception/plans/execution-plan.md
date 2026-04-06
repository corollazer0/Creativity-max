# Observability Platform — Execution Plan

## Detailed Analysis Summary

### Transformation Scope
- **Transformation Type**: 기존 ai-driven-hub에 관측성 인프라 추가 + 기존 서비스 계측 적용
- **Primary Changes**: Docker Compose 서비스 추가, Java/Python 계측 설정, Frontend Faro SDK, Grafana 대시보드
- **코드 변경 범위**: 최소 (Java: 코드 변경 없음, Python: 최소, Frontend: Faro 초기화만)

### Risk Assessment
- **Risk Level**: Low (기존 기능에 영향 없음, 계측은 사이드카/에이전트 방식)
- **Rollback Complexity**: Easy (Docker 서비스 제거, Agent 옵션 제거로 즉시 롤백)

## Workflow Visualization

### Text Alternative
```
INCEPTION PHASE:
  [x] Workspace Detection (COMPLETED)
  [x] Requirements Analysis (COMPLETED)
  [ ] User Stories (SKIPPED)
  [x] Workflow Planning (IN PROGRESS)
  [ ] Application Design (SKIP — 인프라 중심, 컴포넌트 설계 불필요)
  [ ] Units Generation (EXECUTE)

CONSTRUCTION PHASE (per-unit):
  [ ] Unit OB-1 Infra: Functional Design (EXECUTE)
  [ ] Unit OB-1 Infra: Code Generation (EXECUTE)
  [ ] Unit OB-2 Instrumentation: Functional Design (EXECUTE)
  [ ] Unit OB-2 Instrumentation: Code Generation (EXECUTE)
  [ ] Build and Test (EXECUTE)
```

## Phases to Execute

### 🔵 INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Requirements Analysis (COMPLETED)
- [ ] User Stories — SKIPPED (인프라 성격, 페르소나 단순)
- [x] Workflow Planning (IN PROGRESS)
- [ ] Application Design — SKIP
  - **Rationale**: 인프라 설정 + 계측 적용이 주 작업. 새로운 애플리케이션 컴포넌트/서비스 설계 불필요.
- [ ] Units Generation — EXECUTE

### 🟢 CONSTRUCTION PHASE (Per-Unit)
- [ ] Unit OB-1: Functional Design — EXECUTE
  - **Rationale**: Docker Compose 구성, OTel Collector 설정, Grafana 프로비저닝 상세 설계
- [ ] Unit OB-1: Code Generation — EXECUTE
- [ ] Unit OB-2: Functional Design — EXECUTE
  - **Rationale**: Java Agent 설정, Python 계측, Frontend Faro, LoggingFilter 수정 상세 설계
- [ ] Unit OB-2: Code Generation — EXECUTE
- [ ] Build and Test — EXECUTE

### SKIP하는 단계
- Application Design — 인프라 중심, 컴포넌트 설계 불필요
- User Stories — 인프라 성격
- NFR Requirements/Design — 요구사항에서 이미 정의 (오버헤드 <5%, 메모리 <2GB)
- Infrastructure Design — Unit OB-1 자체가 인프라 설계

## Proposed Unit Structure

| Unit | 이름 | 범위 | 실행 순서 |
|---|---|---|---|
| Unit OB-1 | Observability Infrastructure | Docker Compose 서비스 (OTel Collector, Tempo, Loki, Prometheus, Grafana) + 대시보드 프로비저닝 + 알림 규칙 | 1st (선행) |
| Unit OB-2 | Service Instrumentation | Java Agent 설정, Python 계측, Frontend Faro SDK, LoggingFilter 수정 | 2nd (후행) |

## Success Criteria
- Grafana에서 Java→Python 분산 추적 워터폴 확인 가능
- Loki에서 traceId로 로그 검색 가능
- Prometheus에서 RED 메트릭 수집 확인
- Frontend 페이지별 에러/성능 데이터 Grafana에서 조회 가능
- 에러율 알림 동작 확인
