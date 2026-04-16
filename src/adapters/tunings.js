import {
  buildIntervalFromTemplate,
  clonePitchClasses,
  createPitch,
  createTuningSystem,
  validateTuningSystem
} from "../domain/tuning-model.js";

export { validateTuningSystem } from "../domain/tuning-model.js";

const MEANTONE_PITCHES = [
  createPitch(0, "c", "C", 0, { kind: "rational", numerator: 1, denominator: 1 }, ["diatonic"]),
  createPitch(1, "cs", "C#", 76.049, null, ["chromatic"]),
  createPitch(2, "d", "D", 193.157, null, ["diatonic"]),
  createPitch(3, "eb", "Eb", 310.265, null, ["chromatic"]),
  createPitch(4, "e", "E", 386.314, { kind: "rational", numerator: 5, denominator: 4 }, ["diatonic"]),
  createPitch(5, "f", "F", 503.422, { kind: "rational", numerator: 4, denominator: 3 }, ["diatonic"]),
  createPitch(6, "fs", "F#", 579.471, null, ["chromatic"]),
  createPitch(7, "g", "G", 696.578, {
    kind: "irrational",
    value: Math.pow(5, 0.25) * Math.pow(2, 0.75),
    expression: "5^(1/4) * 2^(3/4)"
  }, ["diatonic"]),
  createPitch(8, "gs", "G#", 772.627, null, ["chromatic", "wolf-boundary"]),
  createPitch(9, "a", "A", 889.735, null, ["diatonic"]),
  createPitch(10, "bb", "Bb", 1006.843, null, ["chromatic"]),
  createPitch(11, "b", "B", 1082.892, null, ["diatonic", "wolf-boundary"])
];

const SEMITONE_TEMPLATES = [
  { id: "semi-ccs", fromIndex: 0, toIndex: 1, class: "semitone", family: "semi", quality: "chromatic", displayPriority: 2 },
  { id: "semi-csd", fromIndex: 1, toIndex: 2, class: "semitone", family: "semi", quality: "diatonic", displayPriority: 3 },
  { id: "semi-ef", fromIndex: 4, toIndex: 5, class: "semitone", family: "semi", quality: "diatonic", displayPriority: 3 },
  { id: "semi-ffs", fromIndex: 5, toIndex: 6, class: "semitone", family: "semi", quality: "chromatic", displayPriority: 2 },
  { id: "semi-ggs", fromIndex: 7, toIndex: 8, class: "semitone", family: "semi", quality: "chromatic", displayPriority: 2 },
  { id: "semi-gsa", fromIndex: 8, toIndex: 9, class: "semitone", family: "semi", quality: "diatonic", displayPriority: 3 }
];

const THIRD_TEMPLATES = [
  { id: "m3-ce", fromIndex: 0, toIndex: 4, class: "third", family: "third", quality: "major", displayPriority: 5 },
  { id: "m3-dfs", fromIndex: 2, toIndex: 6, class: "third", family: "third", quality: "major", displayPriority: 4 },
  { id: "m3-ebg", fromIndex: 3, toIndex: 7, class: "third", family: "third", quality: "major", displayPriority: 3 },
  { id: "m3-fa", fromIndex: 5, toIndex: 9, class: "third", family: "third", quality: "major", displayPriority: 4 },
  { id: "m3-gb", fromIndex: 7, toIndex: 11, class: "third", family: "third", quality: "major", displayPriority: 4 }
];

const FIFTH_TEMPLATES = [
  { id: "f5-fc", fromIndex: 5, toIndex: 0, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 0, displayPriority: 4 },
  { id: "f5-cg", fromIndex: 0, toIndex: 7, class: "fifth", family: "fifth", quality: "regular", chainIndex: 1, displayPriority: 6 },
  { id: "f5-gd", fromIndex: 7, toIndex: 2, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 2, displayPriority: 5 },
  { id: "f5-da", fromIndex: 2, toIndex: 9, class: "fifth", family: "fifth", quality: "regular", chainIndex: 3, displayPriority: 5 },
  { id: "f5-ae", fromIndex: 9, toIndex: 4, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 4, displayPriority: 5 },
  { id: "f5-eb", fromIndex: 4, toIndex: 11, class: "fifth", family: "fifth", quality: "regular", chainIndex: 5, displayPriority: 5 },
  { id: "f5-bfs", fromIndex: 11, toIndex: 6, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 6, displayPriority: 4 },
  { id: "f5-fscs", fromIndex: 6, toIndex: 1, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 7, displayPriority: 4 },
  { id: "f5-csgs", fromIndex: 1, toIndex: 8, class: "fifth", family: "fifth", quality: "regular", chainIndex: 8, displayPriority: 4 },
  { id: "f5-ebbb", fromIndex: 3, toIndex: 10, class: "fifth", family: "fifth", quality: "regular", chainIndex: 9, displayPriority: 4 },
  { id: "f5-bbf", fromIndex: 10, toIndex: 5, class: "fifth", family: "fifth", quality: "regular", wrapped: true, chainIndex: 10, displayPriority: 4 }
];

const WOLF = [
  { id: "wolf-gs-eb", fromIndex: 8, toIndex: 3, class: "sixth", family: "wolf", quality: "wolf interval", cents: 737.637, ratio: null, isPure: false, isWolf: true, wrapped: true, displayPriority: 10 }
];

function buildIntervalGroups(basePitchClasses, options = {}) {
  const semis = SEMITONE_TEMPLATES.map((entry) => buildIntervalFromTemplate(entry, basePitchClasses));
  const thirds = THIRD_TEMPLATES.map((entry) => buildIntervalFromTemplate(entry, basePitchClasses, {
    ratio: options.pureThirds ? { kind: "rational", numerator: 5, denominator: 4 } : null,
    isPure: Boolean(options.pureThirds)
  }));
  const fifths = FIFTH_TEMPLATES.map((entry) => buildIntervalFromTemplate(entry, basePitchClasses));
  const wolves = options.includeWolf
    ? WOLF.map((entry) => buildIntervalFromTemplate(entry, basePitchClasses, { keepCents: true, isWolf: true }))
    : [];

  return {
    semi: semis,
    third: thirds,
    fifth: fifths,
    wolf: wolves,
    all: [...semis, ...thirds, ...fifths, ...wolves],
    pitchClasses: basePitchClasses
  };
}

function buildSystem(id, name, family, description, pitchClasses, options = {}) {
  const intervalGroups = buildIntervalGroups(pitchClasses, options);
  return createTuningSystem(id, name, family, description, pitchClasses, intervalGroups, {
    sourceUrls: [
      "https://microtonal.miraheze.org/wiki/Quarter-comma_meantone",
      "https://en.xen.wiki/w/Quarter-comma_meantone"
    ]
  });
}

function edoPitch(index, id, label, step, divisions, roles = []) {
  return createPitch(index, id, label, (step / divisions) * 1200, null, roles);
}

function create12Edo() {
  const pitches = [
    edoPitch(0, "c", "C", 0, 12, ["diatonic"]),
    edoPitch(1, "cs", "C#", 1, 12, ["chromatic"]),
    edoPitch(2, "d", "D", 2, 12, ["diatonic"]),
    edoPitch(3, "eb", "Eb", 3, 12, ["chromatic"]),
    edoPitch(4, "e", "E", 4, 12, ["diatonic"]),
    edoPitch(5, "f", "F", 5, 12, ["diatonic"]),
    edoPitch(6, "fs", "F#", 6, 12, ["chromatic"]),
    edoPitch(7, "g", "G", 7, 12, ["diatonic"]),
    edoPitch(8, "gs", "G#", 8, 12, ["chromatic"]),
    edoPitch(9, "a", "A", 9, 12, ["diatonic"]),
    edoPitch(10, "bb", "Bb", 10, 12, ["chromatic"]),
    edoPitch(11, "b", "B", 11, 12, ["diatonic"])
  ];
  return buildSystem("edo12", "12-EDO", "edo", "12 equal steps across the octave.", pitches);
}

function create31EdoSubset() {
  const steps = [0, 2, 5, 8, 10, 13, 15, 18, 20, 23, 26, 28];
  const ids = ["c", "cs", "d", "eb", "e", "f", "fs", "g", "gs", "a", "bb", "b"];
  const labels = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const roles = [["diatonic"], ["chromatic"], ["diatonic"], ["chromatic"], ["diatonic"], ["diatonic"], ["chromatic"], ["diatonic"], ["chromatic"], ["diatonic"], ["chromatic"], ["diatonic"]];
  const pitches = steps.map((step, index) => edoPitch(index, ids[index], labels[index], step, 31, roles[index]));
  return buildSystem("edo31", "31-EDO", "edo", "31 equal steps using the note subset that shadows meantone.", pitches);
}

export function createTunings() {
  return {
    meantone: buildSystem("meantone", "Quarter-comma meantone", "meantone", "Quarter-comma meantone with pure major thirds and a wolf interval.", clonePitchClasses(MEANTONE_PITCHES), {
      pureThirds: true,
      includeWolf: true
    }),
    edo12: create12Edo(),
    edo31: create31EdoSubset()
  };
}
