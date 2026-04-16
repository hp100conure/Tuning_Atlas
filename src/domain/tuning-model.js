export function createPitch(index, id, label, cents, ratio, roles = []) {
  return { index, id, label, cents, ratio, roles };
}

export function clonePitchClasses(source) {
  return source.map((entry) => ({ ...entry, roles: [...(entry.roles ?? [])] }));
}

export function deriveIntervalCents(pitchClasses, template) {
  const from = pitchClasses[template.fromIndex].cents;
  const to = pitchClasses[template.toIndex].cents;
  return template.wrapped ? 1200 - from + to : to - from;
}

export function buildIntervalFromTemplate(template, pitchClasses, options = {}) {
  return {
    ...template,
    cents: options.keepCents ? template.cents : deriveIntervalCents(pitchClasses, template),
    ratio: options.ratio ?? null,
    isPure: options.isPure ?? false,
    isWolf: options.isWolf ?? false
  };
}

export function createTuningSystem(id, name, family, description, pitchClasses, intervalGroups, metadata = {}) {
  return {
    id,
    name,
    family,
    octaveRatio: 2,
    description,
    pitchClasses,
    intervals: intervalGroups.all,
    intervalGroups,
    metadata
  };
}

export function validateRatioValue(ratio, subject) {
  if (ratio == null) {
    return;
  }

  if (typeof ratio !== "object" || typeof ratio.kind !== "string") {
    throw new Error(`Invalid ratio structure for ${subject}`);
  }

  if (ratio.kind === "rational") {
    if (!Number.isFinite(ratio.numerator) || !Number.isFinite(ratio.denominator) || ratio.denominator === 0) {
      throw new Error(`Invalid rational ratio for ${subject}`);
    }
    return;
  }

  if (ratio.kind === "irrational") {
    if (!Number.isFinite(ratio.value)) {
      throw new Error(`Invalid irrational ratio for ${subject}`);
    }
    return;
  }

  throw new Error(`Unsupported ratio kind for ${subject}`);
}

export function validateTuningSystem(system) {
  const ids = new Set();
  let previousCents = -Infinity;

  for (const [expectedIndex, pitchClass] of system.pitchClasses.entries()) {
    if (ids.has(pitchClass.id)) {
      throw new Error(`Duplicate pitch id: ${pitchClass.id}`);
    }
    if (pitchClass.index !== expectedIndex) {
      throw new Error(`Pitch index mismatch for ${pitchClass.id}`);
    }
    if (pitchClass.cents < 0 || pitchClass.cents >= 1200) {
      throw new Error(`Pitch cents out of range for ${pitchClass.id}`);
    }
    if (pitchClass.cents <= previousCents) {
      throw new Error(`Pitch cents must be ascending for ${pitchClass.id}`);
    }

    ids.add(pitchClass.id);
    previousCents = pitchClass.cents;
    validateRatioValue(pitchClass.ratio, `pitch ${pitchClass.id}`);
  }

  for (const interval of system.intervals) {
    if (interval.fromIndex < 0 || interval.fromIndex >= system.pitchClasses.length) {
      throw new Error(`Interval fromIndex out of range: ${interval.id}`);
    }
    if (interval.toIndex < 0 || interval.toIndex >= system.pitchClasses.length) {
      throw new Error(`Interval toIndex out of range: ${interval.id}`);
    }

    validateRatioValue(interval.ratio, `interval ${interval.id}`);
  }

  return system;
}
