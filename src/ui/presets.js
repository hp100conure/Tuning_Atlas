export const SCENE_PRESETS = {
  "pure-major-third": {
    id: "pure-major-third",
    label: "Pure Major 3rd",
    title: "순정 장3도",
    subtitle: "quarter-comma meantone이 가장 먼저 들려주는 맑은 장3도",
    mainTuning: "meantone",
    playbackMode: "single",
    activeLayers: ["third"],
    selected: { kind: "pitch", id: "e" },
    compareTarget: "edo12"
  },
  "semitone-split": {
    id: "semitone-split",
    label: "Semitone Split",
    title: "두 종류의 semitone",
    subtitle: "chromatic semitone과 diatonic semitone이 서로 다른 간격으로 갈라진다",
    mainTuning: "meantone",
    playbackMode: "single",
    activeLayers: ["semi"],
    selected: { kind: "interval", id: "semi-csd" },
    compareTarget: "edo12"
  },
  "wolf-interval": {
    id: "wolf-interval",
    label: "Wolf Interval",
    title: "Wolf Interval",
    subtitle: "순정성을 한 곳에 몰아넣은 결과 생기는 거친 균열",
    mainTuning: "meantone",
    playbackMode: "single",
    activeLayers: ["wolf"],
    selected: { kind: "interval", id: "wolf-gs-eb" },
    compareTarget: "edo12"
  },
  "compare-31": {
    id: "compare-31",
    label: "31-EDO Compare",
    title: "31-EDO Compare",
    subtitle: "meantone 화면을 유지한 채 31-EDO 근사를 겹쳐 본다",
    mainTuning: "meantone",
    playbackMode: "ab",
    activeLayers: ["third", "wolf"],
    selected: { kind: "pitch", id: "e" },
    compareTarget: "edo31"
  }
};

export const PILL_ORDER = [
  "pure-major-third",
  "semitone-split",
  "wolf-interval",
  "compare-31"
];

export function getPreset(id) {
  return SCENE_PRESETS[id];
}
