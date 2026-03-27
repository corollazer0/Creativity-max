# 하네스 엔지니어링 전략

> 어떤 프로젝트에서든 맥락을 분석하여 최적의 하네스를 생성하는 전략과 프롬프트
> 버전: 3.0.0 (Anthropic 공식 문서 및 아티클 기반)

---

## 이 전략의 근거

이 문서는 **Anthropic 공식 자료를 최우선**으로 하여 작성되었습니다.

| 출처 | 유형 | 핵심 원칙 |
|------|------|-----------|
| [Anthropic: Best Practices for Claude Code](https://code.claude.com/docs/en/best-practices) | **공식 문서** | 검증이 최고 레버리지, Explore→Plan→Implement→Commit |
| [Anthropic: Effective Harnesses for Long-Running Agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | **공식 아티클** | 초기화 에이전트 + 진행 상황 파일 패턴 |
| [Anthropic: Agent Skills](https://claude.com/blog/equipping-agents-for-the-real-world-with-agent-skills) | **공식 아티클** | Progressive Disclosure, 스킬 평가 기반 개발 |
| [HumanLayer: Harness Engineering](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents) | 서드파티 | "Bias toward shipping" — 참고용 (공식과 충돌 시 Anthropic 우선) |

### v2 → v3 주요 수정 사항

> v2는 HumanLayer 권장사항에 과도하게 의존하여 Anthropic 공식 가이드와 충돌하는 부분이 있었습니다.

| 항목 | v2 (HumanLayer 기반) | v3 (Anthropic 공식 기반) | 근거 |
|------|---------------------|------------------------|------|
| `/init` 사용 | ❌ 금지 | ✅ **권장** (생성 후 리파인) | Anthropic: "Run `/init` to generate a starter CLAUDE.md, then refine" |
| 코드 스타일 | 린터에 100% 위임 | ✅ **기본값과 다르면 포함** | Anthropic: "Code style rules that differ from defaults" → Include |
| 에이전트 역할 | 컨텍스트 격리만 | ✅ **역할 특화도 유효** | Anthropic 공식 예시: `security-reviewer` 에이전트 |
| CLAUDE.md 길이 | 60줄 이하 | ✅ **숫자 제한 없음** | Anthropic: "짧고 읽기 쉽게". 판단 기준은 줄 수가 아닌 "제거해도 실수 안 하는가?" |
| 검증 (Verification) | 별도 언급 없음 | ✅ **가장 높은 레버리지** | Anthropic: "This is the single highest-leverage thing you can do" |
| 워크플로우 | Discover→Design→Generate | ✅ **Explore→Plan→Implement→Commit** | Anthropic 공식 4-Phase 워크플로우 |

---

## 핵심 제약: 컨텍스트 윈도우

> **"Most best practices are based on one constraint: Claude's context window fills up fast, and performance degrades as it fills."**
> — Anthropic 공식 문서

모든 하네스 설계 결정의 근본 제약은 컨텍스트 윈도우입니다.
대화 메시지, 읽은 파일, 명령 출력 모두 컨텍스트를 소비합니다.
컨텍스트가 차면 성능이 저하되고, 초기 지시를 "잊기" 시작합니다.

**따라서 하네스 엔지니어링의 모든 결정은 "컨텍스트 효율성"을 기준으로 합니다.**

---

## 왜 "복사"가 아닌 "전략"인가

```
                   복사 접근법                    전략 접근법
              ┌─────────────────┐          ┌─────────────────┐
              │  React 템플릿    │          │  프로젝트 맥락   │
              │  Vue 템플릿      │   vs     │       ↓         │
              │  Spring 템플릿   │          │  전략 프로세스    │
              │       ↓         │          │       ↓         │
              │  복사 → 수정     │          │  맞춤 하네스 생성 │
              └─────────────────┘          └─────────────────┘

문제:                                     이점:
- 맥락 불일치 (80% 수정 필요)              - 프로젝트에 100% 최적화
- 불필요한 규칙 포함                       - 필요한 것만 포함
- 템플릿 유지보수 부담                     - 전략은 변하지 않음
- 프로젝트가 변하면 다시 복사              - 맥락이 변하면 재생성
```

### 복사가 유효한 경우

프로젝트 맥락과 무관하게 보편적인 항목은 **빌딩블록으로 재사용**이 유효합니다:

| 보편적 빌딩블록 | 이유 |
|----------------|------|
| 보안 규칙 (XSS, SQLi, CSRF) | OWASP Top 10은 기술 스택과 무관 |
| 접근성 기준 (WCAG 2.2) | 웹 표준은 프레임워크와 무관 |
| Git 컨벤션 (conventional commits) | 팀/프로젝트 독립적 |
| 코드 리뷰 체크리스트 골격 | 심각도 분류 체계는 보편적 |

---

## 전략 개요: Anthropic 공식 워크플로우 기반

```
Phase 1: 최소 기반 (Minimal Foundation)
  → /init으로 CLAUDE.md 초안 생성 → 리파인 + Settings 설정
  → 이것만으로 시작. 나머지는 아직 만들지 않음.

Phase 2: 반응적 확장 (Reactive Extension)
  → 실제 사용 중 문제/반복이 발생하면 그때 Rules, Skills 추가
  → "이 실수가 다시 발생하지 않으려면?" → 하네스로 해결

Phase 3: 구조적 분리 (Structural Separation)
  → 컨텍스트 오염이 심해지면 Agent로 분리
  → 외부 연동이 필요하면 MCP 추가
  → 자동화가 필요하면 Hook 추가
```

> **핵심**: Phase 2, 3은 "계획해서" 하는 것이 아니라,
> "문제가 발생해서" 하는 것입니다.

---

## Phase 1: 탐색 (Explore)

### Anthropic 공식 워크플로우: Explore → Plan → Implement → Commit

Anthropic은 모든 작업에 4단계 워크플로우를 권장합니다:

| 단계 | 모드 | 설명 |
|------|------|------|
| **Explore** | Plan Mode | 파일을 읽고 질문에 답함. 변경 없음 |
| **Plan** | Plan Mode | 상세 구현 계획 작성. Ctrl+G로 편집 가능 |
| **Implement** | Normal Mode | 계획에 따라 코딩 + 검증 |
| **Commit** | Normal Mode | 설명적 커밋 메시지 + PR |

> **주의**: Plan Mode는 유용하지만 오버헤드가 있습니다.
> 범위가 명확하고 변경이 작은 작업(오타 수정, 로그 추가, 변수 이름 변경)은
> 바로 실행하세요. 한 문장으로 diff를 설명할 수 있다면 계획을 건너뛰세요.

### 자동 분석 대상

| 분석 대상 | 확인 파일 | 추출 정보 |
|-----------|----------|-----------|
| 프레임워크 | `package.json`, `build.gradle`, `pom.xml`, `Cargo.toml`, `go.mod` | 프레임워크, 언어, 버전 |
| 빌드 도구 | `vite.config.*`, `next.config.*`, `webpack.config.*` | 빌드 명령, 개발 서버 |
| 테스트 | `jest.config.*`, `vitest.config.*`, `pytest.ini` | 테스트 프레임워크, 실행 명령 |
| 린트/포맷 | `.eslintrc.*`, `prettier.config.*`, `biome.json` | 기존 규칙 |
| 타입 시스템 | `tsconfig.json`, 타입 디렉토리 | strict 모드, 타입 전략 |
| 디렉토리 구조 | `src/`, `app/`, `pages/` | 아키텍처 패턴 |
| 기존 하네스 | `.claude/`, `CLAUDE.md` | 이미 설정된 하네스 |
| CI/CD | `.github/workflows/`, `Jenkinsfile` | 파이프라인 규칙 |

### 탐색 결과 포맷

```markdown
## 프로젝트 프로필

| 항목 | 값 |
|------|---|
| 언어 | TypeScript / Java / Python / ... |
| 프레임워크 | Next.js 15 / Vue 3 / Spring Boot 3.3 / ... |
| 빌드 도구 | Vite / Gradle / Maven / ... |
| 테스트 | Vitest / Jest / JUnit 5 / ... |
| 상태 관리 | Zustand / Pinia / Redux / ... |
| 스타일링 | Tailwind / SCSS / CSS Modules / ... |
| CI/CD | GitHub Actions / Jenkins / ... |
| 린트 | ESLint / Spotless / ... |
| 아키텍처 | App Router / 도메인 기반 / 모노레포 / ... |
| 팀 규모 | 1인 / 소규모(2-5) / 중규모(6-20) / 대규모(20+) |

## 기존 하네스 상태
- [ ] CLAUDE.md 존재 여부
- [ ] .claude/ 디렉토리 존재 여부
- [ ] .mcp.json 존재 여부
- [ ] 기존 rules/skills/agents 존재 여부
```

---

## Phase 2: 설계 (Design)

### 하네스 필요도 판단 매트릭스

| 하네스 | 항상 필요 | 조건부 필요 | 조건 |
|--------|:---------:|:----------:|------|
| **CLAUDE.md** | **O** | | 모든 프로젝트에 기본 |
| **Rules** | | O | 파일 유형이 3종 이상이거나, CLAUDE.md가 길어질 때 |
| **Skills** | | O | 반복 생성 패턴이 있을 때 (컴포넌트, API, 엔티티) |
| **Agents** | | O | 코드 리뷰, 보안 검토, 리서치 등 독립 작업 필요 시 |
| **Hooks** | | O | 예외 없이 매번 실행되어야 하는 자동화가 필요할 때 |
| **MCP** | | O | 외부 서비스(GitHub, DB, Figma, 이슈 트래커) 연동 시 |
| **Settings** | **O** | | 권한 설정은 모든 프로젝트에 기본 |

### 우선순위 결정

```
1단계 (즉시): CLAUDE.md + Settings
  → /init으로 초안 생성 → 리파인 (프로젝트별 맞춤)
  → 이것만으로도 Claude의 행동이 크게 개선
  → 판단 기준: "이 줄을 제거하면 Claude가 실수할까?" → 아니면 삭제

2단계 (문제 발생 시): Rules
  → CLAUDE.md가 길어지거나, 특정 파일 유형에서 반복 실수 발생 시
  → Progressive Disclosure: 조건부 규칙은 별도 파일로 분리

3단계 (반복 패턴 감지 시): Skills
  → "또 같은 구조의 파일을 만들었네" → 스킬로 추출
  → Progressive Disclosure: 메타데이터만 항상 로드, 본문은 관련될 때만

4단계 (독립 작업 필요 시): Agents
  → 컨텍스트 격리 + 역할 특화 모두 유효
  → 리서치, 코드 리뷰, 보안 검토 등
  → 도구(tools)와 모델(model) 제한으로 비용 최적화 가능

5단계 (필요 시): Hooks + MCP
  → Hook: "매번 예외 없이" 실행되어야 하는 것 (CLAUDE.md는 권고, Hook은 강제)
  → MCP: 외부 서비스 연동
```

> **중요**: 2~5단계는 시간 순서가 아니라, 각 문제가 발생하는 순서입니다.
> 문제가 없으면 1단계에서 멈춰도 됩니다.

---

## Phase 3: 생성 (Generate)

### CLAUDE.md 생성 전략

> **Anthropic 공식**: `/init`을 실행하여 starter CLAUDE.md를 생성한 뒤, 시간을 두고 리파인하세요.

> **Anthropic 공식**: "For each line, ask: Would removing this cause Claude to make mistakes? If not, cut it. Bloated CLAUDE.md files cause Claude to ignore your actual instructions!"

#### CLAUDE.md 포함/제외 기준 (Anthropic 공식)

| ✅ 포함 | ❌ 제외 |
|---------|---------|
| Claude가 추측할 수 없는 Bash 명령 | Claude가 코드를 읽으면 알 수 있는 것 |
| **기본값과 다른 코드 스타일 규칙** | Claude가 이미 아는 표준 언어 규칙 |
| 테스트 지침 및 선호하는 테스트 러너 | 상세 API 문서 (링크로 대체) |
| 저장소 에티켓 (브랜치 네이밍, PR 컨벤션) | 자주 변경되는 정보 |
| 프로젝트 특화 아키텍처 결정 | 긴 설명이나 튜토리얼 |
| 개발 환경 특이사항 (필수 환경 변수) | 파일별 코드베이스 설명 |
| 흔한 함정이나 비직관적 동작 | "깨끗한 코드를 작성하라" 같은 자명한 규칙 |

#### CLAUDE.md 구조

```markdown
# 프로젝트명

## 기술 스택
← 프레임워크, 주요 라이브러리 (3~5줄)

## 프로젝트 목적
← 이 프로젝트가 무엇을 하는지 (1~2줄)

## 실행 방법
← 빌드, 테스트, 린트 명령 (5줄 이내)

## 코드 스타일
← 기본값과 **다른** 규칙만 기술
← 예: "ES modules (import/export) 사용, CommonJS (require) 사용 금지"
← 예: "가능하면 destructure import (import { foo } from 'bar')"

## 핵심 규칙
← 보편적으로 적용되는 규칙만
← 주의해야 할 함정, 비직관적 동작

## 참고 문서
← 세부 규칙은 별도 파일로 분리, 여기서는 경로만 참조
← @docs/architecture.md
```

#### CLAUDE.md가 제대로 작동하지 않을 때

| 증상 | 원인 | 해결 |
|------|------|------|
| 규칙을 무시함 | 파일이 너무 길어 규칙이 묻힘 | 과감하게 정리 (prune) |
| CLAUDE.md에 답이 있는 질문을 함 | 표현이 모호함 | 명확하게 재작성 |
| 특정 규칙 미준수 | 강조 부족 | "IMPORTANT" 또는 "YOU MUST" 추가 |

> **Anthropic**: "CLAUDE.md를 코드처럼 취급하세요. 문제가 발생하면 리뷰하고,
> 정기적으로 정리하고, Claude의 행동이 실제로 변하는지 관찰하여 테스트하세요."

### Rules 생성 전략

디렉토리 구조에서 파일 유형을 분류하고, 유형별 규칙 파일 생성:

```
src/components/ 존재 → rules/components.md (paths: "src/components/**")
src/api/ 존재       → rules/api.md (paths: "src/api/**")
src/hooks/ 존재     → rules/hooks.md (paths: "src/hooks/**")
src/stores/ 존재    → rules/state-management.md (paths: "src/stores/**")
tests/ 존재         → rules/testing.md (paths: "tests/**", "**/*.test.*")
```

### Skills 생성 전략

> **Anthropic 공식**: Skills는 Progressive Disclosure 모델을 사용합니다.
> 1단계: 메타데이터(name/description)만 항상 로드
> 2단계: 관련될 때 SKILL.md 본문 로드
> 3단계: 필요 시 번들된 보조 파일 로드

#### 스킬 개발 베스트 프랙티스 (Anthropic 공식)

1. **평가 기반 개발**: 대표적 작업을 실행하여 역량 격차를 먼저 식별
2. **점진적 구축**: 에이전트가 "어려워하거나 추가 컨텍스트가 필요한" 부분에서 시작
3. **관찰 기반 반복**: Claude가 실제로 스킬을 어떻게 사용하는지 모니터링하고 개선
4. **메타데이터 명확성**: name/description이 트리거 결정에 사용되므로 정확하게 작성

| 감지 신호 | 생성할 스킬 |
|-----------|------------|
| components/ 디렉토리 + 3개 이상 컴포넌트 | `component-gen` |
| API 라우트/컨트롤러 패턴 | `api-gen` |
| 엔티티/모델 패턴 | `entity-gen` |
| 반복 워크플로우 (이슈 수정 → 테스트 → PR) | `fix-issue` (disable-model-invocation: true) |

#### 스킬 vs CLAUDE.md 판단 기준

| 조건 | CLAUDE.md | Skill |
|------|-----------|-------|
| 모든 세션에 필요 | ✅ | |
| 특정 작업에만 필요 | | ✅ |
| 도메인 지식 | | ✅ |
| 반복 워크플로우 | | ✅ |

### Agents 생성 전략

> **v3 수정**: v2에서는 "역할 특화 에이전트는 효과가 없다"고 했으나,
> Anthropic 공식 문서에 `security-reviewer` 에이전트 예시가 있습니다.
> **컨텍스트 격리와 역할 특화 모두 유효합니다.**

#### Anthropic 공식 에이전트 예시

```markdown
# .claude/agents/security-reviewer.md
---
name: security-reviewer
description: Reviews code for security vulnerabilities
tools: Read, Grep, Glob, Bash
model: opus
---
You are a senior security engineer. Review code for:
- Injection vulnerabilities (SQL, XSS, command injection)
- Authentication and authorization flaws
- Secrets or credentials in code
- Insecure data handling

Provide specific line references and suggested fixes.
```

#### 에이전트를 만들어야 하는 신호

| 신호 | 해결책 | 유형 |
|------|--------|------|
| 리서치 결과가 메인 대화를 오염시킴 | 리서치를 에이전트로 격리 | 컨텍스트 격리 |
| 대량 출력(테스트, 로그)이 컨텍스트를 소모 | 요약만 반환하는 에이전트 | 컨텍스트 격리 |
| 독립적인 병렬 작업이 필요 | 각 작업을 별도 에이전트로 | 컨텍스트 격리 |
| 보안 검토가 필요 | security-reviewer 에이전트 | 역할 특화 |
| 코드 리뷰가 필요 | code-reviewer 에이전트 (별도 컨텍스트에서 편향 없이) | 역할 특화 + 컨텍스트 격리 |

#### 에이전트를 만들지 말아야 하는 경우

| 충동 | 이유 |
|------|------|
| "각 Layer별 평가 에이전트를 만들자" | 과잉 분리. 하나의 에이전트가 충분 |
| "모든 가능한 역할을 미리 정의하자" | 선제적 최적화. 필요할 때만 추가 |
| "에이전트가 많을수록 좋다" | 오케스트레이션 비용 증가. 최소한으로 |

#### 비용 최적화 팁

```yaml
# 탐색 전용 에이전트: 저렴한 모델 사용
model: haiku
tools: Read, Grep, Glob  # 쓰기 권한 제외

# 품질 중심 에이전트: 강력한 모델 사용
model: opus
tools: Read, Grep, Glob, Bash  # 필요한 도구만
```

### Hooks 생성 전략

> **Anthropic 공식**: "Hook은 예외 없이 매번 실행되어야 하는 동작에 사용합니다.
> CLAUDE.md는 권고(advisory)이지만, Hook은 결정적(deterministic)이고 실행을 보장합니다."

| Hook 유형 | 사용 예 |
|-----------|---------|
| 파일 편집 후 | eslint 자동 실행 |
| 파일 쓰기 차단 | migrations 폴더 보호 |
| 커밋 전 | 타입 체크 실행 |

> **팁**: Claude에게 Hook을 만들어달라고 요청할 수 있습니다.
> "파일 수정 후 eslint를 실행하는 hook을 만들어줘"

---

## 검증: 가장 높은 레버리지 (Anthropic 공식)

> **"Give Claude a way to verify its work. This is the single highest-leverage thing you can do."**
> — Anthropic Best Practices

Claude는 자기 작업을 검증할 수 있을 때 극적으로 더 나은 성능을 보입니다.

### 검증 전략

| 전략 | Before | After |
|------|--------|-------|
| **검증 기준 제공** | "이메일 검증 함수 구현해줘" | "validateEmail 함수를 작성해. 테스트: user@example.com은 true, invalid는 false. 구현 후 테스트 실행해" |
| **UI 변경 시각적 검증** | "대시보드를 개선해" | "[스크린샷 붙여넣기] 이 디자인을 구현해. 결과 스크린샷을 찍고 원본과 비교해" |
| **근본 원인 해결** | "빌드 실패해" | "이 에러로 빌드 실패해: [에러]. 수정하고 빌드 성공 확인해. 에러 억제가 아닌 근본 원인 해결해" |

### 검증 수단

```
테스트 스위트 → 가장 강력한 검증
린터/타입체커 → 정적 검증
Bash 스크립트 → 출력 확인
스크린샷 비교 → UI 검증 (Chrome 확장)
서브에이전트 리뷰 → 엣지 케이스 발견
```

> **Anthropic**: "검증할 수 없으면 배포하지 마세요."

---

## 세션 관리 (Anthropic 공식)

### 컨텍스트 적극 관리

| 행동 | 언제 |
|------|------|
| `/clear` | 관련 없는 작업 사이에서 컨텍스트 리셋 |
| `/compact <지시>` | 컨텍스트 요약 (예: "/compact API 변경에 집중") |
| `/rewind` | 이전 체크포인트로 복원 |
| `Esc` | 즉시 중단 (컨텍스트 보존) |
| `Esc + Esc` | rewind 메뉴 열기 |

> **Anthropic**: "같은 이슈를 두 번 이상 수정했다면, 컨텍스트가 실패한 접근으로
> 오염된 것입니다. `/clear`하고 배운 것을 반영한 더 구체적인 프롬프트로 새로 시작하세요."

### 서브에이전트로 조사 위임

```
"서브에이전트를 사용하여 인증 시스템의 토큰 갱신 방식과
재사용 가능한 OAuth 유틸리티가 있는지 조사해줘"
```

서브에이전트는 별도 컨텍스트에서 탐색하고 요약만 반환합니다.
메인 대화의 컨텍스트를 소비하지 않습니다.

### Writer/Reviewer 패턴

| Session A (Writer) | Session B (Reviewer) |
|-------------------|---------------------|
| "API 엔드포인트에 rate limiter 구현해줘" | |
| | "rate limiter 구현을 리뷰해줘. 엣지 케이스, 레이스 컨디션, 기존 미들웨어 패턴 일관성 확인" |
| "리뷰 피드백 반영해줘: [Session B 출력]" | |

> 별도 세션에서 리뷰하면 Claude가 자기가 작성한 코드에 편향되지 않습니다.

---

## 모범 프롬프트: 하네스 엔지니어링 시작

### 기본 프롬프트 (전체 하네스 설정)

```
이 프로젝트의 하네스 엔지니어링을 시작합니다.

다음 순서로 진행하세요:

1. **탐색**: 프로젝트를 분석하세요.
   - package.json / build.gradle / pom.xml 등에서 기술 스택 파악
   - 디렉토리 구조 파악 (src/ 하위 구조)
   - 빌드/테스트/린트 명령 추출
   - 기존 .claude/, CLAUDE.md, .mcp.json 확인
   - 코드 패턴 분석 (주요 파일 5~10개 샘플링)

2. **프로필 보고**: 분석 결과를 테이블로 보고하세요.
   (언어, 프레임워크, 빌드 도구, 테스트, 상태 관리, 아키텍처 등)

3. **설계 제안**: 이 프로젝트에 필요한 하네스 구성을 제안하세요.
   - CLAUDE.md에 들어갈 내용
   - Rules (파일 유형별 규칙)
   - Skills (반복 패턴 자동화)
   - Agents (역할 분리가 필요한 경우)
   - Settings (권한 설정)
   - Hooks (자동화가 필요한 경우)
   - MCP (외부 서비스 연동이 필요한 경우)
   각 항목에 대해 "필요/불필요"와 이유를 함께 설명하세요.

4. **승인 후 생성**: 제가 승인하면 파일을 생성하세요.
   불필요하다고 판단한 것은 생성하지 마세요.
```

### 단계별 프롬프트 (점진적 설정)

#### 1단계: 기초 설정

```
/init을 실행하여 CLAUDE.md 초안을 생성하고,
프로젝트를 분석하여 다음을 리파인하세요:

- Claude가 추측할 수 없는 빌드/테스트 명령
- 기본값과 다른 코드 스타일 규칙
- 프로젝트 특화 아키텍처 결정
- 흔한 함정이나 비직관적 동작

또한 .claude/settings.json에서 이 프로젝트에서
안전하게 허용할 수 있는 도구 권한을 설정하세요.

판단 기준: "이 줄을 제거하면 Claude가 실수할까?" → 아니면 삭제
```

#### 2단계: 규칙 분리

```
현재 CLAUDE.md가 너무 길거나, 파일 유형별 세부 규칙이 필요합니다.
프로젝트의 디렉토리 구조를 분석하고 .claude/rules/ 하위에
파일 유형별 규칙 파일을 생성하세요.

각 규칙 파일에는 paths 조건을 포함하여 해당 파일 작업 시에만 로드되게 하세요.
```

#### 3단계: 스킬 추가

```
이 프로젝트에서 반복적으로 생성하는 코드 패턴을 분석하세요.
(컴포넌트, API, 모델, 테스트 등)

패턴이 있다면 .claude/skills/ 에 생성 스킬을 만들어주세요.
패턴이 없다면 현재는 불필요하다고 알려주세요.
```

#### 4단계: 에이전트 추가

```
이 프로젝트에서 독립된 작업이 필요한 경우를 분석하세요.
(코드 리뷰, 보안 검토, 성능 분석, 리서치 등)

필요한 경우 .claude/agents/ 에 에이전트를 정의하세요.
에이전트에는 구체적인 체크리스트, 사용할 도구(tools), 모델(model)을 포함하세요.
```

### 기존 프로젝트 마이그레이션 프롬프트

```
이 프로젝트에 이미 .claude/ 설정이 있습니다.
현재 하네스를 분석하고 다음을 진행하세요:

1. 현재 하네스 상태 보고 (무엇이 있고, 무엇이 빠져있는지)
2. 개선점 제안 (추가/수정/삭제 필요한 항목)
3. 승인 후 개선 적용
```

### 모노레포 프롬프트

```
이 모노레포의 하네스 엔지니어링을 시작합니다.

1. 모노레포 구조 분석 (packages/, apps/ 등)
2. 각 패키지/앱의 기술 스택 파악
3. 루트 레벨 CLAUDE.md (공통 규칙)
4. 패키지별 .claude/rules/ (패키지 특화 규칙, paths 조건부)
5. 공통 Skills/Agents (루트 .claude/)
6. 패키지별 Skills (필요 시 packages/<name>/.claude/skills/)

구조를 먼저 보고해주세요.
```

---

## 장기 실행 에이전트 패턴 (Anthropic 공식)

복수 세션에 걸친 장기 작업을 위한 Anthropic 공식 패턴:

### 초기화 에이전트 (Initializer Agent)

첫 세션에서 기반 인프라를 설정합니다:

| 생성물 | 목적 |
|--------|------|
| `init.sh` | 환경 설정 및 서버 실행 스크립트 |
| `claude-progress.txt` | 에이전트 작업 이력 문서 |
| 기능 목록 (JSON) | 구현할 기능의 상세 스펙 + 통과/실패 상태 |
| 초기 git commit | 프로젝트 기준선 |

> **Anthropic**: JSON이 Markdown보다 모델의 부적절한 수정/덮어쓰기 가능성이 낮습니다.

### 코딩 에이전트 (각 후속 세션)

매 세션의 시작 루틴:

1. `pwd`로 작업 디렉토리 확인
2. 진행 상황 파일 + git 이력 읽기
3. 기능 목록에서 미완료 기능 하나 선택
4. `init.sh`로 개발 서버 시작
5. 기본 E2E 검증 테스트 실행
6. 기능 하나를 점진적으로 구현
7. 설명적 커밋 메시지로 커밋
8. 진행 문서 업데이트

> **핵심 규칙**: 한 세션에 한 기능만. 절대 "완료"라고 표시하기 전에 검증.

---

## 피해야 할 흔한 실패 패턴 (Anthropic 공식)

| 패턴 | 문제 | 해결 |
|------|------|------|
| **Kitchen Sink 세션** | 한 세션에 관련 없는 작업을 섞음 | `/clear`로 작업 간 컨텍스트 리셋 |
| **반복 수정** | 같은 문제를 2번 이상 수정 시도 | `/clear`하고 더 구체적인 프롬프트로 재시작 |
| **과도한 CLAUDE.md** | 너무 길어서 중요한 규칙이 묻힘 | 과감하게 정리. Hook으로 전환 가능 |
| **검증 없는 신뢰** | 그럴듯해 보이지만 엣지 케이스 미처리 | 항상 검증 수단 제공 (테스트, 스크립트, 스크린샷) |
| **무한 탐색** | 범위 없는 "조사해줘"로 컨텍스트 소진 | 범위를 좁히거나 서브에이전트 사용 |

---

## 전략의 핵심 원칙 요약

### 1. 검증 우선 (Verification First) — Anthropic

```
❌ "구현해줘" (검증 수단 없음)
✅ "구현하고 테스트를 작성해서 실행해. 실패하면 고쳐"
```

> "This is the single highest-leverage thing you can do." — Anthropic

### 2. 탐색 → 계획 → 실행 → 커밋 (Explore → Plan → Implement → Commit) — Anthropic

```
❌ 바로 코딩 시작
✅ Plan Mode에서 탐색 → 계획 작성 → Normal Mode에서 구현 → 커밋
```

### 3. 컨텍스트 적극 관리 (Aggressive Context Management) — Anthropic

```
❌ 긴 세션에서 계속 대화
✅ 작업 사이에 /clear, 탐색은 서브에이전트로, 정기적으로 /compact
```

### 4. 반응적 엔지니어링 (Reactive Engineering)

```
❌ "완벽한 하네스를 먼저 설정하고 개발을 시작하자"
✅ "CLAUDE.md만 쓰고 바로 개발하자. 문제가 생기면 하네스를 추가하자"
```

### 5. Progressive Disclosure (점진적 노출) — Anthropic

```
❌ CLAUDE.md에 모든 규칙을 다 넣기
✅ CLAUDE.md는 핵심만, 세부 규칙은 Rules/Skills로 → 필요 시에만 로드
```

### 6. 구체적 프롬프트 (Specific Context) — Anthropic

```
❌ "foo.py 테스트 추가해줘"
✅ "foo.py에서 로그아웃 상태의 엣지 케이스 테스트를 작성해. mock 사용하지 마."
```

### 진화 패턴

```
Day 1:    /init → CLAUDE.md 리파인 + Settings
             ↓
"같은 실수 반복" → Rule 추가 (해당 파일 유형에만)
             ↓
"같은 구조 반복 생성" → Skill 추가
             ↓
"탐색/리뷰가 대화를 오염" → Agent 추가 (격리 + 역할)
             ↓
"예외 없이 매번 실행" → Hook 추가 (강제 자동화)
             ↓
"외부 서비스 필요" → MCP 추가
```

---

## 보편적 체크리스트 (빌딩블록)

맥락 기반 생성을 하되, 아래 항목은 **누락 방지용 체크리스트**로 참조합니다.
프로젝트에 해당하지 않는 항목은 건너뜁니다.

### 보안 (모든 프로젝트)

```
□ XSS 방지 (innerHTML, dangerouslySetInnerHTML 사용 제한)
□ SQL Injection 방지 (파라미터 바인딩 필수)
□ CSRF 보호 (설정 여부 및 근거)
□ 인증 토큰 저장 (httpOnly cookie 권장)
□ 민감 정보 로깅 금지 (API Key, 비밀번호 마스킹)
□ 의존성 취약점 검사 (npm audit / gradle dependencyCheck)
□ CORS 허용 도메인 명시 (와일드카드 금지)
□ 환경변수로 시크릿 관리 (코드 하드코딩 금지)
```

### 접근성 (프론트엔드 프로젝트)

```
□ 시맨틱 HTML (div 남용 금지)
□ 이미지 alt 텍스트
□ 키보드 접근성 (focus-visible)
□ 색상 대비율 4.5:1 (AA)
□ aria-label (커스텀 위젯)
□ html lang 속성
□ skip link
□ prefers-reduced-motion
```

### 성능 (프론트엔드 프로젝트)

```
□ 번들 사이즈 모니터링 (500KB 초과 청크 경고)
□ 코드 분할 (라우트별 lazy loading)
□ 이미지 최적화 (width/height, loading="lazy")
□ barrel export 회피
□ 대규모 리스트 가상 스크롤
```

### 코드 품질 (모든 프로젝트)

```
□ 타입 안전성 (strict mode, any 사용 최소화)
□ 에러 처리 (빈 catch 금지, 전역 에러 핸들러)
□ 테스트 존재 (최소한 핵심 로직)
□ 린트/포맷 설정 존재
□ 200줄 초과 파일 모니터링
```

---

## 참고 자료

### Anthropic 공식 자료 (최우선 근거)
- [Best Practices for Claude Code](https://code.claude.com/docs/en/best-practices) — 공식 베스트 프랙티스
- [Effective Harnesses for Long-Running Agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) — 장기 실행 에이전트 하네스
- [Agent Skills](https://claude.com/blog/equipping-agents-for-the-real-world-with-agent-skills) — 스킬 아키텍처 및 개발 가이드
- [Skills Documentation](https://code.claude.com/docs/en/skills) — 스킬 공식 문서
- [Subagents Documentation](https://code.claude.com/docs/en/sub-agents) — 서브에이전트 공식 문서
- [Hooks Guide](https://code.claude.com/docs/en/hooks-guide) — 후크 가이드
- [Memory (CLAUDE.md)](https://code.claude.com/docs/en/memory) — CLAUDE.md 공식 문서

### 서드파티 참고 자료 (참고용)
- [HumanLayer: Harness Engineering](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents) — "Bias toward shipping" 원칙
- [HumanLayer: Writing a Good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) — CLAUDE.md 작성 팁

### 프로젝트 내 문서
- [04-claude-directory-reference.md](./04-claude-directory-reference.md) — .claude 전체 레퍼런스
- [05-framework-best-practices.md](./05-framework-best-practices.md) — 프레임워크별 예시 (**참고만, 그대로 복사하지 말 것**)
