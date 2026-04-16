export const SCENE_FRAME = {
  viewBoxWidth: 1200,
  viewBoxHeight: 720,
  stringStartX: 80,
  stringEndX: 1120,
  stringWidth: 1040,
  stringY: 320,
  labelBaseY: 388,
  detailStripTopY: 470,
  narrativeY: 640
};

const FAMILY_CAPS = {
  semitone: 36,
  tone: 56,
  third: 118,
  fourth: 156,
  fifth: 212,
  sixth: 236,
  octave: 252
};

const FAMILY_SCALES = {
  semitone: 0.22,
  tone: 0.22,
  third: 0.3,
  fourth: 0.3,
  fifth: 0.34,
  sixth: 0.34,
  octave: 0.34
};

export function centsToX(cents, frame = SCENE_FRAME) {
  return frame.stringStartX + (cents / 1200) * frame.stringWidth;
}

export function buildMarkerLayout(pitch, frame = SCENE_FRAME, options = {}) {
  const isSelected = Boolean(options.isSelected);
  const baseHeight = pitch.roles?.includes("chromatic") ? 12 : 18;
  const markerHeight = isSelected ? baseHeight + 10 : baseHeight;
  const strokeWidth = isSelected ? (pitch.roles?.includes("chromatic") ? 2.5 : 3) : pitch.roles?.includes("chromatic") ? 1.5 : 2;

  return {
    x: centsToX(pitch.cents, frame),
    y1: frame.stringY - markerHeight,
    y2: frame.stringY + markerHeight,
    strokeWidth
  };
}

function getIntervalEnds(interval, pitches, frame) {
  return {
    fromX: centsToX(interval.displayFromCents ?? pitches[interval.fromIndex].cents, frame),
    toX: centsToX(interval.displayToCents ?? pitches[interval.toIndex].cents, frame)
  };
}

export function getArchHeight(interval, pitches, frame = SCENE_FRAME) {
  const { fromX, toX } = getIntervalEnds(interval, pitches, frame);
  const classCap = FAMILY_CAPS[interval.class] ?? 96;
  const familyScale = FAMILY_SCALES[interval.class] ?? 0.28;
  const span = interval.wrapped
    ? (frame.stringEndX - fromX) + (toX - frame.stringStartX)
    : Math.abs(toX - fromX);
  const height = Math.min(classCap, Math.max(classCap * 0.38, span * familyScale));
  return { classCap, familyScale, span, height };
}

export function buildArchPath(interval, pitches, frame = SCENE_FRAME) {
  const { fromX, toX } = getIntervalEnds(interval, pitches, frame);
  const { height } = getArchHeight(interval, pitches, frame);

  if (interval.wrapped) {
    const leftMid = fromX + (frame.stringEndX - fromX) / 2;
    const rightMid = frame.stringStartX + (toX - frame.stringStartX) / 2;
    const topY = frame.stringY - height;
    return [
      `M ${fromX} ${frame.stringY}`,
      `Q ${leftMid} ${topY} ${frame.stringEndX} ${frame.stringY}`,
      `M ${frame.stringStartX} ${frame.stringY}`,
      `Q ${rightMid} ${topY} ${toX} ${frame.stringY}`
    ].join(" ");
  }

  const midX = (fromX + toX) / 2;
  return `M ${fromX} ${frame.stringY} Q ${midX} ${frame.stringY - height} ${toX} ${frame.stringY}`;
}

export function buildLabelLayout(pitches, frame = SCENE_FRAME) {
  const layouts = pitches
    .map((pitch) => ({
      id: pitch.id,
      x: centsToX(pitch.cents, frame),
      mode: "default"
    }))
    .sort((a, b) => a.x - b.x);

  for (let index = 1; index < layouts.length; index += 1) {
    const previous = layouts[index - 1];
    const current = layouts[index];
    const gap = current.x - previous.x;

    if (gap < 28) {
      current.mode = "hidden";
      continue;
    }

    if (gap < 44) {
      current.mode = "compact";
    }
  }

  return layouts;
}
