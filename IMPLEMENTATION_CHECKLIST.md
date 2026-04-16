# Monochord Atlas v1 구현 체크리스트

`PLAN.md`를 실행 단위로 분해한 체크리스트입니다.  
구현 진행은 이 문서에서만 추적하고, `PLAN.md`는 가능하면 설계 원본으로 유지합니다.

## 운영 원칙
- [ ] `PLAN.md`를 구현 진행표로 쓰지 않는다
- [ ] 완료/보류/폐기 내역은 이 문서 또는 `Dump/`에 남긴다
- [ ] 설계 변경이 생기면 먼저 `PLAN.md`를 수정하고, 그 다음 이 체크리스트를 갱신한다

## 0. 프로젝트 부트스트랩
- [x] 정적 SPA 작업 환경을 준비한다
- [x] Vite + React 개발 셸을 연결한다
- [x] 기본 디렉터리 구조를 만든다
  - [x] `domain`
  - [x] `adapters`
  - [x] `visual`
  - [x] `audio`
  - [x] `ui`
- [x] 앱 엔트리와 기본 페이지 셸을 만든다
- [x] SVG 기반 scene를 렌더링할 최소 앱 프레임을 만든다
- [x] 공용 부트스트랩으로 React host와 정적 엔트리를 묶는다

## 1. Geometry System
- [x] `SceneFrame` 상수를 정의한다
  - [x] `viewBox = 0 0 1200 720`
  - [x] `stringStartX = 80`
  - [x] `stringEndX = 1120`
  - [x] `stringWidth = 1040`
  - [x] `stringY = 320`
  - [x] `labelBaseY = 388`
  - [x] `detailStripTopY = 470`
  - [x] `narrativeY = 640`
- [x] `centsToX(cents, frame)`를 구현한다
- [x] `buildMarkerLayout(pitch, frame)`를 구현한다
- [x] `buildArchPath(interval, frame)`를 구현한다
- [x] `buildLabelLayout(pitches, frame)`를 구현한다
- [ ] 세로 밴드 규칙을 유틸에 고정한다
  - [ ] `top arch band`
  - [ ] `string band`
  - [ ] `label band`
  - [ ] `detail + narrative band`
- [x] arch height 규칙을 구현한다
  - [x] `class cap + span 비례`
  - [x] family별 `classCap`
  - [x] family별 `familyScale`
  - [x] quadratic bezier control point
- [x] marker 규칙을 구현한다
  - [x] diatonic tick
  - [x] chromatic tick
  - [x] selected tick
  - [x] wolf-boundary badge
- [x] label 충돌 규칙을 구현한다
  - [x] `44` 미만이면 staggered compact
  - [x] `28` 미만이면 기본 라벨 1개만 유지

## 2. Canonical Data Model
현재는 `src/domain/tuning-model.js`에 런타임 모델/검증 로직을 두고 있고, TypeScript 타입 선언은 보류 상태입니다.

- [ ] `TuningSystem` 타입을 정의한다
- [ ] `PitchClass` 타입을 정의한다
- [ ] `IntervalRatio` 타입을 정의한다
- [ ] `IntervalDef` 타입을 정의한다
- [x] `ratio` 규칙을 validator에 반영한다
  - [x] `rational`
  - [x] `irrational`
  - [x] `null`
- [x] adapter 공통 검증 로직을 만든다
  - [x] `id` 유일성
  - [x] `index` 연속성
  - [x] `cents` 오름차순
  - [x] `0 <= cents < octave`
  - [x] `fromIndex/toIndex` 범위 검증

## 3. Quarter-comma meantone Adapter
- [x] quarter-comma meantone 원본 데이터를 정리한다
- [x] pitch class 목록을 canonical format으로 만든다
- [x] interval 목록을 canonical format으로 만든다
- [x] 파생 데이터 계산을 구현한다
  - [x] 11개 regular fifth
  - [x] 1개 wolf interval
  - [x] pure major thirds
  - [x] diatonic/chromatic semitone 분류
  - [x] 12-EDO deviation
  - [x] 31-EDO deviation
- [x] 핵심 기준값을 fixture 또는 상수로 고정한다
  - [x] `386.314c`
  - [x] `696.578c`
  - [x] `193.157c`
  - [x] `117.108c`
  - [x] `76.049c`
  - [x] `737.637c`

## 4. App State Model
- [x] 전역 상태 shape를 정의한다
  - [x] main tuning
  - [x] compare target
  - [x] active scene pill
  - [x] active layer chips
  - [x] selected pitch or interval
  - [x] hover target
  - [x] playback mode
  - [x] timbre preset
- [x] 초기 상태를 `Pure Major 3rd` 장면으로 고정한다
- [x] 초기 선택을 `E`로 고정한다
- [x] hover와 selected의 우선순위 규칙을 구현한다
- [x] pill 클릭 시 preset 적용 로직을 구현한다
- [x] 헤더 스위처와 A/B compare 상태 분리 로직을 구현한다

## 5. Scene Rendering
- [x] 단일 SVG scene 루트를 만든다
- [x] base string을 그린다
- [x] pitch markers를 그린다
- [x] neutral arches를 그린다
- [x] active arches를 그린다
- [x] note labels를 그린다
- [x] inline detail strip을 scene 내부에 그린다
- [x] narrative pills를 scene 하단에 그린다
- [x] layer chip 4개를 scene 우상단에 배치한다
- [x] `Notes` 토글 없이 기본 라벨 상시 표시를 유지한다

## 6. Visual Rules
- [x] 색상 토큰을 정의한다
  - [x] 기본 음
  - [x] pure major third
  - [x] fifth
  - [x] semitone split
  - [x] wolf interval
- [x] `displayPriority` 규칙을 렌더링에 반영한다
  - [x] stroke 두께
  - [x] opacity
  - [x] 앞뒤 배치
- [x] arch family 동시 표시 최대 2개 제한을 구현한다
- [x] dim 처리 규칙을 구현한다
- [x] hover/selected 승격 규칙을 구현한다
- [x] 과도한 texture, glow, 장식 배경을 제거하거나 최소화한다

## 7. Inline Detail
- [x] 초기 진입 시 `E` detail이 보이도록 구현한다
- [x] pitch 선택 시 detail 내용을 갱신한다
- [x] interval 선택 시 detail 내용을 갱신한다
- [x] hover 시 임시 detail 표시를 구현한다
- [x] hover 해제 시 마지막 click 선택 상태로 복귀하게 한다
- [x] 예시 포맷을 실제 UI에 반영한다
  - [x] `E -> 386.3c / 5:4 / 12-EDO 대비 -13.7c`
  - [x] `wolf -> 737.6c / irregular / wolf`

## 8. Narrative Pills
- [x] 4단계 narrative pill을 구현한다
  - [x] `Pure Major 3rd`
  - [x] `Semitone Split`
  - [x] `Wolf Interval`
  - [x] `31-EDO Compare`
- [x] pill별 preset 매핑을 구현한다
  - [x] 활성 layer
  - [x] 강조 대상
  - [x] 기본 선택
  - [x] playback mode
  - [x] compare target
- [x] `31-EDO Compare`가 scene 교체가 아니라 compare state 진입임을 반영한다

## 9. Header And Playback Bar
- [x] 헤더를 얇은 구조로 구현한다
- [x] 제품명만 좌측에 둔다
- [x] 우측에 tuning switcher pill만 둔다
  - [x] `Meantone`
  - [x] `12-EDO`
  - [x] `31-EDO`
- [x] playback bar를 scene 바로 아래에 구현한다
- [x] playback bar 항목을 구현한다
  - [x] `Single`
  - [x] `Chord`
  - [x] `A/B`
  - [x] `Play`
  - [x] `Pure`
  - [x] `Composite`
  - [x] `A4 = 440Hz`
- [x] 헤더에서 `31-EDO` 선택 시 31-EDO 단독 scene 전환을 구현한다
- [x] narrative의 `31-EDO Compare`와 헤더의 `31-EDO` 단독 scene을 구분해 구현한다

## 10. Audio
- [x] AudioContext 초기화 정책을 구현한다
- [x] user gesture 이후에만 오디오 시작되게 한다
- [x] `Pure` 프리셋을 구현한다
- [x] `Composite` 프리셋을 구현한다
- [x] 단음 재생을 구현한다
- [x] dyad 재생을 구현한다
- [x] major/minor triad 재생을 구현한다
- [x] A/B compare 재생을 구현한다
- [x] main tuning vs compare target 순차 재생 로직을 구현한다

## 11. Responsive Layout
- [x] 데스크톱 우선 레이아웃을 구현한다
- [x] SVG scene wrapper에 `min-width: 1200px`를 적용한다
- [x] 모바일 가로 스크롤 viewport를 구현한다
- [ ] 모바일에서 detail strip이 정상 가독성을 유지하는지 점검한다
- [x] narrative pills와 playback bar가 씬과 분리되지 않게 유지한다
- [x] 모바일용 하단 앱 네비게이션을 추가하지 않는다

## 12. Tests
- [x] geometry 단위 테스트를 작성한다
  - [x] cents -> x 변환
  - [x] arch path 시작점/끝점/높이
  - [x] class cap 적용
  - [x] familyScale 적용
  - [x] marker layout
  - [x] label 충돌 임계값 `44 / 28`
- [x] data 단위 테스트를 작성한다
  - [x] 핵심 cents 값
  - [x] regular fifth 11개
  - [x] wolf interval 1개
  - [x] semitone 분류
  - [x] validator 실패 케이스
- [x] UI 테스트를 작성한다
  - [x] chip 전환
  - [x] detail strip 갱신
  - [x] narrative preset 전환
  - [x] playback bar 연동
  - [x] mobile viewport 동작
- [x] audio 테스트 또는 수동 검증 체크리스트를 만든다
  - [x] user gesture gate
  - [x] preset 전환
  - [x] single/chord/A-B 종료 확인

## 13. Done Criteria
- [x] Done Criteria 검증 문서를 만든다
- [ ] 첫 화면에서 `무엇을 보고`, `무엇을 누르면`, `무엇을 듣는지` 설명 없이 이해된다
- [ ] guided narrative 4단계만 따라가도 핵심 개념을 이해할 수 있다
  - [ ] 순정 장3도
  - [ ] semitone split
  - [ ] wolf interval
  - [ ] 31-EDO 근사
- [ ] 새 tuning adapter를 추가해도 UI 셸이 유지된다

## 14. Dump 운영
- [ ] 구현 완료 항목을 `PLAN.md`에서 바로 삭제하지 않는다
- [ ] 먼저 이 체크리스트에서 완료 처리한다
- [ ] 완료 후 보존이 필요한 설계/구현 메모만 `Dump/`로 이동한다
- [ ] `PLAN.md`는 현재 유효한 설계 원본으로 유지한다

## 15. Legacy Cleanup
- [x] `src/main.js`를 거대한 레거시 구현 대신 얇은 호환 진입점으로 정리한다
- [x] 실제 앱 코어는 `src/bootstrap-app.js` 하나로 재사용되게 만든다
- [ ] `src/legacy-main.js`를 Dump 또는 archival 위치로 옮길지 결정한다
