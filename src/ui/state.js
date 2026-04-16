import { SCENE_PRESETS, getPreset } from "./presets.js";

export function createInitialState() {
  return {
    mainTuning: "meantone",
    compareTarget: "edo12",
    activePreset: "pure-major-third",
    activeLayers: new Set(SCENE_PRESETS["pure-major-third"].activeLayers),
    selected: { ...SCENE_PRESETS["pure-major-third"].selected },
    hoverTarget: null,
    playbackMode: "single",
    timbrePreset: "pure",
    status: "E가 기본 선택된 상태에서 시작합니다."
  };
}

export function getMainTuning(state, tunings) {
  return tunings[state.mainTuning];
}

export function getCompareTargetId(state) {
  if (state.playbackMode === "ab") {
    return state.compareTarget;
  }
  return state.mainTuning === "meantone" ? "edo12" : null;
}

export function getActiveTarget(state) {
  return state.hoverTarget ?? state.selected;
}

export function getSelectedPitch(system, target) {
  if (!target) {
    return system.pitchClasses[0];
  }
  if (target.kind === "pitch") {
    return system.pitchClasses.find((entry) => entry.id === target.id) ?? system.pitchClasses[0];
  }
  const interval = system.intervals.find((entry) => entry.id === target.id) ?? system.intervals[0];
  return system.pitchClasses[interval.fromIndex];
}

export function getSelectedInterval(system, target) {
  if (!target || target.kind !== "interval") {
    return null;
  }
  return system.intervals.find((entry) => entry.id === target.id) ?? null;
}

export function applyPreset(state, presetId) {
  const preset = getPreset(presetId);
  state.activePreset = presetId;
  state.mainTuning = preset.mainTuning;
  state.compareTarget = preset.compareTarget;
  state.playbackMode = preset.playbackMode;
  state.activeLayers = new Set(preset.activeLayers);
  state.selected = { ...preset.selected };
  state.hoverTarget = null;
  state.status = `${preset.title} 장면으로 전환했습니다.`;
}

export function setMainTuning(state, tunings, tuningId) {
  state.mainTuning = tuningId;
  state.activePreset = "";
  state.hoverTarget = null;
  if (tuningId !== "meantone" && state.compareTarget === tuningId) {
    state.compareTarget = tuningId === "edo31" ? "edo12" : "edo31";
  }
  state.status = `${tunings[tuningId].name} 단독 씬을 보고 있습니다.`;
}

export function toggleLayer(state, layerKey) {
  if (state.activeLayers.has(layerKey)) {
    state.activeLayers.delete(layerKey);
  } else {
    if (state.activeLayers.size >= 2) {
      const [first] = state.activeLayers;
      state.activeLayers.delete(first);
    }
    state.activeLayers.add(layerKey);
  }
  state.activePreset = "";
  state.status = `${layerKey} layer 표시를 갱신했습니다.`;
}

export function setPlaybackMode(state, mode) {
  state.playbackMode = mode;
  state.status = `${mode.toUpperCase()} 재생 모드로 전환했습니다.`;
}

export function setTimbrePreset(state, preset) {
  state.timbrePreset = preset;
  state.status = `${preset === "pure" ? "Pure" : "Composite"} 음색으로 전환했습니다.`;
}

export function selectPitch(state, pitchId) {
  state.selected = { kind: "pitch", id: pitchId };
  state.activePreset = "";
  state.status = `${pitchId.toUpperCase()}를 선택했습니다.`;
}

export function selectInterval(state, intervalId) {
  state.selected = { kind: "interval", id: intervalId };
  state.activePreset = "";
  state.status = `${intervalId} interval을 선택했습니다.`;
}

export function setHoverTarget(state, kind, id) {
  state.hoverTarget = { kind, id };
}

export function clearHoverTarget(state) {
  state.hoverTarget = null;
}
