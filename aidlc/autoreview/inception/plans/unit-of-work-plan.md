# AutoReview — Unit of Work Plan

## Plan Checklist
- [x] 1. Unit 경계 정의
- [x] 2. Unit별 책임 및 기술 스택 할당
- [x] 3. Unit 간 의존성 분석
- [x] 4. Story-Unit 매핑
- [x] 5. 실행 순서 결정

## Unit 분리 기준
- **기술 스택 경계**: Java Backend + Python Backend vs React Frontend
- **배포 독립성**: Backend은 기존 모노레포 내 패키지 추가, Frontend도 기존 모노레포 내 페이지 추가
- **개발 병렬성**: Backend API 완성 후 Frontend 개발 가능하나, Mock API로 병렬 진행도 가능

## 결정 사항
- Unit 2개: Backend (Java+Python), Frontend (React)
- 실행 순서: Unit AR-1 (Backend) 선행 → Unit AR-2 (Frontend) 후행
- 기존 ai-driven-hub 모노레포 구조에 추가 (별도 프로젝트 아님)
