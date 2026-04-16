import { AudioEngine } from "./audio/engine.js";
import { createTunings, validateTuningSystem } from "./adapters/tunings.js";
import { handlePlayback } from "./ui/playback.js";
import { renderApp } from "./ui/render.js";
import {
  applyPreset,
  clearHoverTarget,
  createInitialState,
  selectInterval,
  selectPitch,
  setHoverTarget,
  setMainTuning,
  setPlaybackMode,
  setTimbrePreset,
  toggleLayer
} from "./ui/state.js";

export function mountMonochordAtlas(app) {
  if (!app) {
    throw new Error("mountMonochordAtlas requires a container element.");
  }

  const tunings = Object.fromEntries(
    Object.entries(createTunings()).map(([key, value]) => [key, validateTuningSystem(value)])
  );
  const audio = new AudioEngine();
  const state = createInitialState();

  function render() {
    renderApp(app, state, tunings);
  }

  async function onClick(event) {
    const target = event.target.closest("[data-action], [data-kind]");
    if (!target) {
      return;
    }

    const action = target.dataset.action;
    if (action === "set-tuning") {
      setMainTuning(state, tunings, target.dataset.tuning);
      render();
      return;
    }
    if (action === "toggle-layer") {
      toggleLayer(state, target.dataset.layer);
      render();
      return;
    }
    if (action === "set-mode") {
      setPlaybackMode(state, target.dataset.mode);
      render();
      return;
    }
    if (action === "set-timbre") {
      setTimbrePreset(state, target.dataset.preset);
      render();
      return;
    }
    if (action === "play") {
      state.status = await handlePlayback(state, tunings, audio);
      render();
      return;
    }

    if (target.dataset.kind === "preset") {
      applyPreset(state, target.dataset.id);
      render();
      return;
    }
    if (target.dataset.kind === "pitch") {
      selectPitch(state, target.dataset.id);
      render();
      return;
    }
    if (target.dataset.kind === "interval") {
      selectInterval(state, target.dataset.id);
      render();
    }
  }

  function onPointerOver(event) {
    const target = event.target.closest("[data-kind='pitch'], [data-kind='interval']");
    if (!target) {
      return;
    }

    setHoverTarget(state, target.dataset.kind, target.dataset.id);
    render();
  }

  function onPointerOut(event) {
    if (!event.target.closest("[data-kind='pitch'], [data-kind='interval']")) {
      return;
    }

    clearHoverTarget(state);
    render();
  }

  app.addEventListener("click", onClick);
  app.addEventListener("pointerover", onPointerOver);
  app.addEventListener("pointerout", onPointerOut);
  render();

  return () => {
    app.removeEventListener("click", onClick);
    app.removeEventListener("pointerover", onPointerOver);
    app.removeEventListener("pointerout", onPointerOut);
    app.innerHTML = "";
    audio.dispose();
  };
}
