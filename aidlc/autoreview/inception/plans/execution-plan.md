# AutoReview — Execution Plan

## Detailed Analysis Summary

### Transformation Scope
- **Transformation Type**: 기존 ai-driven-hub에 새로운 독립 기능 모듈 추가
- **Primary Changes**: AutoReview 도메인 (Java Backend) + AI 분석 서비스 (Python Backend) + 대시보드 (Frontend) + GitLab/아리톡 외부 연동
- **Related Components**: 기존 SseProxyService, 인증/권한 체계, DB 스키마 확장

### Change Impact Assessment
- **User-facing changes**: Yes — 새로운 AutoReview 메뉴, 대시보드, 알림
- **Structural changes**: Yes — 새 도메인 패키지, 새 DB 테이블, Webhook 엔드포인트
- **Data model changes**: Yes — AutoReview 전용 테이블 (프로젝트 설정, 리뷰 결과, 이슈, 피드백)
- **API changes**: Yes — Webhook API, 대시보드 CRUD API, 설정 관리 API
- **NFR impact**: Yes — 비동기 처리, 재시도 로직, 동시 처리 10건

### Risk Assessment
- **Risk Level**: Medium
- **Rollback Complexity**: Easy (독립 모듈이므로 기존 기능에 영향 없음)
- **Testing Complexity**: Moderate (GitLab API 모킹, 비동기 처리 테스트 필요)

## Workflow Visualization

```mermaid
flowchart TD
    Start(["AutoReview Feature Request"])
    
    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end
    
    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE"]
        FD["Functional Design<br/><b>EXECUTE (per-unit)</b>"]
        NFRA["NFR Requirements<br/><b>EXECUTE (per-unit)</b>"]
        CG["Code Generation<br/><b>EXECUTE (per-unit)</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end
    
    Start --> WD --> RA --> US --> WP
    WP --> AD --> UG
    UG --> FD --> NFRA --> CG
    CG -.->|Next Unit| FD
    CG --> BT --> End(["Complete"])
    
    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    linkStyle default stroke:#333,stroke-width:2px
```

### Text Alternative
```
INCEPTION PHASE:
  [x] Workspace Detection (COMPLETED)
  [x] Requirements Analysis (COMPLETED)
  [x] User Stories (COMPLETED)
  [x] Workflow Planning (IN PROGRESS)
  [ ] Application Design (EXECUTE)
  [ ] Units Generation (EXECUTE)

CONSTRUCTION PHASE (per-unit loop):
  [ ] Functional Design (EXECUTE, per-unit)
  [ ] NFR Requirements (EXECUTE, per-unit)
  [ ] Code Generation (EXECUTE, per-unit)
  [ ] Build and Test (EXECUTE)
```

## Phases to Execute

### 🔵 INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [ ] Reverse Engineering — SKIP
  - **Rationale**: 기존 AIDLC 산출물 참조로 충분
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (COMPLETED)
- [x] Workflow Planning (IN PROGRESS)
- [ ] Application Design — EXECUTE
  - **Rationale**: 새로운 컴포넌트(AutoReview 도메인), 서비스 레이어, 외부 연동 설계 필요
- [ ] Units Generation — EXECUTE
  - **Rationale**: Backend(Java+Python) + Frontend + 외부연동으로 최소 2~3 Unit 분리 필요

### 🟢 CONSTRUCTION PHASE (Per-Unit)
- [ ] Functional Design — EXECUTE (per-unit)
  - **Rationale**: 새 DB 스키마, 비동기 처리 로직, GitLab API 연동 등 상세 설계 필요
- [ ] NFR Requirements — EXECUTE (per-unit)
  - **Rationale**: 비동기 처리, 재시도, 동시 처리 10건, 5분 이내 처리 등 NFR 존재
- [ ] NFR Design — SKIP
  - **Rationale**: NFR Requirements에서 패턴 결정 후 Code Generation에서 직접 반영 가능한 수준
- [ ] Infrastructure Design — SKIP
  - **Rationale**: 기존 ai-driven-hub 인프라(Docker Compose, DB) 활용, 별도 인프라 변경 불필요
- [ ] Code Generation — EXECUTE (per-unit, ALWAYS)
  - **Rationale**: 구현 필수
- [ ] Build and Test — EXECUTE (ALWAYS)
  - **Rationale**: 빌드 및 테스트 필수

### 🟡 OPERATIONS PHASE
- [ ] Operations — PLACEHOLDER

## Proposed Unit Structure

| Unit | 이름 | 범위 | 기술 |
|---|---|---|---|
| Unit AR-1 | AutoReview Backend | Webhook 수신, GitLab 연동, AI 분석, 비동기 처리, 데이터 저장, 설정 관리 API | Java + Python |
| Unit AR-2 | AutoReview Frontend | 설정 관리 UI, 대시보드 (이력/상세/통계/검색), 피드백 UI, 알림 | React/TypeScript |

> Unit 분리는 Application Design 후 Units Generation에서 확정합니다.

## Per-Unit Stage Matrix

| Stage | Unit AR-1 (Backend) | Unit AR-2 (Frontend) |
|---|---|---|
| Functional Design | EXECUTE | EXECUTE |
| NFR Requirements | EXECUTE | SKIP |
| Code Generation | EXECUTE | EXECUTE |

## Success Criteria
- **Primary Goal**: GitLab MR에 `AI-REVIEW-REQ` 라벨 추가 시 AI 자동 리뷰 수행 및 코멘트 작성
- **Key Deliverables**: Webhook API, AI 분석 파이프라인, GitLab 코멘트 작성, 대시보드, 아리톡 알림
- **Quality Gates**: Webhook 수신 → 코멘트 작성 E2E 동작, 재시도 로직 검증, 대시보드 CRUD 동작
