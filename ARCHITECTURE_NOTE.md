# Architecture Note

## Current Implementation Status
- 현재 기본 실행 엔트리는 [src/main.tsx](/j:/Hot/_Code/Codex/04_/Scale/src/main.tsx)이며, React 앱 셸 안에서 실제 모노코드 앱을 마운트합니다.
- 앱 코어는 여전히 `browser ES modules`로 유지하고, React는 `mount/unmount`와 Vite 개발 환경을 제공하는 얇은 호스트 역할을 맡습니다.
- [src/bootstrap-app.js](/j:/Hot/_Code/Codex/04_/Scale/src/bootstrap-app.js)가 React, 정적 엔트리, 호환 엔트리를 공통으로 묶는 부트스트랩 계층입니다.

## Why It Differs From PLAN.md
- `PLAN.md`의 장기 아키텍처 목표는 `Vite + React + TypeScript`입니다.
- 현재는 `Vite + React` 셸까지는 연결했지만, 도메인/오디오/UI 코어는 아직 JavaScript 모듈입니다.
- 이는 이미 검증된 렌더링/오디오 코어를 보존한 채 개발 서버와 배포 경로를 React/Vite 쪽으로 먼저 맞추기 위한 절충안입니다.

## What Has Been Aligned
- 모듈 경계는 가능한 한 `domain / adapters / visual / audio / ui` 방향으로 맞추고 있습니다.
- 실제로 순수 도메인 모델/검증 로직은 [src/domain/tuning-model.js](/j:/Hot/_Code/Codex/04_/Scale/src/domain/tuning-model.js)로 분리했습니다.
- UI도 상태, 렌더링, playback을 분리했고, 진입점은 모두 [src/bootstrap-app.js](/j:/Hot/_Code/Codex/04_/Scale/src/bootstrap-app.js)를 통해 같은 코어를 사용합니다.
- [src/main.js](/j:/Hot/_Code/Codex/04_/Scale/src/main.js)는 더 이상 거대한 레거시 파일이 아니라 얇은 호환 진입점입니다.

## Deferred Work
- `TypeScript` 타입 선언 도입
- 렌더/상태 계층의 React 컴포넌트화
- 도메인/오디오 모듈의 TypeScript 변환

## Decision
- v1에서는 현재 `React host + ES module core` 구조를 기준선으로 사용한다.
- 최종 검수와 모바일 점검은 이 구조 위에서 진행하고, 그다음 필요할 때 컴포넌트 단위 React/TypeScript 마이그레이션을 이어간다.
