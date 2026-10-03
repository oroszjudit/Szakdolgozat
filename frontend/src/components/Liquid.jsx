import React, { useEffect, useRef } from 'react';

const NODES = [
  { c: "#a9bd4f", x: 28, y: 38, ax: 14, ay: 16, sx: .31, sy: .23, p: 0, r: 26 },
  { c: "#d9a441", x: 68, y: 55, ax: 16, ay: 14, sx: .27, sy: .34, p: 1.7, r: 24 },
  { c: "#7d7a3e", x: 50, y: 22, ax: 20, ay: 10, sx: .22, sy: .29, p: 3.1, r: 28 },
  { c: "#c98a2e", x: 20, y: 75, ax: 12, ay: 12, sx: .36, sy: .25, p: 4.4, r: 20 },
  { c: "#b9cf5a", x: 80, y: 25, ax: 12, ay: 18, sx: .25, sy: .31, p: 5.2, r: 18 },
  { c: "#8a8a45", x: 55, y: 80, ax: 18, ay: 10, sx: .3, sy: .2, p: 2.4, r: 22 },
];

export function Liquid() {
  const box = useRef();
  const els = useRef([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf;
    const measure = () => {
      if (!box.current) return;
      W = box.current.clientWidth;
      H = box.current.clientHeight;
    };
    const draw = now => {
      const t = now / 1000;
      NODES.forEach((n, i) => {
        const el = els.current[i];
        if (!el) return;
        const x = n.x + n.ax * Math.sin(t * n.sx + n.p);
        const y = n.y + n.ay * Math.cos(t * n.sy + n.p * 1.3);
        const sz = (n.r / 100) * W;
        el.style.transform = `translate(${x / 100 * W - sz / 2}px,${y / 100 * H - sz / 2}px)`;
      });
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    measure();
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => {
      measure();
      if (reduce) draw(performance.now());
    });
    if (box.current) ro.observe(box.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={box} className="absolute inset-0 pointer-events-none" style={{ opacity: .62 }} aria-hidden="true">
      <div className="absolute inset-0" style={{ filter: "url(#goo)" }}>
        {NODES.map((n, i) => (
          <div
            key={i}
            ref={el => els.current[i] = el}
            className="absolute left-0 top-0 rounded-full"
            style={{ width: n.r + "%", aspectRatio: "1", background: n.c, willChange: "transform" }}
          />
        ))}
      </div>
    </div>
  );
}

export function LiquidBackdrop({ cls = "absolute inset-0", wash = .4 }) {
  return (
    <div className={cls + " overflow-hidden"} aria-hidden="true" style={{ background: "#150b12" }}>
      <Liquid />
      <div className="absolute inset-0 backdrop-blur-xl" style={{ background: `rgba(21,11,18,${wash})` }} />
    </div>
  );
}

export function Aurora() {
  return (
    <div className="aur" aria-hidden="true">
      <i style={{ width: "60vw", height: "50vh", top: "-10%", left: "8%", background: "#7d7a3e", animation: "d1 26s ease-in-out infinite" }} />
      <i style={{ width: "50vw", height: "45vh", top: "35%", right: "-10%", background: "#4a1f3a", opacity: .55, animation: "d2 32s ease-in-out infinite" }} />
      <i style={{ width: "55vw", height: "45vh", bottom: "-15%", left: "-5%", background: "#5f6a35", animation: "d3 38s ease-in-out infinite" }} />
      <i style={{ width: "35vw", height: "35vh", top: "50%", left: "40%", background: "#8a8a45", opacity: .22, animation: "d2 44s ease-in-out infinite reverse" }} />
    </div>
  );
}