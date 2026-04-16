# Audio Manual Checklist

브라우저에서 실제로 들어보며 확인해야 하는 항목입니다.

## Gesture Gate
- [ ] 페이지 진입 직후 자동으로 소리가 나지 않는다
- [ ] `Play`를 처음 누른 뒤에만 AudioContext가 열린다
- [ ] 이후에는 같은 세션에서 재생이 매번 정상 동작한다

## Presets
- [ ] `Pure`에서 부드러운 sine 계열 톤이 들린다
- [ ] `Composite`에서 `Pure`보다 약간 더 두꺼운 톤이 들린다
- [ ] `Pure`와 `Composite`를 전환해도 음 높이는 바뀌지 않는다

## Playback Modes
- [ ] `Single` 모드에서 선택한 pitch가 한 음으로 재생된다
- [ ] `Single` 모드에서 interval 선택 시 dyad가 재생된다
- [ ] `Chord` 모드에서 기본 triad가 끊김 없이 재생된다
- [ ] `A/B` 모드에서 main tuning 다음 compare target이 순차 재생된다

## End Conditions
- [ ] 단음 재생 후 gain이 자연스럽게 0으로 감쇠한다
- [ ] 화음 재생 후 잔향이 과하게 남지 않는다
- [ ] A/B compare 후 다음 재생에 겹침이 심하지 않다

## Compare Scenarios
- [ ] `E` 선택 후 `A/B`에서 meantone과 12-EDO 차이가 들린다
- [ ] `E` 선택 후 `31-EDO Compare`에서 meantone과 31-EDO 차이가 더 작게 들린다
- [ ] `Wolf Interval` 선택 후 불안정한 울림이 다른 interval보다 거칠게 느껴진다
