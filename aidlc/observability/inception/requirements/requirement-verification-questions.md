# Observability Platform — Requirements Verification Questions

각 질문의 `[Answer]:` 태그 뒤에 선택지 알파벳을 입력해주세요.

---

## Question 1
관측성 데이터의 보존 기간은?

A) 7일 (개발/테스트 환경 수준)
B) 14일 (일반 운영)
C) 30일 (상세 분석 가능)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: B** — Trace/Log 데이터는 용량이 크므로 14일이 비용 대비 적절. 메트릭은 별도로 90일까지 보존 가능.

[Answer]: C

---

## Question 2
Grafana 대시보드 접근 권한은?

A) 관리자(ADMIN)만 접근
B) 모든 사용자 접근 가능 (읽기 전용)
C) Grafana를 별도 포트로 노출하고 자체 인증 사용
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: C** — Grafana 자체 인증(admin 계정)으로 관리. ai-driven-hub 인증과 분리하는 것이 운영상 편리하고, Grafana의 RBAC 기능 활용 가능.

[Answer]: C

---

## Question 3
프론트엔드 사용자 여정 추적(RUM) 범위는?

A) 페이지 뷰 + JS 에러만 (최소)
B) 페이지 뷰 + JS 에러 + API 호출 성능 (표준)
C) 페이지 뷰 + JS 에러 + API 호출 + Web Vitals + 사용자 세션 리플레이 (풀)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: B** — 세션 리플레이는 데이터 양이 방대하고 프라이버시 이슈 있음. 페이지별 에러 + API 실패 + 성능이면 문제 진단에 충분.

[Answer]: B

---

## Question 4
커스텀 Grafana 대시보드로 어떤 뷰가 필요한가요? (복수 선택 가능)

A) 서비스 개요 (에러율, 응답시간, 처리량 — RED 메트릭)
B) 에러 추적 (에러 TOP N API, 에러 타임라인, 에러 상세)
C) 요청 흐름 추적 (Trace ID로 Frontend→Java→Python 전체 흐름)
D) 프론트엔드 성능 (페이지별 로딩 시간, JS 에러율, Web Vitals)
E) All of the above (A~D 전부)
F) Other (please describe after [Answer]: tag below)

> 💡 **추천: E** — 엔터프라이즈급이라면 전부 필요. Grafana에서 대시보드 JSON으로 프로비저닝하면 한 번 만들어두면 재사용 가능.

[Answer]: E

---

## Question 5
알림(Alerting) 규칙이 필요한가요?

A) 필요 없음 — 대시보드 조회만
B) 기본 알림 — 에러율 급증, 서비스 다운 시 알림
C) 상세 알림 — 에러율 + 응답시간 + 디스크/메모리 + 커스텀 조건
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: B** — Phase 1에서는 에러율 임계치 초과 + 서비스 헬스체크 실패 정도만. 알림 채널은 아리톡 Webhook 또는 Grafana 내장 알림.

[Answer]: B

---

## Question 6
Java Backend 계측 방식은?

A) OTel Java Agent (JVM 옵션, 코드 변경 없음, 자동 계측)
B) OTel SDK 수동 계측 (코드에 직접 span 생성)
C) Agent + 핵심 비즈니스 로직만 수동 span 추가 (하이브리드)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — Java Agent만으로 HTTP 요청, DB 쿼리, Redis, 외부 HTTP 호출이 자동 계측됨. 코드 변경 제로. 필요 시 나중에 수동 span 추가 가능.

[Answer]: A

---

## Question 7
Python Backend 계측 방식은?

A) opentelemetry-instrument 래퍼 (코드 변경 최소, 자동 계측)
B) OTel SDK 수동 계측
C) 래퍼 + 핵심 로직 수동 span (하이브리드)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: A** — `opentelemetry-instrument uvicorn ...` 명령으로 FastAPI 요청, HTTP 클라이언트가 자동 계측. 코드 변경 거의 없음.

[Answer]: A

---

## Question 8
기존 LoggingFilter의 requestId를 어떻게 할까요?

A) OTel traceId로 완전 대체 (requestId 제거)
B) requestId 유지 + traceId 병행 (호환성)
C) requestId를 traceId의 short form으로 대체 (8자리 → traceId 앞 8자리)
D) Other (please describe after [Answer]: tag below)

> 💡 **추천: C** — 기존 로그 포맷 호환성 유지하면서 traceId와 자연스럽게 연결. MDC에 traceId 전체도 함께 넣으면 Loki에서 검색 가능.

[Answer]: C

---

## Question: Security Extensions
Observability 프로젝트에 security extension rules를 적용할까요?

A) Yes — enforce all SECURITY rules as blocking constraints
B) No — skip all SECURITY rules
C) Other (please describe after [Answer]: tag below)

> 💡 **추천: B** — 관측성 인프라는 내부 도구이고, Grafana 자체 인증으로 보호됨.

[Answer]: B

---
