import { getActiveTarget, getMainTuning, getSelectedInterval } from "./state.js";

export async function handlePlayback(state, tunings, audio) {
  const mainTuning = getMainTuning(state, tunings);
  const activeTarget = getActiveTarget(state);

  if (state.playbackMode === "ab") {
    const compareTuning = tunings[state.compareTarget];
    await audio.playCompare(mainTuning, compareTuning, activeTarget, state.timbrePreset);
    return `${mainTuning.name} -> ${compareTuning.name} A/B 비교를 재생합니다.`;
  }

  if (state.playbackMode === "chord") {
    const pitchId = activeTarget.kind === "pitch"
      ? activeTarget.id
      : mainTuning.pitchClasses[getSelectedInterval(mainTuning, activeTarget).fromIndex].id;
    const triads = {
      c: ["c", "e", "g"],
      d: ["d", "fs", "a"],
      f: ["f", "a", "c"],
      g: ["g", "b", "d"],
      e: ["c", "e", "g"]
    };
    await audio.playTriad(mainTuning, triads[pitchId] ?? ["c", "e", "g"], state.timbrePreset);
    return "현재 초점에 맞춘 화음을 재생합니다.";
  }

  if (activeTarget.kind === "pitch") {
    await audio.playPitch(mainTuning, activeTarget.id, state.timbrePreset);
    return `${mainTuning.name}의 ${activeTarget.id.toUpperCase()}를 재생합니다.`;
  }

  const interval = getSelectedInterval(mainTuning, activeTarget);
  await audio.playInterval(mainTuning, interval, state.timbrePreset);
  return `${interval.quality} interval을 재생합니다.`;
}
