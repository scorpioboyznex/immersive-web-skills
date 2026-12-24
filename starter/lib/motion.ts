/**
 * One gate for every moving thing on the page.
 * Motion runs only when the user has not asked for reduced motion,
 * has not pressed Pause, the tab is visible, and the stage is on screen.
 */
export interface MotionState {
  reduced: boolean;
  paused: boolean;
  hidden: boolean;
  inView: boolean;
}

export function motionAllowed(s: MotionState): boolean {
  return !s.reduced && !s.paused && !s.hidden && s.inView;
}

export type GlDecision =
  | { mode: "webgl"; reason: string }
  | { mode: "fallback"; reason: string };

const SOFTWARE_RENDERER =
  /swiftshader|llvmpipe|software rasterizer|mesa.*offscreen|angle \(google/i;

/**
 * Decide whether this device gets the real 3D scene or the 2D blueprint.
 * - `?gl=0` is the kill-switch: always the 2D drawing.
 * - `?gl=1` forces WebGL (QA / screenshots on headless machines).
 * - Software renderers never load the three.js chunk: a slideshow is worse
 *   than a good drawing, and it burns battery for nothing.
 */
export function detectGl(search: string): GlDecision {
  const gl = new URLSearchParams(search).get("gl");
  if (gl === "0") return { mode: "fallback", reason: "kill-switch ?gl=0" };
  if (gl === "1") return { mode: "webgl", reason: "forced ?gl=1" };

  try {
    const canvas = document.createElement("canvas");
    const ctx =
      canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!ctx) return { mode: "fallback", reason: "no WebGL context" };

    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : "";
    if (renderer && SOFTWARE_RENDERER.test(renderer)) {
      return { mode: "fallback", reason: "software renderer" };
    }
    return { mode: "webgl", reason: renderer || "WebGL available" };
  } catch {
    return { mode: "fallback", reason: "WebGL probe failed" };
  }
}
