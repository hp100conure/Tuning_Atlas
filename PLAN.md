# Monochord Atlas v1: Quarter-comma meantone 시/청각화

## Summary
- v1의 최우선 원칙은 `가장 단순하고 직관적인 UI`다. 사용자는 페이지를 탐색하는 대신 `하나의 모노코드 씬` 안에서 보고, 듣고, 이해해야 한다.
- `Reference.HTML` 기준으로 씬 바깥에 흩어진 UI를 정리한다. 정보와 인터랙션은 가능한 한 `씬 내부` 또는 `씬에 바로 붙은 1줄 바`에 통합한다.
- 앱은 `Quarter-comma meantone`을 깊게 보여주는 탐색형 데모로 시작하되, 동일한 구조 안에 `12-EDO`, `31-EDO`, 이후 다른 조율 체계를 끼워 넣을 수 있어야 한다.
- 내용 기준은 [Microtonal Encyclopedia](https://microtonal.miraheze.org/wiki/Quarter-comma_meantone)와 [Xenharmonic Wiki](https://en.xen.wiki/w/Quarter-comma_meantone)를 함께 사용한다. v1에서 반드시 드러낼 핵심 값은 다음으로 고정한다.
  - 순정 장3도 `5:4 = 386.314c`
  - quarter-comma fifth `696.578c`
  - 온음 `193.157c`
  - diatonic semitone `117.108c`
  - chromatic semitone `76.049c`
  - `wolf interval` `737.637c`

## Product Principles
- 화면의 주인공은 항상 `모노코드 씬`이다. 헤더, 카드, 보조 내비게이션이 씬보다 강해지면 실패로 본다.
- 한 번에 한 가지 질문만 답하게 한다.
  - 지금 어느 음인가
  - 지금 어느 interval layer를 보고 있는가
  - 지금 무엇을 듣고 있는가
- 중요한 정보는 씬의 맥락 안에서만 드러낸다. 별도 카드에 떼어놓지 않는다.
- 전역 네비게이션보다 `직접 조작`을 우선한다. 보고 있는 음과 아치를 바로 클릭하고, 그 자리에서 반응이 나와야 한다.
- 새로운 조율 체계를 추가해도 UI 구조는 유지되고, 데이터와 프리셋만 바뀌어야 한다.

## Architecture
- 장기 목표 아키텍처는 `Vite + React + TypeScript` 기반의 정적 SPA다.
- 현재 저장소 구현은 `Vite + React host + browser ES module core`의 하이브리드 구조다.
- 이 차이는 의도적이며, v1에서는 `geometry`, `튜닝 데이터`, `UI 흐름`, `비교 청음`을 유지한 채 개발 환경과 배포 경로를 먼저 React/Vite 쪽으로 맞춘다.
- 렌더링은 `SVG 중심`으로 고정한다. 모노코드 선, 분할점, 아치, 라벨, 강조 경로를 하나의 좌표계에서 일관되게 다루기 위함이다.
- 현재 구현에서는 plain state module이 시각 상태를 관리하고, React는 앱 마운트 셸 역할을 맡는다.
- 장기 목표 구조에서는 같은 경계를 React state와 TypeScript 타입으로 더 깊게 옮긴다.
- `D3 DOM 조작`은 쓰지 않는다. 필요 시 곡선 계산 등 수학 유틸만 제한적으로 사용한다.
- 오디오는 `Web Audio API` 직접 구현으로 고정한다. v1에서는 `AudioWorklet`을 도입하지 않는다.
- 모듈 경계는 아래처럼 유지한다.
  - `domain`: tuning schema, cents 계산, interval 분석
  - `adapters`: meantone/edo/ji 입력을 canonical schema로 변환
  - `visual`: monochord geometry, arch geometry, color and emphasis rules
  - `audio`: note, dyad, triad, A/B compare playback
  - `ui`: tuning switcher, layer chips, narrative pills, playback bar

## Geometry System
- geometry를 먼저 고정하고, 데이터 모델과 컴포넌트는 이 좌표 규약을 따른다.
- v1의 scene `viewBox`는 `0 0 1200 720`으로 고정한다.
- scene 내부 기준선은 아래처럼 고정한다.
  - `stringStartX = 80`
  - `stringEndX = 1120`
  - `stringWidth = 1040`
  - `stringY = 320`
  - `labelBaseY = 388`
  - `detailStripTopY = 470`
  - `narrativeY = 640`
- cents를 x좌표로 바꾸는 규칙은 아래로 고정한다.

```ts
x = stringStartX + (cents / 1200) * stringWidth
```

- 모든 pitch marker, interval arch, compare overlay는 이 변환식을 공통 사용한다.
- geometry 유틸은 최소 아래 시그니처를 제공해야 한다.

```ts
type SceneFrame = {
  viewBoxWidth: 1200
  viewBoxHeight: 720
  stringStartX: number
  stringEndX: number
  stringY: number
  labelBaseY: number
  detailStripTopY: number
  narrativeY: number
}

function centsToX(cents: number, frame: SceneFrame): number
function buildMarkerLayout(pitch: PitchClass, frame: SceneFrame): MarkerLayout
function buildArchPath(interval: IntervalDef, frame: SceneFrame): string
function buildLabelLayout(pitches: PitchClass[], frame: SceneFrame): LabelLayout[]
```

### String And Spatial Bands
- scene의 세로 공간은 4개 밴드로 고정한다.
  - `top arch band`: `y 36..300`
  - `string band`: `y 320`
  - `label band`: `y 348..442`
  - `detail + narrative band`: `y 470..688`
- 이 밴드 경계는 컴포넌트가 아니라 geometry 유틸에서 관리한다.

### Arch Height Rules
- 아치 높이는 `완전 비례`도 `완전 고정`도 아닌 `class cap + span 비례` 규칙으로 고정한다.
- 계산 규칙은 아래와 같다.
  - 각 arch는 `span = abs(toX - fromX)`를 가진다
  - 같은 interval family 안에서는 span이 클수록 더 높다
  - 다만 family별 최대 높이 cap을 넘지 않는다
- family별 최대 높이는 아래로 고정한다.
  - `semitone`: `36`
  - `tone`: `56`
  - `third`: `118`
  - `fourth`: `156`
  - `fifth`: `212`
  - `sixth`: `236`
  - `octave`: `252`
- 실제 arch height는 아래 공식을 따른다.

```ts
height = min(classCap, max(classCap * 0.38, span * familyScale))
```

- `familyScale`은 family별로 조정 가능하지만 v1 기본값은 아래로 고정한다.
  - `semitone/tone`: `0.22`
  - `third/fourth`: `0.30`
  - `fifth/sixth/octave`: `0.34`
- arch는 항상 `quadratic bezier` 한 개로 그리고, control point는 `(midX, stringY - height)`를 사용한다.

### Marker Rules
- pitch marker는 전부 수직 tick 기반으로 통일한다. 원형 노드나 점 마커는 쓰지 않는다.
- 기본 마커 규칙은 아래로 고정한다.
  - diatonic pitch: `height 18`, `stroke 2`
  - chromatic pitch: `height 12`, `stroke 1.5`
  - selected pitch: `base height + 10`, `stroke + 1`
  - wolf-boundary pitch: selected가 아니어도 `warning color + notch badge`
- v1에서는 marker 모양 자체를 family별로 바꾸지 않고, 차이는 `높이 / 굵기 / 색`으로만 표현한다.

### Label Rules
- note label은 기본적으로 모두 `string 아래`에 둔다.
- 라벨의 정보 위계는 아래로 고정한다.
  - 1행: note name
  - 2행: cents
  - 3행: 필요할 때만 role badge 또는 wolf badge
- 이름과 cents는 시각 비중을 거의 같게 유지한다. cents를 보조주석처럼 축소하지 않는다.
- 라벨 충돌 처리 규칙은 아래로 고정한다.
  - 두 marker의 x 간격이 `44` 미만이면 두 번째 라벨을 `staggered compact` 모드로 내린다
  - compact 모드에서는 note name과 cents를 더 촘촘한 2행으로 배치한다
  - x 간격이 `28` 미만이면 기본 라벨은 하나만 남기고, 다른 하나는 hover/click 시 detail strip에서 읽히게 한다
- `G`와 `G#`처럼 인접 음은 이 규칙을 따르며, wolf 관련 음은 badge 우선권을 가진다

## Canonical Data Model
- 내부 표준은 `pitch 중심 + interval 파생 인덱스` 구조로 고정한다.
- `PitchClass.id`는 직렬화와 표시용이고, interval 참조는 전부 `index` 기반으로 고정한다.
- adapter는 입력 직후 `id 유일성`, `index 연속성`, `cents 오름차순`, `0 <= cents < octave`를 검증해야 한다.

```ts
type TuningSystem = {
  id: string
  name: string
  family: 'meantone' | 'edo' | 'ji' | 'custom'
  octaveRatio: number
  description: string
  pitchClasses: PitchClass[]
  intervals: IntervalDef[]
  metadata: {
    sourceUrls: string[]
    generatorSummary?: string
    commaProfile?: string
    historicalPeriod?: string
  }
}

type PitchClass = {
  index: number
  id: string
  label: string
  cents: number
  ratio: IntervalRatio | null
  fifthIndex?: number
  enharmonicGroup?: string
  roles?: ('diatonic' | 'chromatic' | 'wolf-boundary')[]
}

type IntervalRatio =
  | { kind: 'rational'; numerator: number; denominator: number }
  | { kind: 'irrational'; value: number; expression?: string }

type IntervalDef = {
  id: string
  fromIndex: number
  toIndex: number
  class: 'semitone' | 'tone' | 'third' | 'fourth' | 'fifth' | 'sixth' | 'octave'
  quality: string
  cents: number
  ratio: IntervalRatio | null
  isPure: boolean
  isWolf: boolean
  displayPriority: number
}
```

- `ratio` 규칙은 아래로 고정한다.
  - 정수비만 `rational`
  - 무리수 근사는 `irrational`
  - 근거가 없으면 `null`
- Quarter-comma meantone adapter는 다음 파생 데이터를 반드시 계산한다.
  - 11개 regular fifth와 1개 wolf interval
  - pure major thirds
  - diatonic/chromatic semitone 분류
  - 12-EDO 및 31-EDO deviation
- 용어는 일관되게 `wolf interval`을 기본으로 사용하고, 필요할 때만 `diminished sixth`를 보조 표기로 병기한다.

## UI Layout
- 레이아웃은 `Header + Scene + Playback Bar` 3단만 허용한다.
- 화면 폭을 많이 먹는 `사이드바`는 두지 않는다.
- 별도의 `하단 fixed nav`는 두지 않는다.
- 독립적인 `bento metric cards`는 두지 않는다.
- `Reference.HTML`의 이미지 카드, 참고문헌 카드, 수치 카드, 분리된 단계 섹션은 v1 범위에서 제외한다.

### Header
- 헤더는 최대한 얇게 유지한다.
- 좌측에는 제품명만 둔다.
- 우측에는 `조율 스위처 pill`만 둔다.
  - `Meantone`
  - `12-EDO`
  - `31-EDO`
- 설정, 도움말, 보조 아이콘은 v1에서 제외한다.

### Scene
- 메인 화면의 거의 모든 높이는 `단일 모노코드 씬`이 차지한다.
- 씬 내부 레이어는 다음 순서로 고정한다.
  - base string
  - pitch markers
  - neutral arches
  - active arches
  - note labels
  - inline detail strip
  - narrative pills
- 씬 우상단에는 `4개의 layer chip`만 둔다.
  - `5th`
  - `M3`
  - `Semi`
  - `Wolf`
- chip은 항상 씬을 보면서 바로 켜고 끌 수 있게 한다. 별도 패널이나 접힌 메뉴로 숨기지 않는다.
- `Notes` 토글은 두지 않는다. 음 분할점과 라벨은 씬의 기본 요소이므로 항상 표시한다.
- `Compare with 12-EDO`, `Compare with 31-EDO`는 layer가 아니라 비교 상태이므로 chip에 넣지 않고 헤더 스위처와 playback bar에서 제어한다.
- 진입 시 기본 상태는 `1. Pure Major 3rd` 장면이며, `E`가 기본 선택된 상태로 시작한다.
- 따라서 inline detail strip의 초기 내용은 빈 상태가 아니라 `E`의 정보다.

### Inline Detail
- 독립 정보 카드를 삭제하고, 선택된 음 또는 interval의 정보는 `씬 내부 하단 inline detail strip`으로 통합한다.
- detail strip은 hover 또는 click 시 해당 맥락의 정보만 보여준다.
  - 음 선택 시: `label / cents / ratio / 역할 / 비교 오차`
  - interval 선택 시: `interval name / cents / ratio / purity / wolf 여부`
- detail strip은 씬과 분리된 섹션처럼 보이지 않도록 반투명 오버레이 또는 하단 슬라이드인 형태로 구현한다.
- 기본 장면 진입 시에는 `E`가 선택되어 있으므로 detail strip도 즉시 표시한다.
- 사용자가 hover만 하고 선택하지 않았을 때는 임시 정보로 바뀌고, pointer가 벗어나면 마지막 click 선택 상태로 복귀한다.
- v1 기본 강조 예시는 다음과 같다.
  - `E` 선택 시 `386.3c / 5:4 / 12-EDO 대비 -13.7c`
  - `wolf interval` 선택 시 `737.6c / irregular / wolf`

### Narrative
- 서사는 별도 섹션이 아니라 `씬 하단 pill breadcrumb`로 통합한다.
- 단계는 다음 4개로 고정한다.
  - `1. Pure Major 3rd`
  - `2. Semitone Split`
  - `3. Wolf Interval`
  - `4. 31-EDO Compare`
- 사용자가 pill을 클릭하면 해당 장면에 맞는 layer와 강조 상태가 자동으로 설정된다.
- 기본 진입 장면은 `1. Pure Major 3rd`다.
- narrative는 설명용일 뿐, 화면을 분할하거나 새 페이지로 이동시키지 않는다.
- 장면 프리셋 매핑은 아래로 고정한다.

| Pill | 헤더 스위처 | 재생 모드 | 활성 Layer | 강조 대상 | 기본 선택 |
|------|-------------|-----------|------------|-----------|-----------|
| 1. Pure Major 3rd | Meantone | Single | M3 | `C-E` 아치, `E` 마커 | `E` |
| 2. Semitone Split | Meantone | Single | Semi | diatonic/chromatic semitone 구간 | diatonic semitone 예시 |
| 3. Wolf Interval | Meantone | Single | Wolf | wolf arch, wolf 경계 노트 | wolf interval |
| 4. 31-EDO Compare | Meantone 유지 | A/B | M3 + Wolf | meantone 기준 강조 유지 + 비교 타깃 활성화 | `E` |

- `4. 31-EDO Compare`는 씬을 31-EDO 단독 화면으로 교체하지 않는다.
- 이 장면에서는 meantone 씬을 기준으로 유지하고, 비교 타깃만 `31-EDO`로 활성화한다.
- pill 클릭 시 헤더 스위처의 주 조율은 유지하고, playback bar의 A/B 모드와 compare target만 자동으로 `31-EDO`로 맞춘다.

### Playback Bar
- playback bar는 씬 바로 아래에 붙은 `1줄 control bar`로 유지한다.
- 페이지 최하단에 떠 있는 큰 플로팅 바는 쓰지 않는다.
- bar에는 다음만 둔다.
  - 재생 모드: `Single`, `Chord`, `A/B`
  - 재생 버튼: `Play`
  - 음색 프리셋: `Pure`, `Composite`
  - 기준음 표시: `A4 = 440Hz`
- playback control은 scene 선택 상태와 항상 연결되어야 한다. 씬에서 선택한 음/interval이 곧 bar의 재생 대상이다.
- 헤더 스위처는 `주 조율(main tuning)`을 바꾸고, playback bar의 `A/B`는 현재 주 조율과 compare target을 순차 재생한다.
- v1의 compare target은 `12-EDO` 또는 `31-EDO`만 허용한다.
- 헤더에서 `31-EDO`를 직접 선택하면 씬 전체가 31-EDO 단독 씬으로 교체된다.
- 반대로 `4. 31-EDO Compare` pill은 meantone 주 씬을 유지한 채 `A/B 비교 상태`로 진입하는 단축 장면이다.

## Visual Rules
- 이 앱의 핵심 정보는 `cents`이므로, 음 라벨은 `이름`과 `cents`를 거의 같은 비중으로 보여준다.
- 주요 음은 색과 위치만이 아니라 숫자로도 즉시 읽혀야 한다.
- 색상 규칙은 최소한으로 고정한다.
  - 기본 음: 중립 색
  - pure major third 관련: 강조색 1
  - fifth 관련: 강조색 2
  - semitone 분기: 중립 파생색
  - wolf interval: 경고색
- `E`와 wolf 경계 음은 씬에서 즉시 구분되어야 한다.
- `displayPriority`는 같은 layer family 내부에서 `무엇을 먼저 읽혀야 하는가`를 정하는 값으로 사용한다.
- 값이 높을수록 아래 규칙을 우선 적용한다.
  - 더 두꺼운 stroke 또는 더 높은 opacity 사용
  - 충돌 시 앞 레이어에 배치
  - hover가 없을 때도 dim 강도를 낮게 유지
- `displayPriority`는 chip on/off를 결정하지 않고, 같은 family 안에서 시각적 우선순위를 정하는 데만 사용한다.
- 아치 겹침 정책은 다음으로 고정한다.
  - 기본적으로 전체 표시되는 arch family는 최대 2개
  - 그 외 family는 전부 dim 처리
  - hover 또는 선택된 arch만 완전 불투명도와 두꺼운 stroke로 승격
  - 장면 프리셋에서는 필요한 아치만 노출하고, 모든 아치를 한꺼번에 보여주지 않는다
- decorative texture, 과도한 glow, 장식성 배경선은 정보 판독을 방해하면 제거한다.

## Responsive Strategy
- 기본 설계는 데스크톱 우선으로 한다.
- 씬은 하나의 고정 논리 좌표계를 가진 SVG `viewBox`로 구현한다.
- v1의 기준 `viewBox`는 `0 0 1200 720`으로 고정한다.
- 데스크톱과 태블릿에서는 컨테이너 폭에 맞춰 축소한다.
- 모바일에서는 씬을 과도하게 압축하지 않는다.
  - 씬 래퍼의 `min-width`는 `1200px`로 고정하고 가로 스크롤 viewport를 허용한다
  - 상세 정보는 라벨에 우겨 넣지 않고 inline detail strip에 보낸다
  - narrative pill과 playback bar는 세로로 쌓여도 괜찮지만 씬과 떨어지지 않게 유지한다
- 모바일용 하단 앱 내비게이션 패턴은 도입하지 않는다.

## Audio
- 오디오는 분석용 비교 청음 도구로 정의한다.
- v1 프리셋은 다음 2개로 고정한다.
  - `Pure`: sine 기반
  - `Composite`: sine + triangle 혼합 기반
- `Pluck` 같은 악기 시뮬레이션 명칭은 쓰지 않는다.
- 지원 기능은 다음만 포함한다.
  - 단음 재생
  - dyad 재생
  - major/minor triad 재생
  - meantone vs 12-EDO vs 31-EDO 순차 비교 재생

## Tests And Acceptance
- 데이터 테스트
  - quarter-comma meantone 핵심 cents 값이 허용오차 안에 있는지 검증
  - 11개 regular fifth와 1개 wolf interval 분류가 올바른지 검증
  - diatonic/chromatic semitone 분류가 올바른지 검증
  - `fromIndex`, `toIndex`가 pitch 범위를 벗어나지 않는지 검증
- geometry 테스트
  - cents 입력이 올바른 x 좌표로 변환되는지 검증
  - arch path 생성 함수가 시작점, 끝점, 높이 규칙을 지키는지 검증
  - interval family별 class cap과 familyScale 규칙이 일관되게 적용되는지 검증
  - marker와 label 배치가 충돌 임계값 `44 / 28` 규칙을 따르는지 검증
  - displayPriority와 dim 규칙이 장면 프리셋과 일치하는지 검증
- UI 테스트
  - side panel 없이 4개 chip만으로 layer 전환이 가능한지 검증
  - 음 또는 interval 선택 시 detail strip이 씬 내부에서 갱신되는지 검증
  - narrative pill 클릭 시 레이어와 강조 상태가 해당 장면으로 전환되는지 검증
  - playback bar가 씬 바로 아래에 붙어 있고 선택 상태와 연동되는지 검증
  - 모바일에서 가로 스크롤 viewport와 inline detail이 정상 동작하는지 검증
- 오디오 테스트
  - user gesture 이후만 AudioContext가 시작되는지 확인
  - `Pure`, `Composite` 전환이 가능한지 확인
  - 단음, 화음, A/B 비교 재생이 정상 종료되는지 확인
- 수용 기준
  - 사용자는 처음 화면에서 별도 설명 없이 `무엇을 보고`, `무엇을 누르면`, `무엇을 듣는지` 이해할 수 있어야 한다
  - 사용자는 guided narrative 4단계만 따라가도 `순정 장3도`, `semitone split`, `wolf interval`, `31-EDO 근사`를 이해할 수 있어야 한다
  - 새로운 tuning adapter를 추가해도 UI 셸은 유지되어야 한다

## Assumptions
- 한국어 UI를 기본으로 하고, 전문 용어는 필요 시 영문 병기한다.
- 문서 설명과 사용자-facing 라벨은 한국어 우선으로 쓰고, 코드 타입명과 테스트 식별자는 영어로 유지한다.
- 기준 음고는 `A4 = 440Hz`로 고정한다.
- v1은 12음 기반 meantone 표기를 유지하되 enharmonic fracture를 숨기지 않는다.
- 모노코드 형상은 역사 도판의 분위기를 따르되, 화면 구조는 최대한 현대적으로 단순화한다.
- 다음 확장 우선순위는 `12-EDO`, `31-EDO`, `Pythagorean`, `just intonation` 순으로 둔다.
