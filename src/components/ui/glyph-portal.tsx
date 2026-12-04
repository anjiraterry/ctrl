"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowDown } from "lucide-react";

export interface GlyphPortalProps {
  word: string;
  scrollLength?: number;
  interactive?: boolean;
  enterLabel?: string;
  fontFamily?: string;
  fontWeight?: number | string;
  style?: React.CSSProperties & Record<string, string | number>;
  background?: React.ReactNode;
  children?: React.ReactNode;
}

export default function GlyphPortal({
  word,
  scrollLength = 2.2,
  interactive = false,
  enterLabel,
  fontFamily = '"Arial Black", "Arial", sans-serif',
  fontWeight = 900,
  style,
  background,
  children,
}: GlyphPortalProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const maskId = `gp-mask-${uid}`;

  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const glyphGroupRef = useRef<SVGGElement>(null);
  const textRef = useRef<SVGTextElement>(null);

  const reduceMotion = useReducedMotion();

  const [stageSize, setStageSize] = useState({ w: 1200, h: 800 });
  const [fontSize, setFontSize] = useState(220);
  const [origin, setOrigin] = useState({ x: 600, y: 400 });
  const [revealed, setRevealed] = useState(false);
  const [promptVisible, setPromptVisible] = useState(true);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Subtle pointer parallax on the background visible through the glyph window
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const bgX = useSpring(rawPointerX, { stiffness: 120, damping: 24 });
  const bgY = useSpring(rawPointerY, { stiffness: 120, damping: 24 });

  // Paper curtain dissolves once the glyph cutout expands across the viewport
  const paperOpacity = useTransform(
    scrollYProgress,
    reduceMotion ? [0.2, 0.55] : [0.46, 0.66],
    [1, 0]
  );

  // Prompt fades out right as scrolling begins
  const promptOpacity = useTransform(scrollYProgress, [0, 0.18], [1, 0]);

  // Interior portal content enters cleanly only after the portal opens
  const contentOpacity = useTransform(scrollYProgress, [0.54, 0.78], [0, 1]);
  const contentY = useTransform(
    scrollYProgress,
    [0.54, 0.8],
    [reduceMotion ? 0 : 28, 0]
  );

  // Measure the sticky stage so the SVG mask coordinates match 1:1
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setStageSize({ w, h });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Size the glyph word to fit cleanly inside the stage and find a solid stroke zoom origin
  useEffect(() => {
    const textEl = textRef.current;
    if (!textEl) return;

    const { w, h } = stageSize;
    const probeSize = 100;
    textEl.setAttribute("font-size", String(probeSize));

    try {
      const bbox = textEl.getBBox();
      if (bbox.width > 0 && bbox.height > 0) {
        const targetW = w * 0.82;
        const targetH = h * 0.44;
        const nextFontSize = Math.max(
          40,
          Math.min(probeSize * (targetW / bbox.width), probeSize * (targetH / bbox.height))
        );
        setFontSize(nextFontSize);
        textEl.setAttribute("font-size", String(nextFontSize));

        // Anchor zoom on a solid interior character stem (e.g. 'T' in CTRL)
        let ox = w / 2;
        let oy = h / 2;
        if (word.length >= 3 && typeof textEl.getExtentOfChar === "function") {
          const midIdx = Math.floor((word.length - 1) / 2);
          const ext = textEl.getExtentOfChar(midIdx);
          if (ext && ext.width > 0 && ext.height > 0) {
            ox = ext.x + ext.width * 0.5;
            oy = ext.y + ext.height * 0.5;
          }
        }
        setOrigin({ x: ox, y: oy });
      }
    } catch {
      setFontSize(Math.min(w * 0.22, h * 0.36));
      setOrigin({ x: w / 2, y: h / 2 });
    }
  }, [stageSize, word, fontFamily, fontWeight]);

  // Apply smooth exponential zoom transform to the SVG mask group on scroll
  const applyGlyphScale = (progress: number) => {
    const group = glyphGroupRef.current;
    if (!group) return;
    if (reduceMotion) {
      group.setAttribute("transform", "");
      return;
    }
    const t = Math.min(1, Math.max(0, progress / 0.68));
    const scale = 1 + Math.pow(t, 2.15) * 28;
    group.setAttribute(
      "transform",
      `translate(${origin.x} ${origin.y}) scale(${scale.toFixed(4)}) translate(${-origin.x} ${-origin.y})`
    );
  };

  useEffect(() => {
    applyGlyphScale(scrollYProgress.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, reduceMotion]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    applyGlyphScale(latest);
    setRevealed(latest >= 0.58);
    setPromptVisible(latest < 0.16);
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawPointerX.set(-nx * 24);
    rawPointerY.set(-ny * 18);
  };

  const handlePointerLeave = () => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  };

  const handleStepInside = () => {
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage) return;
    const containerTop = container.getBoundingClientRect().top + window.scrollY;
    const travel = container.offsetHeight - stage.offsetHeight;
    const targetScroll = containerTop + travel * 0.85;
    window.scrollTo({
      top: targetScroll,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const totalHeightSvh = Math.max(1.2, scrollLength) * 100;

  return (
    <section
      ref={containerRef}
      style={{
        ...style,
        height: `${totalHeightSvh}svh`,
      }}
      className="relative w-full"
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="sticky top-0 h-[100svh] w-full overflow-hidden bg-black text-[color:var(--gp-foreground,#ffffff)]"
      >
        {/* Background seen through the glyph cutout and inside the portal */}
        <motion.div
          className="absolute inset-0 z-0"
          style={interactive && !reduceMotion ? { x: bgX, y: bgY, scale: 1.06 } : undefined}
        >
          {background}
        </motion.div>

        {/* Portal interior content: hidden until the glyph portal opens */}
        <motion.div
          style={{
            opacity: contentOpacity,
            y: contentY,
          }}
          className={`relative z-10 h-full w-full flex items-center px-4 sm:px-6 lg:px-10 pt-[76px] sm:pt-[90px] ${
            revealed ? "pointer-events-auto" : "pointer-events-none"
          }`}
          aria-hidden={!revealed}
        >
          <div className="w-full max-w-[1600px] mx-auto">{children}</div>
        </motion.div>

        {/* Paper curtain with crisp SVG glyph knockout portal */}
        <motion.div
          style={{ opacity: paperOpacity }}
          className="absolute inset-0 z-20 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            className="w-full h-full block"
            viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
            preserveAspectRatio="none"
          >
            <defs>
              <mask id={maskId}>
                <rect
                  x="0"
                  y="0"
                  width={stageSize.w}
                  height={stageSize.h}
                  fill="white"
                />
                <g ref={glyphGroupRef}>
                  <text
                    ref={textRef}
                    x={stageSize.w / 2}
                    y={stageSize.h / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="black"
                    fontSize={fontSize}
                    style={{
                      fontFamily,
                      fontWeight,
                      letterSpacing: "-0.04em",
                    }}
                  >
                    {word}
                  </text>
                </g>
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width={stageSize.w}
              height={stageSize.h}
              fill="var(--gp-paper, #ffffff)"
              mask={`url(#${maskId})`}
            />
          </svg>
        </motion.div>

        {/* Paper prompt placed cleanly below the glyph cutout */}
        {enterLabel && (
          <motion.div
            style={{ opacity: promptOpacity }}
            className={`absolute inset-x-0 bottom-8 sm:bottom-12 z-30 flex justify-center ${
              promptVisible && interactive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            {interactive ? (
              <button
                type="button"
                onClick={handleStepInside}
                className="group inline-flex items-center gap-2.5 px-4 py-2 border border-neutral-300 bg-[color:var(--gp-paper,#ffffff)] text-[color:var(--gp-ink,#141414)] hover:border-[color:var(--gp-field,#0066ff)] hover:text-[color:var(--gp-field,#0066ff)] font-mono text-xs uppercase tracking-[0.22em] transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 bg-[color:var(--gp-field,#0066ff)]" />
                <span>{enterLabel}</span>
                <ArrowDown className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" />
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-2 font-mono text-xs uppercase tracking-[0.22em] text-[color:var(--gp-ink,#141414)]">
                <span className="w-1.5 h-1.5 bg-[color:var(--gp-field,#0066ff)]" />
                <span>{enterLabel}</span>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
