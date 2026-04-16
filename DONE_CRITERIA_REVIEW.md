# Done Criteria Review

최종 수용 전 사람이 직접 화면을 보며 확인할 기준입니다.

## First-Look Test
- [ ] 첫 화면에서 헤더, scene, playback bar의 역할이 직관적으로 구분된다
- [ ] 사용자는 설명 없이도 `무엇을 보고 있는지` 이해할 수 있다
- [ ] 사용자는 설명 없이도 `어디를 눌러야 하는지` 이해할 수 있다
- [ ] 사용자는 설명 없이도 `무엇이 재생되는지` 예측할 수 있다

## Guided Narrative Test
- [ ] `1. Pure Major 3rd`만 보고도 순정 장3도의 핵심을 이해할 수 있다
- [ ] `2. Semitone Split`에서 두 종류의 semitone 차이가 읽힌다
- [ ] `3. Wolf Interval`에서 wolf가 시각적으로 특별 취급된다는 점이 보인다
- [ ] `4. 31-EDO Compare`에서 “단독 tuning 전환”이 아니라 “비교 상태 진입”이라는 점이 읽힌다

## Visual Readability Test
- [ ] `E`와 `wolf` 경계 음이 첫눈에 구분된다
- [ ] 이름과 cents가 모두 읽히며, cents가 보조 정보로 묻히지 않는다
- [ ] neutral arches와 active arches의 차이가 분명하다
- [ ] compare overlay ghost marker가 주 scene을 방해하지 않는다

## Interaction Test
- [ ] chip 4개만으로 layer 탐색이 가능하다
- [ ] narrative pill 클릭 시 scene 변화가 즉각 이해된다
- [ ] detail strip이 현재 focus를 정확히 반영한다
- [ ] hover 후 pointer out 시 선택 상태로 안정적으로 복귀한다

## Responsive Test
- [ ] 모바일 폭에서 가로 스크롤 전략이 과도하게 답답하지 않다
- [ ] detail strip이 잘리지 않고 읽힌다
- [ ] playback bar와 narrative pills가 scene과 분리되어 보이지 않는다

## Extensibility Test
- [ ] main tuning을 `12-EDO`, `31-EDO`로 바꿔도 UI 셸이 유지된다
- [ ] compare target이 바뀌어도 detail과 ghost overlay가 일관되게 반응한다
