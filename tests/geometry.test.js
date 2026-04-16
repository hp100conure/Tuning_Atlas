import test from "node:test";
import assert from "node:assert/strict";

import { SCENE_FRAME, buildArchPath, buildLabelLayout, buildMarkerLayout, centsToX, getArchHeight } from "../src/visual/geometry.js";

test("centsToX maps octave endpoints into the planned string frame", () => {
  assert.equal(centsToX(0), SCENE_FRAME.stringStartX);
  assert.equal(centsToX(1200), SCENE_FRAME.stringEndX);
  assert.equal(centsToX(600), SCENE_FRAME.stringStartX + SCENE_FRAME.stringWidth / 2);
});

test("buildMarkerLayout promotes selected notes above the base marker size", () => {
  const diatonic = { cents: 386.314, roles: ["diatonic"] };
  const chromatic = { cents: 76.049, roles: ["chromatic"] };

  const base = buildMarkerLayout(diatonic);
  const selected = buildMarkerLayout(diatonic, SCENE_FRAME, { isSelected: true });
  const chromaticBase = buildMarkerLayout(chromatic);

  assert.ok(selected.y1 < base.y1);
  assert.ok(selected.y2 > base.y2);
  assert.ok(base.strokeWidth > chromaticBase.strokeWidth);
});

test("buildLabelLayout applies compact and hidden collision rules", () => {
  const pitches = [
    { id: "a", cents: 0 },
    { id: "b", cents: 30 },
    { id: "c", cents: 55 }
  ];

  const layout = buildLabelLayout(pitches);
  assert.equal(layout.find((entry) => entry.id === "b").mode, "compact");
  assert.equal(layout.find((entry) => entry.id === "c").mode, "hidden");
});

test("getArchHeight respects class caps and wrapped spans", () => {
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

test("buildArchPath returns quadratic path commands for regular and wrapped intervals", () => {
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
