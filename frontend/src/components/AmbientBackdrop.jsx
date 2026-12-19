import { useEffect } from "react";

/**
 * Pure decorative 3D atmospheric backdrop with cursor-driven color shift & spotlight.
 * Updates CSS custom properties directly on documentElement via rAF so React never re-renders.
 */
export default function AmbientBackdrop() {
  useEffect(() => {
    let rafId = null;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;

    const applyVars = () => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const nx = targetX / w;
      const ny = targetY / h;
      // Smoothly shift hue across Emerald (155) -> Cyan (195) -> Indigo/Violet (258)
      const hue = Math.round(152 + nx * 95 + ny * 20);
      const hueAlt = (hue + 52) % 360;

      const root = document.documentElement.style;
      root.setProperty("--cursor-x", `${targetX}px`);
      root.setProperty("--cursor-y", `${targetY}px`);
      root.setProperty("--cursor-hue", String(hue));
      root.setProperty("--cursor-hue-alt", String(hueAlt));
      rafId = null;
    };

    const onPointerMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyVars);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Base deep obsidian radial gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 18% 15%, rgba(16, 185, 129, 0.14), transparent 42%), radial-gradient(circle at 82% 22%, rgba(56, 189, 248, 0.13), transparent 45%), radial-gradient(circle at 50% 88%, rgba(129, 140, 248, 0.14), transparent 48%), #050814",
        }}
      />

      {/* Cursor-following dynamic color aura */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(640px circle at var(--cursor-x) var(--cursor-y), hsla(var(--cursor-hue), 92%, 58%, 0.16), hsla(var(--cursor-hue-alt), 90%, 60%, 0.06) 45%, transparent 72%)",
        }}
      />

      {/* Floating 3D Cube #1 (Top Right) */}
      <div className="hidden md:block absolute top-24 right-[8%] w-28 h-28 scene-3d animate-float-slow opacity-70">
        <div className="cube-3d">
          <div className="cube-face" style={{ transform: "translateZ(56px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(180deg) translateZ(56px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(90deg) translateZ(56px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(-90deg) translateZ(56px)" }} />
          <div className="cube-face" style={{ transform: "rotateX(90deg) translateZ(56px)" }} />
          <div className="cube-face" style={{ transform: "rotateX(-90deg) translateZ(56px)" }} />
        </div>
      </div>

      {/* Floating 3D Prism #2 (Mid Left) */}
      <div className="hidden lg:block absolute top-[52%] left-[4%] w-20 h-20 scene-3d animate-float-reverse opacity-55">
        <div className="cube-3d" style={{ animationDuration: "28s", animationDirection: "reverse" }}>
          <div className="cube-face" style={{ transform: "translateZ(40px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(180deg) translateZ(40px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(90deg) translateZ(40px)" }} />
          <div className="cube-face" style={{ transform: "rotateY(-90deg) translateZ(40px)" }} />
          <div className="cube-face" style={{ transform: "rotateX(90deg) translateZ(40px)" }} />
          <div className="cube-face" style={{ transform: "rotateX(-90deg) translateZ(40px)" }} />
        </div>
      </div>

      {/* Floating 3D Orbital Ring (Bottom Right) */}
      <div
        className="hidden md:block absolute bottom-20 right-[12%] w-52 h-52 rounded-full border-2 animate-orbit-3d"
        style={{
          borderColor: "hsla(var(--cursor-hue), 90%, 62%, 0.25)",
          boxShadow: "0 0 40px hsla(var(--cursor-hue), 90%, 58%, 0.14)",
        }}
      />

      {/* Ambient Glowing Blobs */}
      <div
        className="absolute -top-32 left-1/3 w-96 h-96 rounded-full blur-[120px] opacity-30 animate-float-slow"
        style={{ background: "hsla(var(--cursor-hue), 85%, 52%, 0.45)" }}
      />
      <div
        className="absolute bottom-0 left-1/4 w-[28rem] h-[28rem] rounded-full blur-[130px] opacity-25 animate-float-reverse"
        style={{ background: "hsla(var(--cursor-hue-alt), 85%, 56%, 0.4)" }}
      />

      {/* Perspective Civic Horizon Grid */}
      <div className="absolute inset-x-0 bottom-0 h-72 civic-grid-floor opacity-65" />
    </div>
  );
}
