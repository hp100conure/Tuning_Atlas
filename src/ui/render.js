import { PILL_ORDER, SCENE_PRESETS } from "./presets.js";
import {
  getActiveTarget,
  getCompareTargetId,
  getMainTuning,
  getSelectedInterval,
  getSelectedPitch
} from "./state.js";
import { SCENE_FRAME, buildArchPath, buildLabelLayout, buildMarkerLayout, centsToX } from "../visual/geometry.js";

function formatCents(value) {
  return `${value.toFixed(1)}c`;
}

function getPitchToneClass(pitch, isSelected) {
  const classes = [];
  classes.push(pitch.roles?.includes("chromatic") ? "marker-chromatic" : "marker-diatonic");
  if (pitch.roles?.includes("wolf-boundary")) {
    classes.push("marker-wolf");
  }
  if (isSelected) {
    classes.push("marker-selected");
  }
  return classes.join(" ");
}

function buildDetailContent(state, tunings, mainTuning) {
  const activeTarget = getActiveTarget(state);
  const compareTargetId = getCompareTargetId(state);
  const compareTuning = compareTargetId ? tunings[compareTargetId] : null;

  if (activeTarget?.kind === "interval") {
    const interval = getSelectedInterval(mainTuning, activeTarget);
    const fromPitch = mainTuning.pitchClasses[interval.fromIndex];
    const toPitch = mainTuning.pitchClasses[interval.toIndex];

    return {
      title: interval.quality === "wolf interval" ? "Wolf Interval" : `${fromPitch.label}-${toPitch.label}`,
      value: formatCents(interval.cents),
      subValue: interval.ratio?.kind === "rational"
        ? `${interval.ratio.numerator}:${interval.ratio.denominator}`
        : interval.ratio?.expression ?? (interval.isWolf ? "irregular" : interval.quality),
      support: interval.isWolf
        ? "wolf interval / diminished sixth"
        : interval.quality === "chromatic" || interval.quality === "diatonic"
          ? `${interval.quality} semitone`
          : `${interval.quality} ${interval.class}`
    };
  }

  const pitch = getSelectedPitch(mainTuning, activeTarget);
  const comparePitch = compareTuning?.pitchClasses.find((entry) => entry.id === pitch.id);
  const delta = comparePitch ? pitch.cents - comparePitch.cents : null;
  const roleText = pitch.roles?.includes("wolf-boundary")
    ? "wolf boundary"
    : pitch.roles?.includes("chromatic")
      ? "chromatic pitch"
      : "diatonic pitch";

  return {
    title: pitch.label,
    value: formatCents(pitch.cents),
    subValue: pitch.ratio?.kind === "rational"
      ? `${pitch.ratio.numerator}:${pitch.ratio.denominator}`
      : pitch.ratio?.expression ?? roleText,
    support: delta == null
      ? roleText
      : `${compareTuning.name} 대비 ${delta > 0 ? "+" : ""}${delta.toFixed(1)}c`
  };
}

function getVisibleIntervals(state, mainTuning) {
  const visible = [];
  for (const layerKey of state.activeLayers) {
    visible.push(...(mainTuning.intervalGroups[layerKey] ?? []));
  }
  return visible;
}

function intervalTouchesTarget(interval, target, system) {
  if (!target) {
    return false;
  }
  if (target.kind === "interval") {
    return target.id === interval.id;
  }

  const pitch = system.pitchClasses.find((entry) => entry.id === target.id);
  if (!pitch) {
    return false;
  }
  return interval.fromIndex === pitch.index || interval.toIndex === pitch.index;
}

function getPriorityBucket(interval) {
  if (interval.displayPriority >= 8) {
    return 3;
  }
  if (interval.displayPriority >= 5) {
    return 2;
  }
  return 1;
}

function buildMarkerSvg(state, mainTuning, compareTuning) {
  const activeTarget = getActiveTarget(state);
  const labelLayouts = new Map(buildLabelLayout(mainTuning.pitchClasses).map((entry) => [entry.id, entry]));

  const compareGhosts = compareTuning && compareTuning.id !== mainTuning.id
    ? compareTuning.pitchClasses.map((pitch) => {
      const x = centsToX(pitch.cents);
      return `<line class="ghost-marker" x1="${x}" y1="${SCENE_FRAME.stringY - 12}" x2="${x}" y2="${SCENE_FRAME.stringY + 12}"></line>`;
    }).join("")
    : "";

  const compareGhostLabels = compareTuning && compareTuning.id !== mainTuning.id && state.playbackMode === "ab"
    ? compareTuning.pitchClasses.map((pitch) => {
      const x = centsToX(pitch.cents);
      return `<text class="ghost-label" x="${x}" y="${SCENE_FRAME.labelBaseY - 44}" text-anchor="middle">${pitch.label}</text>`;
    }).join("")
    : "";

  const markers = mainTuning.pitchClasses.map((pitch) => {
    const isSelected = activeTarget?.kind === "pitch" && activeTarget.id === pitch.id;
    const layout = buildMarkerLayout(pitch, SCENE_FRAME, { isSelected });
    const labelLayout = labelLayouts.get(pitch.id);
    const isHidden = labelLayout?.mode === "hidden";
    const labelY = labelLayout?.mode === "compact" ? SCENE_FRAME.labelBaseY + 22 : SCENE_FRAME.labelBaseY;
    const lineToneClass = pitch.roles?.includes("wolf-boundary")
      ? "marker-line-wolf"
      : pitch.roles?.includes("chromatic")
        ? "marker-line-chromatic"
        : "marker-line-diatonic";
    const badge = pitch.roles?.includes("wolf-boundary")
      ? `<text class="marker-badge" x="${layout.x}" y="${labelY + 34}" fill="var(--accent-wolf)" text-anchor="middle">wolf</text>`
      : "";

    return `
      <g data-kind="pitch" data-id="${pitch.id}" tabindex="0" class="${getPitchToneClass(pitch, isSelected)}">
        <line class="marker ${lineToneClass} ${isSelected ? "marker-line-selected" : ""}" x1="${layout.x}" y1="${layout.y1}" x2="${layout.x}" y2="${layout.y2}" stroke-width="${layout.strokeWidth}"></line>
        ${isHidden ? "" : `<text class="marker-label" x="${layout.x}" y="${labelY}" text-anchor="middle">${pitch.label}</text>`}
        ${isHidden ? "" : `<text class="marker-cents" x="${layout.x}" y="${labelY + 23}" text-anchor="middle">${pitch.cents.toFixed(1)}</text>`}
        ${isHidden ? "" : badge}
      </g>
    `;
  }).join("");

  return `${compareGhosts}${compareGhostLabels}${markers}`;
}

function buildIntervalSvg(state, mainTuning) {
  const activeTarget = getActiveTarget(state);
  const visibleIntervals = getVisibleIntervals(state, mainTuning).sort((a, b) => a.displayPriority - b.displayPriority);
  const activeByFamily = new Map();

  for (const layerKey of state.activeLayers) {
    const layerIntervals = visibleIntervals.filter((entry) => entry.family === layerKey);
    const featured = layerIntervals
      .filter((entry) => intervalTouchesTarget(entry, activeTarget, mainTuning))
      .sort((a, b) => b.displayPriority - a.displayPriority);

    if (featured.length > 0) {
      activeByFamily.set(layerKey, new Set(featured.slice(0, 2).map((entry) => entry.id)));
    } else {
      activeByFamily.set(layerKey, new Set(layerIntervals.slice(-2).map((entry) => entry.id)));
    }
  }

  const neutral = [];
  const active = [];

  for (const interval of visibleIntervals) {
    const path = buildArchPath(interval, mainTuning.pitchClasses);
    const isSelected = activeTarget?.kind === "interval" && activeTarget.id === interval.id;
    const isHovered = state.hoverTarget?.kind === "interval" && state.hoverTarget.id === interval.id;
    const isActive = activeByFamily.get(interval.family)?.has(interval.id) || isSelected || isHovered;
    const classes = [
      "interval-path",
      `interval-${interval.family}`,
      isActive ? "interval-active" : "interval-neutral",
      `interval-priority-${getPriorityBucket(interval)}`
    ];

    if (isSelected) {
      classes.push("is-selected");
    }
    if (isHovered) {
      classes.push("is-hovered");
    }

    const markup = `<path data-kind="interval" data-id="${interval.id}" class="${classes.join(" ")}" d="${path}"></path>`;
    if (isActive) {
      active.push(markup);
    } else {
      neutral.push(markup);
    }
  }

  return { neutral: neutral.join(""), active: active.join("") };
}

function renderScene(state, tunings) {
  const mainTuning = getMainTuning(state, tunings);
  const compareTargetId = getCompareTargetId(state);
  const compareTuning = compareTargetId ? tunings[compareTargetId] : null;
  const preset = state.activePreset ? SCENE_PRESETS[state.activePreset] : null;
  const detail = buildDetailContent(state, tunings, mainTuning);
  const intervalSvg = buildIntervalSvg(state, mainTuning);
  const compareLabel = compareTuning && compareTuning.id !== mainTuning.id
    ? `<div class="scene-compare"><span>Base</span><strong>${mainTuning.name}</strong><span>Compare</span><strong>${compareTuning.name}</strong></div>`
    : "";

  return `
    <section class="scene-section">
      <div class="scene-viewport">
        <div class="scene-frame">
          <div class="scene-meta">
            <div class="scene-copy">
              <div class="scene-copy-row">
                <div>
                  <p class="eyebrow">${mainTuning.name}</p>
                  <h2 class="scene-title">${preset?.title ?? mainTuning.name}</h2>
                </div>
                ${compareLabel}
              </div>
              <p class="scene-subtitle">${preset?.subtitle ?? mainTuning.description}</p>
            </div>
            <div class="chip-stack">
              <div class="chip-stack-label">Layers</div>
              <div class="chip-row">
                ${[
                  ["fifth", "5th"],
                  ["third", "M3"],
                  ["semi", "Semi"],
                  ["wolf", "Wolf"]
                ].map(([key, label]) => `
                  <button class="chip-button ${state.activeLayers.has(key) ? `active-${key === "third" ? "third" : key}` : ""}" data-action="toggle-layer" data-layer="${key}">${label}</button>
                `).join("")}
              </div>
            </div>
          </div>
          <svg class="scene-svg" viewBox="0 0 1200 720" role="img" aria-label="Monochord scene">
            <rect class="scene-paper" x="18" y="18" width="1164" height="684" rx="26" ry="26"></rect>
            <rect class="scene-inset" x="34" y="34" width="1132" height="652" rx="18" ry="18"></rect>
            <text class="scene-caption" x="78" y="64">Quarter-comma meantone monochord</text>
            <text class="scene-endpoint" x="${SCENE_FRAME.stringStartX}" y="${SCENE_FRAME.stringY + 146}" text-anchor="middle">C</text>
            <text class="scene-endpoint-muted" x="${SCENE_FRAME.stringStartX}" y="${SCENE_FRAME.stringY + 166}" text-anchor="middle">0.0c</text>
            <text class="scene-endpoint" x="${SCENE_FRAME.stringEndX}" y="${SCENE_FRAME.stringY + 146}" text-anchor="middle">C'</text>
            <text class="scene-endpoint-muted" x="${SCENE_FRAME.stringEndX}" y="${SCENE_FRAME.stringY + 166}" text-anchor="middle">1200.0c</text>
            <text class="scene-caption" x="${SCENE_FRAME.stringStartX}" y="${SCENE_FRAME.stringY - 132}">Diapason</text>
            ${compareTuning && compareTuning.id !== mainTuning.id ? `
              <g transform="translate(920, 74)">
                <rect class="compare-overlay-badge" x="0" y="0" width="198" height="38" rx="19" ry="19"></rect>
                <text class="compare-overlay-label" x="18" y="24">${compareTuning.name} ghost overlay</text>
              </g>
            ` : ""}
            <line class="string-guide" x1="${SCENE_FRAME.stringStartX}" y1="${SCENE_FRAME.stringY - 110}" x2="${SCENE_FRAME.stringEndX}" y2="${SCENE_FRAME.stringY - 110}"></line>
            <line class="string-line" x1="${SCENE_FRAME.stringStartX}" y1="${SCENE_FRAME.stringY}" x2="${SCENE_FRAME.stringEndX}" y2="${SCENE_FRAME.stringY}"></line>
            <g data-layer="neutral-arches">${intervalSvg.neutral}</g>
            <g data-layer="active-arches">${intervalSvg.active}</g>
            ${buildMarkerSvg(state, mainTuning, compareTuning)}
            <g transform="translate(0, ${SCENE_FRAME.detailStripTopY})">
              <rect class="detail-strip" x="250" y="0" width="700" height="110" rx="24" ry="24"></rect>
              <text class="detail-label" x="320" y="34">Focus</text>
              <text class="detail-value" x="320" y="74">${detail.title}</text>
              <text class="detail-support" x="500" y="74">${detail.value}</text>
              <text class="detail-support" x="660" y="74">${detail.subValue}</text>
              <text class="detail-support" x="320" y="95">${detail.support}</text>
            </g>
            <g transform="translate(0, ${SCENE_FRAME.narrativeY})">
              ${PILL_ORDER.map((id, index) => {
                const presetEntry = SCENE_PRESETS[id];
                const x = 150 + index * 235;
                const active = state.activePreset === id;
                return `
                  <g data-kind="preset" data-id="${id}">
                    <rect x="${x}" y="0" width="188" height="42" rx="21" ry="21" fill="${active ? "#171413" : "rgba(255,251,246,0.86)"}" stroke="rgba(85,60,42,0.18)"></rect>
                    <text x="${x + 26}" y="26" fill="${active ? "#fff7f0" : "#6f655e"}" font-size="13">${index + 1}</text>
                    <text x="${x + 46}" y="26" fill="${active ? "#fff7f0" : "#171413"}" font-size="14">${presetEntry.label}</text>
                  </g>
                `;
              }).join("")}
            </g>
          </svg>
        </div>
      </div>
      <div class="playback-bar">
        <div class="playback-controls">
          ${[
            ["single", "Single"],
            ["chord", "Chord"],
            ["ab", "A/B"]
          ].map(([mode, label]) => `<button class="mode-button ${state.playbackMode === mode ? "active" : ""}" data-action="set-mode" data-mode="${mode}">${label}</button>`).join("")}
          <button class="play-button active" data-action="play">Play</button>
        </div>
        <div class="playback-group">
          <button class="mode-button ${state.timbrePreset === "pure" ? "active" : ""}" data-action="set-timbre" data-preset="pure">Pure</button>
          <button class="mode-button ${state.timbrePreset === "composite" ? "active" : ""}" data-action="set-timbre" data-preset="composite">Composite</button>
        </div>
        <div class="playback-group">
          <div class="reference-readout">A4 = 440Hz</div>
          <div class="status-line">${state.status}</div>
        </div>
      </div>
    </section>
  `;
}

export function renderApp(app, state, tunings) {
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <h1 class="brand">Monochord Atlas</h1>
        <div class="tuning-switcher">
          ${[
            ["meantone", "Meantone"],
            ["edo12", "12-EDO"],
            ["edo31", "31-EDO"]
          ].map(([id, label]) => `<button class="pill-button switch-button ${state.mainTuning === id ? "active" : ""}" data-action="set-tuning" data-tuning="${id}">${label}</button>`).join("")}
        </div>
      </header>
      ${renderScene(state, tunings)}
    </div>
  `;
}
