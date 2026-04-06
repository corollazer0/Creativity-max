---
name: frontend-guidelines
description: 프론트엔드 코드 작성 시 참조하는 품질 가이드라인. React 최적화, 컴포넌트 패턴, Playwright 테스트, shadcn/ui, 웹 디자인 규칙을 포함합니다. React 컴포넌트 작성, 리뷰, 리팩토링, 테스트 작성 시 사용합니다.
user-invocable: false
---

# Frontend Guidelines

React/Next.js 코드 작성, 리뷰, 리팩토링 시 이 가이드라인을 참조합니다.

## 포함된 가이드라인

### 1. React Best Practices (CRITICAL~LOW, 64개 규칙)

| 우선순위 | 카테고리 | 영향도 |
|---------|---------|--------|
| 1 | Waterfall 제거 | CRITICAL |
| 2 | Bundle Size 최적화 | CRITICAL |
| 3 | Server-Side 성능 | HIGH |
| 4 | Client-Side Data Fetching | MEDIUM-HIGH |
| 5 | Re-render 최적화 | MEDIUM |
| 6 | Rendering 성능 | MEDIUM |
| 7 | JavaScript 성능 | LOW-MEDIUM |
| 8 | Advanced 패턴 | LOW |

상세: [react-best-practices/SKILL.md](../react-best-practices/SKILL.md)

### 2. Composition Patterns

- boolean prop 남용 방지 → compound component 사용
- Context를 통한 상태 공유
- React 19 API 변경사항 (forwardRef 제거 등)

상세: [composition-patterns/SKILL.md](../composition-patterns/SKILL.md)

### 3. Playwright Best Practices

- 로케이터, 어서션, 픽스처, POM
- 인증, 네트워크 모킹, 모바일 테스트
- CI/CD, Docker, 병렬 실행

상세: [playwright-best-practices/SKILL.md](../playwright-best-practices/SKILL.md)

### 4. shadcn/ui

- `components/ui/`는 직접 수정하지 않고 wrapper 생성
- CLI(`npx shadcn@latest add`)로 설치
- `cn()` 유틸리티로 클래스 병합

상세: [shadcn-ui/SKILL.md](../shadcn-ui/SKILL.md)

### 5. Web Design Guidelines

- 시맨틱 HTML, 접근성, UX 패턴

상세: [web-design-guidelines/SKILL.md](../web-design-guidelines/SKILL.md)
