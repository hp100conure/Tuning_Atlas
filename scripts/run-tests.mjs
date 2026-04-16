import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createTunings, validateTuningSystem } from "../src/adapters/tunings.js";
import { renderApp } from "../src/ui/render.js";
import {
  applyPreset,
  createInitialState,
  selectInterval,
  selectPitch,
  setPlaybackMode,
  toggleLayer
} from "../src/ui/state.js";
import { SCENE_FRAME, buildArchPath, buildLabelLayout, buildMarkerLayout, centsToX, getArchHeight } from "../src/visual/geometry.js";

const results = [];

function check(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

check("centsToX maps octave endpoints into the planned string frame", () => {
  assert.equal(centsToX(0), SCENE_FRAME.stringStartX);
  assert.equal(centsToX(1200), SCENE_FRAME.stringEndX);
  assert.equal(centsToX(600), SCENE_FRAME.stringStartX + SCENE_FRAME.stringWidth / 2);
});

check("buildMarkerLayout promotes selected notes above the base marker size", () => {
  const diatonic = { cents: 386.314, roles: ["diatonic"] };
  const chromatic = { cents: 76.049, roles: ["chromatic"] };
  const base = buildMarkerLayout(diatonic);
  const selected = buildMarkerLayout(diatonic, SCENE_FRAME, { isSelected: true });
  const chromaticBase = buildMarkerLayout(chromatic);

  assert.ok(selected.y1 < base.y1);
  assert.ok(selected.y2 > base.y2);
  assert.ok(base.strokeWidth > chromaticBase.strokeWidth);
});

check("buildLabelLayout applies compact and hidden collision rules", () => {
  const pitches = [
    { id: "a", cents: 0 },
    { id: "b", cents: 40 },
    { id: "c", cents: 68 }
  ];

  const layout = buildLabelLayout(pitches);
  assert.equal(layout.find((entry) => entry.id === "b").mode, "compact");
  assert.equal(layout.find((entry) => entry.id === "c").mode, "hidden");
});

check("getArchHeight respects class caps and wrapped spans", () => {
  const pitches = [
    { cents: 0 },
    { cents: 386.314 },
    { cents: 696.578 },
    { cents: 772.627 }
  ];

  const third = { fromIndex: 0, toIndex: 1, class: "third" };
  const wolf = { fromIndex: 3, toIndex: 1, class: "sixth", wrapped: true, cents: 737.637 };
  const thirdHeight = getArchHeight(third, pitches);
  const wolfHeight = getArchHeight(wolf, pitches);

  assert.ok(thirdHeight.height <= thirdHeight.classCap);
  assert.ok(wolfHeight.height <= wolfHeight.classCap);
  assert.ok(wolfHeight.span > thirdHeight.span);
});

check("buildArchPath returns quadratic path commands for regular and wrapped intervals", () => {
  const pitches = [
    { cents: 0 },
    { cents: 386.314 },
    { cents: 772.627 }
  ];

  const regular = buildArchPath({ fromIndex: 0, toIndex: 1, class: "third" }, pitches);
  const wrapped = buildArchPath({ fromIndex: 2, toIndex: 1, class: "sixth", wrapped: true, cents: 737.637 }, pitches);

  assert.match(regular, /^M .* Q .*$/);
  assert.match(wrapped, /^M .* Q .* M .* Q .*$/);
});

check("all shipped tunings pass structural validation", () => {
  const tunings = createTunings();
  for (const tuning of Object.values(tunings)) {
    assert.doesNotThrow(() => validateTuningSystem(tuning));
  }
});

check("quarter-comma meantone exposes the expected key cents values", () => {
  const meantone = createTunings().meantone;
  const e = meantone.pitchClasses.find((entry) => entry.id === "e");
  const g = meantone.pitchClasses.find((entry) => entry.id === "g");
  const wolf = meantone.intervals.find((entry) => entry.id === "wolf-gs-eb");
  const semitone = meantone.intervals.find((entry) => entry.id === "semi-csd");
  const third = meantone.intervals.find((entry) => entry.id === "m3-ce");

  assert.equal(e.cents, 386.314);
  assert.equal(g.cents, 696.578);
  assert.equal(wolf.cents, 737.637);
  assert.equal(semitone.cents, 117.108);
  assert.equal(third.cents, 386.314);
  assert.deepEqual(third.ratio, { kind: "rational", numerator: 5, denominator: 4 });
});

check("comparison tunings derive interval cents from local pitch positions", () => {
  const { edo12, edo31 } = createTunings();
  const edo12Third = edo12.intervals.find((entry) => entry.id === "m3-ce");
  const edo31Third = edo31.intervals.find((entry) => entry.id === "m3-ce");

  assert.equal(edo12Third.cents, 400);
  assert.equal(Number(edo31Third.cents.toFixed(3)), Number(((10 / 31) * 1200).toFixed(3)));
});

check("meantone ships one explicit wolf interval and multiple pure major thirds", () => {
  const meantone = createTunings().meantone;
  const wolves = meantone.intervals.filter((entry) => entry.isWolf);
  const pureThirds = meantone.intervals.filter((entry) => entry.family === "third" && entry.isPure);

  assert.equal(wolves.length, 1);
  assert.ok(pureThirds.length >= 5);
});

check("meantone ships 11 regular fifths in the chain", () => {
  const meantone = createTunings().meantone;
  const regularFifths = meantone.intervals.filter((entry) => entry.family === "fifth" && entry.quality === "regular");

  assert.equal(regularFifths.length, 11);
  assert.ok(regularFifths.every((entry) => Number(entry.chainIndex) >= 0));
});

check("validator rejects duplicate pitch ids", () => {
  const meantone = createTunings().meantone;
  meantone.pitchClasses[1].id = meantone.pitchClasses[0].id;
  assert.throws(() => validateTuningSystem(meantone), /Duplicate pitch id/);
});

check("validator rejects unsupported ratio structures", () => {
  const meantone = createTunings().meantone;
  meantone.pitchClasses[0].ratio = { kind: "mystery", value: 1.1 };
  assert.throws(() => validateTuningSystem(meantone), /Unsupported ratio kind/);
});

check("UI render shows the default E-centered detail state", () => {
  const tunings = Object.fromEntries(
    Object.entries(createTunings()).map(([key, value]) => [key, validateTuningSystem(value)])
  );
  const state = createInitialState();
  const fakeApp = { innerHTML: "" };

  renderApp(fakeApp, state, tunings);

  assert.match(fakeApp.innerHTML, /Quarter-comma meantone/);
  assert.match(fakeApp.innerHTML, /<text class="detail-value"[^>]*>E<\/text>/);
  assert.match(fakeApp.innerHTML, /386\.3c/);
  assert.match(fakeApp.innerHTML, /chip-button active-third/);
});

check("UI render updates detail strip and active chips after state changes", () => {
  const tunings = Object.fromEntries(
    Object.entries(createTunings()).map(([key, value]) => [key, validateTuningSystem(value)])
  );
  const state = createInitialState();
  const fakeApp = { innerHTML: "" };

  toggleLayer(state, "wolf");
  selectInterval(state, "wolf-gs-eb");
  renderApp(fakeApp, state, tunings);

  assert.match(fakeApp.innerHTML, /Wolf Interval/);
  assert.match(fakeApp.innerHTML, /737\.6c/);
  assert.match(fakeApp.innerHTML, /active-wolf/);
});

check("narrative preset switches the scene into 31-EDO compare mode", () => {
  const tunings = Object.fromEntries(
    Object.entries(createTunings()).map(([key, value]) => [key, validateTuningSystem(value)])
  );
  const state = createInitialState();
  const fakeApp = { innerHTML: "" };

  applyPreset(state, "compare-31");
  renderApp(fakeApp, state, tunings);

  assert.equal(state.playbackMode, "ab");
  assert.equal(state.compareTarget, "edo31");
  assert.match(fakeApp.innerHTML, /31-EDO ghost overlay/);
  assert.match(fakeApp.innerHTML, /scene-compare/);
});

check("playback bar reflects explicit mode changes", () => {
  const tunings = Object.fromEntries(
    Object.entries(createTunings()).map(([key, value]) => [key, validateTuningSystem(value)])
  );
  const state = createInitialState();
  const fakeApp = { innerHTML: "" };

  setPlaybackMode(state, "chord");
  selectPitch(state, "g");
  renderApp(fakeApp, state, tunings);

  assert.match(fakeApp.innerHTML, /mode-button active" data-action="set-mode" data-mode="chord"/);
  assert.match(fakeApp.innerHTML, /A4 = 440Hz/);
});

check("responsive CSS preserves mobile horizontal viewport strategy", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

  assert.match(css, /\.scene-viewport\s*\{[\s\S]*overflow-x:\s*auto;/);
  assert.match(css, /\.scene-frame\s*\{[\s\S]*min-width:\s*1200px;/);
  assert.match(css, /@media\s*\(max-width:\s*900px\)/);
});

const failures = results.filter((entry) => !entry.ok);
for (const result of results) {
  if (result.ok) {
    console.log(`PASS ${result.name}`);
  } else {
    console.error(`FAIL ${result.name}`);
    console.error(result.error);
  }
}

if (failures.length > 0) {
  process.exitCode = 1;
} else {
  console.log(`All ${results.length} checks passed.`);
}
