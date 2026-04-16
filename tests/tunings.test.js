import test from "node:test";
import assert from "node:assert/strict";

import { createTunings, validateTuningSystem } from "../src/adapters/tunings.js";

test("all shipped tunings pass structural validation", () => {
  const tunings = createTunings();

  for (const tuning of Object.values(tunings)) {
    assert.doesNotThrow(() => validateTuningSystem(tuning));
  }
});

test("quarter-comma meantone exposes the expected key cents values", () => {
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

test("comparison tunings derive their interval cents from local pitch positions", () => {
  const { edo12, edo31 } = createTunings();
  const edo12Third = edo12.intervals.find((entry) => entry.id === "m3-ce");
  const edo31Third = edo31.intervals.find((entry) => entry.id === "m3-ce");

  assert.equal(edo12Third.cents, 400);
  assert.equal(Number(edo31Third.cents.toFixed(3)), Number(((10 / 31) * 1200).toFixed(3)));
});

test("meantone currently ships one explicit wolf interval and pure major-third intervals", () => {
  const meantone = createTunings().meantone;
  const wolves = meantone.intervals.filter((entry) => entry.isWolf);
  const pureThirds = meantone.intervals.filter((entry) => entry.family === "third" && entry.isPure);

  assert.equal(wolves.length, 1);
  assert.ok(pureThirds.length >= 5);
});
