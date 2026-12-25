/**
 * Shared mutable state between the DOM page and the fixed loom scene.
 * Scroll writes `progress` (0 hero · 1–9 passes · 10 finale); the scene
 * reads it every frame and damps the camera along the cloth. Nothing here
 * triggers React renders — UI state lives in the page, this is the wire.
 */
export type Tier = 0 | 1 | 2 | 3 | 4;
export type Pattern = 0 | 1 | 2; // plain · twill · satin

export interface JourneyState {
  /** Continuous scroll position: 0 hero, 1–9 stations, 10 finale. */
  progress: number;
  /** Station nearest the viewport centre, 0–8. */
  active: number;
  tier: Tier;
  /** 0 = loom assembled, 1 = layers exploded (drag / station 02). */
  explodeTarget: number;
  /** Weave pattern chosen at station 01. */
  pattern: Pattern;
  /** Station 04: contour/iridescence shader on the active band. */
  shader: boolean;
  /** Pointer x in -1..1 (desktop hero); the blue thread leans toward it. */
  pointerX: number;
  /** Measured frame rate, written by the scene for station 05. */
  fps: number;
  /** Effective device pixel ratio, written by the scene. */
  dpr: number;
  /** True on a software rasteriser (headless QA) — fps is not a device result. */
  software: boolean;
  /** Scene registers its invalidate so scroll can wake a demand frameloop. */
  invalidate: (() => void) | null;
}

export const newJourney = (): JourneyState => ({
  progress: 0,
  active: 0,
  tier: 2,
  explodeTarget: 0,
  pattern: 1,
  shader: false,
  pointerX: 0,
  fps: 0,
  dpr: 1,
  software: false,
  invalidate: null,
});
