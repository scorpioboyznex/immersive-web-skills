"use client";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Tier } from "@/components/Arena";
const Arena = dynamic(() => import("@/components/Arena"), { ssr: false });
const SKILLS = [
  ["Art Direction","Kill the template before code. One sentence, swap-test, bold decision.","#38bdf8"],
  ["3D Scene · R3F","GPU gate, kill-switch, instancing. The scene earns its pixels.","#818cf8"],
  ["Motion · GSAP","Scroll is the story. Choreography, not decoration.","#f59e0b"],
  ["Shader · OGL","Custom light when materials run out of vocabulary.","#34d399"],
  ["Performance","Budgets that survive a mid-range phone, not a keynote.","#f472b6"],
  ["Mobile 375","Composed for the thumb, never shrunk from desktop.","#facc15"],
  ["Taste Audit","Real renders, second eyes, gate 7.2. Builder never scores.","#22d3ee"],
  ["DESIGN.md","Type, color, material, motion — written before components.","#a78bfa"],
  ["Ship · Vercel","Deploy, review the live render, fix, redeploy. Then final.","#fb923c"],
] as const;
const TIERS = ["T0 wireframe","T1 flat","T2 chrome","T3 glass","T4 molten"];
export default function Page() {
  const [active,setActive]=useState(0); const [tier,setTier]=useState<Tier>(2);
  const [explode,setExplode]=useState(0); const [paused,setPaused]=useState(false);
  const [copied,setCopied]=useState(false); const [gl,setGl]=useState(true);
  const drag=useRef<number|null>(null);
  const {scrollYProgress}=useScroll(); const hue=useTransform(scrollYProgress,[0,1],[0,60]);
  const glowFilter=useTransform(hue,h=>`hue-rotate(${h}deg)`);
  useEffect(()=>{ if(new URLSearchParams(location.search).get("gl")==="0") setGl(false);
    const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }),{rootMargin:"-45% 0px"});
    document.querySelectorAll("[data-i]").forEach(el=>io.observe(el)); return ()=>io.disconnect(); },[]);
  const cmd="npx skills add scorpioboyznex/immersive-web-skills";
  return (<main>
      <div className="arena" aria-hidden
        onPointerDown={e=>{drag.current=e.clientX;}}
        onPointerMove={e=>{ if(drag.current!==null) setExplode(Math.min(1,Math.abs(e.clientX-drag.current)/220)); }}
        onPointerUp={()=>{drag.current=null; setExplode(0);}} onPointerLeave={()=>{drag.current=null; setExplode(0);}}>
        {gl && !paused ? <Arena explode={explode} tier={tier} active={active}/> : <div className="fallback">SCORPIO<br/>ARENA</div>}
      </div>
      <motion.div className="glow" style={{filter:glowFilter}} aria-hidden/>
      <header className="top"><span>SCORPIO BOYZ NEX</span>
        <button onClick={()=>setPaused(p=>!p)}>{paused?"Resume motion":"Pause motion"}</button></header>
      <section className="hero">
        <p className="kicker">Nine skills · Any AI · One arena</p>
        <h1>Vibe code a 3D website<br/>that <em>survives</em> a phone.</h1>
        <p className="lede">This page is the proof. Drag the scorpion — it breaks apart and rebuilds. Scroll: nine skills, nine stations, one living scene.</p>
        <div className="tiers" role="tablist" aria-label="Render tier">
          {TIERS.map((t,i)=><button key={t} role="tab" aria-selected={tier===i} className={tier===i?"on":""} onClick={()=>setTier(i as Tier)}>{t}</button>)}
        </div>
        <p className="hint">Tier switcher changes the render technique live. Try T0 to T4.</p>
      </section>
      <div className="rail" aria-hidden>{SKILLS.map((_,i)=><span key={i} className={active===i?"on":""}/>)}</div>
      <nav className="index" aria-label="Skill index">
        {SKILLS.map(([name,,color],i)=>(
          <a key={name} href={`#s${i}`} onMouseEnter={()=>setActive(i)} onFocus={()=>setActive(i)}
             style={{"--c":color} as React.CSSProperties} className={active===i?"on":""}><span>0{i+1}</span>{name}</a>))}
      </nav>
      {SKILLS.map(([name,desc,color],i)=>(
        <section key={name} id={`s${i}`} data-i={i} className={`station ${i%2?"right":""}`}>
          <motion.article initial={{opacity:0,y:48}} whileInView={{opacity:1,y:0}} viewport={{margin:"-20%"}}
            transition={{duration:0.7,ease:[0.22,1,0.36,1]}} style={{"--c":color} as React.CSSProperties}>
            <span className="num">0{i+1} / 09</span><h2>{name}</h2><p>{desc}</p>
          </motion.article>
        </section>))}
      <section className="ship"><h2>Install it into<br/>your AI.</h2>
        <p>Claude, Codex, Cursor, Antigravity, Copilot, Gemini — one command, nine skills, art direction first.</p>
        <a className="repo" href="https://github.com/scorpioboyznex/immersive-web-skills">github.com/scorpioboyznex/immersive-web-skills</a>
      </section>
      <footer className="install"><code>{cmd}</code>
        <button onClick={()=>{navigator.clipboard?.writeText(cmd); setCopied(true);}}>{copied?"Copied":"Copy"}</button>
      </footer>
    </main>);
}
