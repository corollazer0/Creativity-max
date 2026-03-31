# Air-Gap Agent Orchestrator - Ideation

## 배경

- **환경**: 금융권 폐쇄망
- **기술 스택**: Vue.js + Spring Boot (2년간 SI 개발, 다수 담당자가 느슨한 표준으로 운영)
- **인프라**: Claude Code CLI → LiteLLM Proxy → GLM 4.7/5.1, GPT-OSS-120B
- **패키지**: 내부 미러를 통해 npm/maven 패키지 설치 가능
- **Claude Code**: 최신 버전 반영 가능

## 목적

1. Vitest, Spring Boot Test 등 테스트 도구 + 에이전트를 활용하여 **생산성과 품질 향상**
2. 프로젝트에 맞는 **커스텀 서브에이전트를 생성하는 오케스트레이터 에이전트** 구축
3. 이 오케스트레이터를 폐쇄망 내부에 반입하여 내부 모델(GLM, GPT-OSS)에 연결하여 활용

## 핵심 설계 결정

### Q1: 오케스트레이터 동작 방식

**결론: 하이브리드 (자동 분석 + 대화형 보정)**

이유:
- 2년간 쌓인 코드베이스가 크고, 담당자마다 스타일이 다름
- 자동 분석만으로는 프로젝트 컨텍스트(업무 도메인, 팀 관행)를 다 잡을 수 없음
- 반대로 순수 대화형은 담당자가 매번 설명해야 하는 부담

**동작 흐름:**
```
1단계: 프로젝트 스캔 (자동)
   - 디렉토리 구조, 기존 테스트, 설정 파일, 코드 패턴 분석
   - 프레임워크/라이브러리 버전 탐지
   - 기존 코딩 컨벤션 추출

2단계: 분석 리포트 생성 (자동)
   - "이 프로젝트에는 이런 에이전트가 필요합니다" 제안
   - 각 에이전트의 역할, 도구, 프롬프트 초안 제시

3단계: 사용자 보정 (대화형)
   - 담당자가 리포트를 검토하고 조정
   - "우리 팀은 이런 패턴을 더 쓴다" 등 피드백 반영

4단계: 서브에이전트 .md 파일 생성 (자동)
   - .claude/agents/ 디렉토리에 최종 에이전트 파일 생성
```

### Q2: 서브에이전트 형태

Claude Code CLI 표준 커스텀 에이전트 (`.claude/agents/*.md`)

**에이전트 파일 구조:**
```markdown
---
name: agent-id
description: 에이전트 설명
tools: Read, Grep, Glob, Bash, Edit, Write
model: inherit          # LiteLLM을 통해 내부 모델 사용
maxTurns: 20
---

시스템 프롬프트 (마크다운)
```

**저장 위치:**
- `.claude/agents/` — 프로젝트 레벨 (팀 공유, 버전 관리)

---

## 아키텍처

```
air-gap-agent/
├── IDEATION.md                    # 이 문서
├── .claude/
│   └── agents/
│       └── orchestrator.md        # 오케스트레이터 에이전트
├── templates/                     # 서브에이전트 템플릿
│   ├── vue-vitest.md.hbs          # Vue + Vitest 에이전트 템플릿
│   ├── springboot-test.md.hbs     # Spring Boot Test 에이전트 템플릿
│   └── ...
├── analyzers/                     # 프로젝트 분석 스크립트
│   ├── scan-vue.sh                # Vue 프로젝트 구조 분석
│   ├── scan-springboot.sh         # Spring Boot 프로젝트 구조 분석
│   └── detect-conventions.sh      # 코딩 컨벤션 탐지
└── docs/
    └── usage.md                   # 사용 가이드
```

---

## 대화 기록

### 2026-03-31 - 초기 아이디에이션

**논의 사항:**
- 오케스트레이터 동작 방식: 하이브리드(자동 분석 + 대화형) 채택
- 서브에이전트 형태: Claude Code 표준 `.claude/agents/*.md`
- 패키지/CLI: 최신 버전 반영 가능 확인

**결정 사항:**
- 서브에이전트 4개: FE 개발, FE 품질, BE 개발, BE 품질
- 기본 모델: GLM 4.7
- 분석 전략: 3단계 점진적 스캔 (뼈대 → 샘플링 → 포커스)

**다음 논의 필요:**
- [ ] 4개 서브에이전트 각각의 구체적 역할/도구/프롬프트 설계
- [ ] 오케스트레이터 에이전트의 프롬프트 설계
- [ ] 폐쇄망 반입 패키징 방식
- [ ] GLM 4.7 특성에 맞춘 프롬프트 튜닝 전략
