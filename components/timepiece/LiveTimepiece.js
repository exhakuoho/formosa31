"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DIALS, STRAPS, LAYERS, createWatch } from "./scene";
import styles from "./LiveTimepiece.module.css";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (a, b, v) => clamp01((v - a) / (b - a));
const two = (n) => String(n).padStart(2, "0");

// The scroll range over which the layers are named one by one.
const NAMING = [0.2, 0.64];

export default function LiveTimepiece() {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const heroRef = useRef(null);
  const outroRef = useRef(null);
  const hintRef = useRef(null);
  const settings = useRef({ night: false, dial: DIALS[0].key, strap: STRAPS[0].key, loupe: false });

  const [night, setNight] = useState(false);
  const [dial, setDial] = useState(DIALS[0].key);
  const [strap, setStrap] = useState(STRAPS[0].key);
  const [loupe, setLoupe] = useState(false);
  const [step, setStep] = useState(-1);
  const [clock, setClock] = useState("");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    settings.current = { night, dial, strap, loupe };
  }, [night, dial, strap, loupe]);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(`${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`);
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    let watch = null;
    let raf = 0;
    let visible = true;
    let shownStep = -1;
    const pointer = { x: 0, y: 0, active: false, px: 0, py: 0 };
    const cleanups = [];
    const listen = (target, type, handler, options) => {
      target.addEventListener(type, handler, options);
      cleanups.push(() => target.removeEventListener(type, handler, options));
    };

    async function start() {
      try {
        const [T, rounded] = await Promise.all([
          import("three"),
          import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
        ]);
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        if (disposed) return;
        const fontFamily = getComputedStyle(document.body).fontFamily;
        watch = createWatch(T, { RoundedBoxGeometry: rounded.RoundedBoxGeometry }, canvasRef.current, fontFamily);
      } catch (error) {
        console.error("Live timepiece could not start", error);
        if (!disposed) setStatus("failed");
        return;
      }

      const stage = stageRef.current;
      const resize = () => watch.setSize(stage.clientWidth, stage.clientHeight);
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(stage);
      cleanups.push(() => observer.disconnect());

      const sight = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      sight.observe(trackRef.current);
      cleanups.push(() => sight.disconnect());

      listen(stage, "pointermove", (event) => {
        const box = stage.getBoundingClientRect();
        pointer.px = event.clientX - box.left;
        pointer.py = event.clientY - box.top;
        pointer.x = (pointer.px / box.width) * 2 - 1;
        pointer.y = (pointer.py / box.height) * 2 - 1;
        pointer.active = event.pointerType === "mouse";
      });
      listen(stage, "pointerleave", () => {
        pointer.active = false;
      });

      setStatus("ready");
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        const track = trackRef.current;
        const box = track.getBoundingClientRect();
        const progress = clamp01(-box.top / Math.max(1, box.height - window.innerHeight));

        if (heroRef.current) {
          const o = 1 - ramp(0.02, 0.1, progress);
          heroRef.current.style.opacity = o;
          heroRef.current.style.pointerEvents = o < 0.3 ? "none" : "auto";
        }
        if (hintRef.current) hintRef.current.style.opacity = 1 - ramp(0.01, 0.05, progress);
        if (outroRef.current) {
          const o = ramp(0.86, 0.94, progress);
          outroRef.current.style.opacity = o;
          outroRef.current.style.pointerEvents = o < 0.3 ? "none" : "auto";
        }
        const naming = (progress - NAMING[0]) / (NAMING[1] - NAMING[0]);
        const nextStep = naming < 0 || naming >= 1 ? -1 : Math.min(LAYERS.length - 1, Math.floor(naming * LAYERS.length));
        if (nextStep !== shownStep) {
          shownStep = nextStep;
          setStep(nextStep);
        }

        const s = settings.current;
        watch.frame({
          progress,
          night: s.night,
          dial: s.dial,
          strap: s.strap,
          loupe: s.loupe && pointer.active,
          loupeX: pointer.px,
          loupeY: pointer.py,
          pointerActive: pointer.active,
          pointerX: pointer.x,
          pointerY: pointer.y,
        });
      };
      loop();
    }

    start();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((fn) => fn());
      if (watch) watch.dispose();
    };
  }, []);

  const active = step >= 0 ? LAYERS[step] : null;

  return (
    <div ref={trackRef} className={styles.track} data-night={night ? "true" : "false"}>
      <div ref={stageRef} className={styles.stage} data-loupe={loupe ? "true" : "false"}>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

        {status === "failed" ? (
          <p className={styles.fallback}>這台裝置無法顯示 3D 展示。歡迎直接瀏覽錶款，或到門市看實錶。</p>
        ) : null}
        {status === "loading" ? <p className={styles.loading}>正在上鏈…</p> : null}

        <div ref={heroRef} className={styles.hero}>
          <p className={styles.eyebrow}>FORMOSA31 概念錶 · 互動展示</p>
          <h1 className={styles.title}>
            此刻，
            <br />
            它正為你走著。
          </h1>
          <p className={styles.lead}>
            這不是一張照片。錶盤讀取你所在地的時間，秒針以每小時 28,800 次的節奏滑行——和一只機械錶一樣。
          </p>
          <p className={styles.clock} aria-live="off">
            <span>{clock || "--:--:--"}</span> 你的當地時間
          </p>
          <div className={styles.heroLinks}>
            <Link href="/watches" className={styles.primary}>
              瀏覽全部錶款
            </Link>
            <Link href="/contact#inquiry" className={styles.secondary}>
              預約到店賞錶
            </Link>
          </div>
        </div>

        <div className={styles.caption} data-shown={active ? "true" : "false"} aria-live="polite">
          {active ? (
            <>
              <span className={styles.captionIndex}>
                {two(step + 1)} / {two(LAYERS.length)}
              </span>
              <strong className={styles.captionTitle}>{active.title}</strong>
              <span className={styles.captionSpec}>{active.spec}</span>
            </>
          ) : null}
        </div>

        <div ref={outroRef} className={styles.outro} style={{ opacity: 0, pointerEvents: "none" }}>
          <h2 className={styles.outroTitle}>
            每一層，我們都拆得開，
            <br />
            也裝得回去。
          </h2>
          <p className={styles.lead}>洗油保養、防水測試、零件更換，由店內技師處理。把你的錶帶來，我們當面檢測、當面報價。</p>
          <div className={styles.heroLinks}>
            <Link href="/contact#inquiry" className={styles.primary}>
              預約保養檢測
            </Link>
            <Link href="/services" className={styles.secondary}>
              維修服務項目
            </Link>
          </div>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            role="switch"
            aria-checked={night}
            aria-label="夜光模式"
            className={styles.modeSwitch}
            onClick={() => setNight((v) => !v)}
          >
            <span className={styles.modeLabel} data-on={!night}>日光</span>
            <span className={styles.modeTrack}>
              <span className={styles.modeKnob} />
            </span>
            <span className={styles.modeLabel} data-on={night}>夜光</span>
          </button>

          <div className={styles.group} role="group" aria-label="錶盤顏色">
            {DIALS.map((d) => (
              <button
                key={d.key}
                type="button"
                className={styles.swatch}
                style={{ background: d.color }}
                aria-label={d.label}
                aria-pressed={dial === d.key}
                title={d.label}
                onClick={() => setDial(d.key)}
              />
            ))}
          </div>

          <div className={styles.group} role="group" aria-label="錶帶">
            {STRAPS.map((s) => (
              <button key={s.key} type="button" className={styles.chip} aria-pressed={strap === s.key} onClick={() => setStrap(s.key)}>
                {s.label}
              </button>
            ))}
          </div>

          <button type="button" className={`${styles.chip} ${styles.loupeToggle}`} aria-pressed={loupe} onClick={() => setLoupe((v) => !v)}>
            目鏡放大
          </button>
        </div>

        <p ref={hintRef} className={styles.hint}>向下捲動，拆開它</p>
      </div>
    </div>
  );
}
