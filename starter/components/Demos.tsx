"use client";
import { useEffect, useRef, useState } from "react";

/** Live demonstrations, one per skill. Each demo runs the thing the skill
 *  teaches instead of describing it a second time (AUDIT1 fix #2). */

function SwapTest() {
  const [run, setRun] = useState(false);
  return (
    <div className="demo-swap">
      <p className={run ? "swap-generic struck" : "swap-generic"}>
        A modern, immersive experience for the future of the web
      </p>
      <p className="swap-verdict" aria-live="polite">
        {run
          ? "Swap test failed: that sentence fits a SaaS dashboard, a portfolio, and a crypto landing page. Rewrite until it only fits this product."
          : "The concept sentence, before the test."}
      </p>
      <button type="button" className="demo-btn" onClick={() => setRun(!run)} aria-pressed={run}>
        {run ? "Reset" : "Run the swap test"}
      </button>
      {run && (
        <p className="swap-real">
          Ours: a machinist&rsquo;s blueprint table at night, one measured sting
          under a single blue lamp.
        </p>
      )}
    </div>
  );
}

function SceneGates({ gl }: { gl: boolean | null }) {
  return (
    <div className="demo-rows">
      <p><span>GPU gate</span><strong>{gl === null ? "probing" : gl ? "WebGL on this device" : "software renderer, drawing shown"}</strong></p>
      <p><span>DPR cap</span><strong>1.75, never the panel maximum</strong></p>
      <p><span>Kill-switch</span><strong>{gl ? "?gl=0 swaps in the blueprint" : "active now, page still reads"}</strong></p>
      <a className="demo-btn demo-link" href={gl ? "?gl=0" : "?gl=1"}>
        {gl ? "Turn 3D off (?gl=0)" : "Force 3D on (?gl=1)"}
      </a>
    </div>
  );
}

const EASINGS = [
  { name: "ease-out", css: "cubic-bezier(0.23,1,0.32,1)", note: "fast start, gentle landing. UI default." },
  { name: "linear", css: "linear", note: "constant speed. Reads mechanical." },
  { name: "ease-in", css: "cubic-bezier(0.42,0,1,1)", note: "slow start. Feels like lag on UI." },
] as const;

function MotionDemo({ frozen }: { frozen: boolean }) {
  const [ease, setEase] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  return (
    <div>
      <div className="demo-track" aria-hidden>
        <span
          className="demo-dot"
          style={{
            transform: `translateX(${atEnd || frozen ? "calc(100% + 0px)" : "0"})`,
            left: atEnd || frozen ? "calc(100% - 18px)" : "0px",
            transition: frozen ? "none" : `left 700ms ${EASINGS[ease].css}`,
          }}
        />
      </div>
      <div className="demo-btnrow" role="group" aria-label="Easing curve">
        {EASINGS.map((e, i) => (
          <button key={e.name} type="button" className={ease === i ? "demo-btn on" : "demo-btn"}
            aria-pressed={ease === i} onClick={() => { setEase(i); setAtEnd(false); }}>
            {e.name}
          </button>
        ))}
        <button type="button" className="demo-btn" disabled={frozen}
          onClick={() => setAtEnd(!atEnd)}>
          {frozen ? "Motion off, final value written" : atEnd ? "Send it back" : "Run"}
        </button>
      </div>
      <p className="demo-note">{EASINGS[ease].note}</p>
    </div>
  );
}

function ShaderDemo({ frozen }: { frozen: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("webgl");
    if (!ctx) return;
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    // The sting itself as an SDF: a tapered arc in polar space, nine
    // segment grooves, one lamp sweeping the collar seams. Authored for
    // this product, not a generic ring field (AUDIT2).
    const fs = `precision mediump float;uniform vec2 r;uniform float t;
      float seg(float a){return smoothstep(.0,.06,abs(fract(a*9.)-.5)-.44);}
      void main(){vec2 uv=(gl_FragCoord.xy*2.-r)/min(r.x,r.y);
      uv.x*=.62;vec2 c=vec2(.1,-.55);vec2 d=uv-c;
      float rad=length(d);float ang=atan(d.y,d.x);
      float uu=(ang-.12)/2.45;float u=clamp(uu,0.,1.);float inr=step(0.,uu)*step(uu,1.);
      float thick=mix(.30,.035,pow(u,.8));
      float body=smoothstep(thick,thick-.03,abs(rad-.92))*inr;
      float groove=seg(u);
      float sweep=.55+.45*sin(t*.9-u*6.28);
      float seam=(1.-groove)*body;
      float blade=smoothstep(.045,.0,abs(rad-.92))*smoothstep(.96,1.,u)*inr;
      vec3 col=vec3(.035,.055,.09);
      col+=vec3(.10,.16,.26)*body*(.35+.65*groove);
      col+=vec3(.18,.49,.96)*(seam*sweep*.9+blade*.8);
      col+=vec3(.55,.72,1.)*pow(body,6.)*.18;
      gl_FragColor=vec4(col,1.);}`;
    const sh = (type: number, src: string) => {
      const s = ctx.createShader(type)!;
      ctx.shaderSource(s, src); ctx.compileShader(s); return s;
    };
    const prog = ctx.createProgram()!;
    ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, vs));
    ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, fs));
    ctx.linkProgram(prog); ctx.useProgram(prog);
    const buf = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    const loc = ctx.getAttribLocation(prog, "p");
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
    const uR = ctx.getUniformLocation(prog, "r");
    const uT = ctx.getUniformLocation(prog, "t");
    let raf = 0;
    const draw = (ms: number) => {
      ctx.viewport(0, 0, canvas.width, canvas.height);
      ctx.uniform2f(uR, canvas.width, canvas.height);
      ctx.uniform1f(uT, frozen ? 2.4 : ms / 1000);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);
      if (!frozen) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [frozen]);
  return (
    <div>
      <canvas ref={ref} width={640} height={300} className="demo-shader"
        role="img" aria-label="Live fragment shader: the nine-segment sting drawn as a signed distance field, lamp sweeping its seams" />
      <p className="demo-note">
        A real fragment shader, compiled in your browser: the sting as a
        signed distance field, nine grooves, one lamp. Two uniforms. {frozen ? "Frozen at a composed frame, motion is off." : "Pause motion above and it holds a composed frame."}
      </p>
    </div>
  );
}

function PerfDemo({ frozen }: { frozen: boolean }) {
  const [fps, setFps] = useState<number | null>(null);
  const [meta, setMeta] = useState("");
  useEffect(() => {
    const read = () => setMeta(
      `${window.innerWidth}×${window.innerHeight} viewport, DPR ${window.devicePixelRatio.toFixed(2)}, page ${document.documentElement.scrollHeight}px tall`);
    read();
    window.addEventListener("resize", read);
    if (frozen) { setFps(null); return () => window.removeEventListener("resize", read); }
    let frames = 0; let last = performance.now(); let raf = 0;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 1000) { setFps(Math.round((frames * 1000) / (now - last))); frames = 0; last = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", read); };
  }, [frozen]);
  return (
    <div className="demo-rows">
      <p><span>Frame rate, measured here</span><strong>{frozen ? "motion off" : fps === null ? "measuring" : `${fps} fps`}</strong></p>
      <p><span>This device</span><strong>{meta || "measuring"}</strong></p>
      <p><span>Budgets</span><strong>LCP under 2.0s, CLS under 0.05, INP under 100ms</strong></p>
      <p className="demo-note">No invented numbers: the fps above is counted on your device, right now.</p>
    </div>
  );
}

function MobileDemo() {
  const [shrunk, setShrunk] = useState(false);
  return (
    <div className="demo-mobile">
      <div className={shrunk ? "phone shrunk" : "phone"} aria-hidden>
        <span className="phone-mark">Scorpio Boyz Nex</span>
        <span className="phone-head">A 3D website that survives a phone.</span>
        <span className="phone-tiers"><i>T0</i><i>T1</i><i className="on">T2</i><i>T3</i><i>T4</i></span>
        <span className="phone-read">tier T2 chrome, dpr capped 1.75</span>
        <span className="phone-target">{shrunk ? "19px" : "Copy install command"}</span>
      </div>
      <div>
        <button type="button" className="demo-btn" aria-pressed={shrunk} onClick={() => setShrunk(!shrunk)}>
          {shrunk ? "Compose for 375px" : "Shrink the desktop instead"}
        </button>
        <p className="demo-note" aria-live="polite">
          {shrunk
            ? "Shrunk desktop: targets under a thumb, type under reading size. This is the failure the skill bans."
            : "Composed at 375px: one action per screen, every target at least 44px. This page is laid out that way."}
        </p>
      </div>
    </div>
  );
}

function AuditDemo() {
  const axes = [["Design", 40], ["Usability", 30], ["Creativity", 20], ["Content", 10]] as const;
  return (
    <div>
      {axes.map(([name, w]) => (
        <div className="audit-row" key={name}>
          <span>{name}</span>
          <span className="audit-bar"><span style={{ width: `${w * 2.2}%` }} /></span>
          <strong>{w}%</strong>
        </div>
      ))}
      <p className="demo-note">
        Gate: weighted 7.2 or better, no axis under 6.8, judged from real
        screenshots at 1440px and 375px by second eyes. The builder never
        scores their own work, so there is no score printed here.
      </p>
    </div>
  );
}

function DesignDemo() {
  // Exact DESIGN.md tokens: five colours, one accent (AUDIT2 hex drift).
  const tokens = [
    ["--ink", "#0A0E14"], ["--paper", "#E8ECF2"], ["--steel", "#8B98AB"],
    ["--rule", "#1E2836"], ["--panel", "#0E141E"], ["--lamp", "#2E7CF6"],
  ] as const;
  return (
    <div>
      <div className="swatches">
        {tokens.map(([name, hex]) => (
          <span key={name} className="swatch">
            <span className="swatch-chip" style={{ background: hex }} />
            {name}<br />{hex}
          </span>
        ))}
      </div>
      <p className="specimen">Fraunces light for display, Archivo for text, IBM Plex Mono for data. One radius: 2px.</p>
    </div>
  );
}

function ShipDemo() {
  const steps = ["Deploy", "Review the live render, desktop and 375px", "Fix what the review found", "Redeploy, then call it final"];
  const [done, setDone] = useState<boolean[]>(steps.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <div>
      {steps.map((s, i) => (
        <label key={s} className="ship-step">
          <input type="checkbox" checked={done[i]}
            onChange={() => setDone(done.map((d, j) => (j === i ? !d : d)))} />
          <span>{s}</span>
        </label>
      ))}
      <p className="demo-note" aria-live="polite">
        {count === steps.length
          ? "Loop closed. A build log alone was never proof."
          : `${count} of ${steps.length} done. Final comes after the loop, not after the deploy.`}
      </p>
    </div>
  );
}

export default function Demo({ index, gl, frozen }: { index: number; gl: boolean | null; frozen: boolean }) {
  switch (index) {
    case 0: return <SwapTest />;
    case 1: return <SceneGates gl={gl} />;
    case 2: return <MotionDemo frozen={frozen} />;
    case 3: return <ShaderDemo frozen={frozen} />;
    case 4: return <PerfDemo frozen={frozen} />;
    case 5: return <MobileDemo />;
    case 6: return <AuditDemo />;
    case 7: return <DesignDemo />;
    default: return <ShipDemo />;
  }
}
