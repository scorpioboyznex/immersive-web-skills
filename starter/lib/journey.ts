/**
 * Shared mutable state between the DOM page and the fixed 3D yard.
 * Scroll writes `progress` (0 hero · 1–9 stations · 10 finale); the scene
 * reads it every frame and damps the camera along the tail. Nothing here
 * triggers React renders — UI state lives in the page, this is the wire.
 */
export type Tier = 0 | 1 | 2 | 3 | 4;

export interface JourneyState {
  /** Continuous scroll position across keyframes: 0 hero, 1–9 stations, 10 finale. */
  progress: number;
  /** Station nearest the viewport centre, 0–8. */
  active: number;
  tier: Tier;
  /** 0 = segments joined, 1 = split apart (drag / station 02). */
  explodeTarget: number;
  /** Ground light chosen at station 01: 0 dawn fog, 1 paper, 2 night ink. */
  ground: 0 | 1 | 2;
  /** Station 04: shader skin on the active segment. */
  shader: boolean;
  /** Segment under the pointer, -1 for none. */
  hover: number;
  /** Measured frame rate, written by the scene for station 05. */
  fps: number;
  /** Effective device pixel ratio, written by the scene. */
  dpr: number;
  /** True on a software rasteriser (headless QA) — fps is not a device result. */
  software: boolean;
  /** Scene registers its invalidate so scroll can wake a demand frameloop. */
  invalidate: (() => void) | null;
  /** Page registers station navigation for segment clicks. */
  onPick: ((station: number) => void) | null;
}

export const newJourney = (): JourneyState => ({
  progress: 0,
  active: 0,
  tier: 2,
  explodeTarget: 0,
  ground: 0,
  shader: false,
  hover: -1,
  fps: 0,
  dpr: 1,
  software: false,
  invalidate: null,
  onPick: null,
});
