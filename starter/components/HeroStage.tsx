"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Fallback2D from "./Fallback2D";
import { useMotionPrefs } from "./motion-context";
import { detectGl, motionAllowed, type GlDecision } from "@/lib/motion";

// three.js is never in the first paint: it loads only after the GPU gate
// says this device deserves it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function HeroStage() {
  const { reduced, paused } = useMotionPrefs();
  const [gl, setGl] = useState<GlDecision | null>(null);
  const [hidden, setHidden] = useState(false);
  const [inView, setInView] = useState(true);
  // Render a short warm-up burst so a paused/reduced visit still gets one
  // composed frame instead of a blank canvas, then stop the frameloop.
  const [warm, setWarm] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGl(detectGl(window.location.search));
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    const el = stageRef.current;
    const io = el
      ? new IntersectionObserver(
          (entries) => setInView(entries[0]?.isIntersecting ?? true),
          { threshold: 0.05 },
        )
      : null;
    if (el && io) io.observe(el);
    const t = window.setTimeout(() => setWarm(false), 900);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  const animate = motionAllowed({ reduced, paused, hidden, inView });
  const running = animate || (warm && !hidden && inView);
  const glOn = gl?.mode === "webgl";

  return (
    <div className="stage" ref={stageRef}>
      <div className="stage-frame" aria-hidden="true">
        <span className="stage-tick stage-tick--tl" />
        <span className="stage-tick stage-tick--tr" />
        <span className="stage-tick stage-tick--bl" />
        <span className="stage-tick stage-tick--br" />
      </div>

      <p className="stage-fig">
        Fig. 01 — cast knot, PBR steel
        <span className="stage-fig-sub">tier 2 · react three fiber</span>
      </p>

      <div className="stage-canvas">
        {gl === null ? (
          <Fallback2D reason="probing gpu" />
        ) : glOn ? (
          <Scene animate={animate} running={running} />
        ) : (
          <Fallback2D reason={gl.reason} />
        )}
      </div>

      <dl className="stage-readout">
        <div>
          <dt>GL</dt>
          <dd>{gl === null ? "…" : glOn ? "on" : "off — 2d"}</dd>
        </div>
        <div>
          <dt>DPR cap</dt>
          <dd>1.75</dd>
        </div>
        <div>
          <dt>Motion</dt>
          <dd>{animate ? "live" : reduced ? "reduced" : paused ? "paused" : "held"}</dd>
        </div>
        <div>
          <dt>Kill-switch</dt>
          <dd>?gl=0</dd>
        </div>
      </dl>
    </div>
  );
}
