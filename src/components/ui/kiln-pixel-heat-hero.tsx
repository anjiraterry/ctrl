"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type SVGProps,
} from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { ArrowUpRight } from "lucide-react";
import { preconnect } from "react-dom";
import { useStore } from "@/context/StoreContext";

type Props = SVGProps<SVGSVGElement> & { face: number };

/**
 * Five 12 × 12 pixel portraits using the electric-blue brand palette for backgrounds.
 */
const FACES = [
  {
    colours: { b: "#0066ff", h: "#141414", s: "#f1c7a5", e: "#141414", m: "#b2453c", c: "#60a5fa" },
    rows: [
      "bbbbbbbbbbbb",
      "bbbbhhhhbbbb",
      "bbbhhhhhhbbb",
      "bbhhhhhhhhbb",
      "bbhsssssshbb",
      "bbsesssssebb",
      "bbssssssssbb",
      "bbsssmmsssbb",
      "bbbssssssbbb",
      "bbbbssssbbbb",
      "bbccccccccbb",
      "bccccccccccb",
    ],
  },
  {
    colours: { b: "#2563eb", h: "#3b2416", s: "#8d5a3b", e: "#141414", m: "#f1c7a5", c: "#141414", g: "#00e5ff" },
    rows: [
      "bbbbbbbbbbbb",
      "bbbhhhhhhbbb",
      "bbhhhhhhhhbb",
      "bbhsssssshbb",
      "bbssssssssbb",
      "bbgggssgggbb",
      "bbssssssssbb",
      "bbhsshhsshbb",
      "bbhhhmmhhhbb",
      "bbbhhhhhhbbb",
      "bbccccccccbb",
      "bccccccccccb",
    ],
  },
  {
    colours: { b: "#60a5fa", k: "#141414", s: "#c98e64", e: "#141414", m: "#7a2e24", c: "#ffffff", h: "#141414" },
    rows: [
      "bbbbbbbbbbbb",
      "bbbkkkkkkbbb",
      "bbkkkkkkkkbb",
      "bbkkkkkkkkkk",
      "bbhsssssshbb",
      "bbsesssssebb",
      "bbssssssssbb",
      "bbssmmmmssbb",
      "bbbssssssbbb",
      "bbbbssssbbbb",
      "bbccccccccbb",
      "bccccccccccb",
    ],
  },
  {
    colours: { b: "#1e3a8a", h: "#d9845f", s: "#f6d3b8", e: "#141414", m: "#b2453c", c: "#93c5fd" },
    rows: [
      "bbbbbbbbbbbb",
      "bbbbhhhhbbbb",
      "bbbhhhhhhbbb",
      "bbhhhhhhhhbb",
      "bbhsssssshbb",
      "bhsesssseshb",
      "bhsssssssshb",
      "bhsssmmssshb",
      "bhhsssssshhb",
      "bhhbssssbhhb",
      "bhcccccccchb",
      "bccccccccccb",
    ],
  },
  {
    colours: { b: "#38bdf8", s: "#a8693f", k: "#141414", e: "#141414", h: "#2a1a12", m: "#f1c7a5", c: "#0066ff" },
    rows: [
      "bbbbbbbbbbbb",
      "bbbbssssbbbb",
      "bbbkkkkkkbbb",
      "bbksssssskbb",
      "bkksssssskkb",
      "bkksesseskkb",
      "bkksssssskkb",
      "bbbhsmmshbbb",
      "bbbhhhhhhbbb",
      "bbbbhhhhbbbb",
      "bbccccccccbb",
      "bccccccccccb",
    ],
  },
];

const runsOf = (row: string) => {
  const runs: { x: number; width: number; key: string }[] = [];
  for (let x = 0; x < row.length; ) {
    let end = x;
    while (end < row.length && row[end] === row[x]) end++;
    runs.push({ x, width: end - x, key: row[x] });
    x = end;
  }
  return runs;
};

const KilnPixelAvatar = ({ face, ...props }: Props) => {
  const { colours, rows } = FACES[face % FACES.length];
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden {...props}>
      {rows.map((row, y) =>
        runsOf(row).map((run) => (
          <rect
            key={`${y}-${run.x}`}
            x={run.x}
            y={y}
            width={run.width}
            height={1}
            fill={colours[run.key as keyof typeof colours]}
          />
        ))
      )}
    </svg>
  );
};

const KilnInstagramIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d="M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388a5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947s.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911c.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552c1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388a5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912c.056-1.28.07-1.69.063-4.948c-.006-3.258-.02-3.667-.081-4.947c-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123a5.9 5.9 0 0 0-2.128-1.38c-.764-.294-1.636-.496-2.914-.55C15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895a3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228c-.06-1.264-.072-1.644-.08-4.848c-.006-3.204.006-3.583.061-4.848c.05-1.169.246-1.805.408-2.228c.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417c1.265-.06 1.644-.072 4.848-.08c3.203-.006 3.583.006 4.85.062c1.168.05 1.804.244 2.227.408c.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227c.06 1.265.074 1.645.08 4.848c.005 3.203-.006 3.583-.061 4.848c-.051 1.17-.245 1.805-.408 2.23c-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418c-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442a1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024a6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16A4 4 0 0 1 8 12.008" />
  </svg>
);

const KilnXIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d="M14.234 10.162L22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299l-.929-1.329L3.076 1.56h3.182l5.965 8.532l.929 1.329l7.754 11.09h-3.182z" />
  </svg>
);

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const WINDOW_EASE = [0.32, 0.72, 0, 1] as const;

const COPY = {
  title: [
    [{ text: "Steel the" }],
    [{ text: "moment", accent: true }, { text: "." }],
  ],
};

const MARQUEE = {
  text: "CTRL",
  speed: 8,
  gap: 18,
  height: 0.5,
  across: 4,
  heat: 0.84,
  outline: 0.16,
};

const NAV = {
  links: [
    { label: "Home", href: "#home", spell: "CTRL" },
    { label: "Our Picks", href: "#our-picks", spell: "PICKS" },
    { label: "Categories", href: "#categories", spell: "DROPS" },
    { label: "FAQ", href: "/faq", spell: "FAQ" },
    { label: "Orders", href: "/orders", spell: "ORDERS" },
  ],
  action: { label: "Shop Now", href: "/products/all" },
};

const VOICES = {
  label: "Community",
  people: [
    {
      face: 0,
      name: "Tobi A.",
      role: "Lagos · Plainjane Grillz",
      quote: "Cleanest fit straight out the box. Every time I step out in these, people ask where I copped.",
    },
    {
      face: 1,
      name: "Kemi O.",
      role: "Abuja · Tree of Life Ring",
      quote: "Heavyweight feel and zero tarnish. Easily my favorite everyday piece.",
    },
    {
      face: 2,
      name: "Dante R.",
      role: "London · Matrix Grillz",
      quote: "Fast delivery and packaging was crazy. PR3SSCTRL never misses.",
    },
    {
      face: 3,
      name: "Zara M.",
      role: "Lagos · Shades Drop",
      quote: "Instant main-character energy. Steel the moment fr.",
    },
    {
      face: 4,
      name: "Seyi K.",
      role: "Port Harcourt · Infinity Ring",
      quote: "Quality hits way above the price point. Already ordered my second pair.",
    },
  ],
} as const;

const SERVICES = {
  label: "Collections",
  status: "Drops Live",
  items: [
    {
      name: "Jewelry",
      img: "https://images.unsplash.com/photo-1710204725489-7146f68493a8?q=80&w=1035&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/jewelry",
    },
    {
      name: "Clothes",
      img: "https://images.unsplash.com/photo-1564386506169-130519bf4dc9?q=80&w=654&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/clothes",
    },
    {
      name: "Decor",
      img: "https://images.unsplash.com/photo-1572316299410-8b070c5e08bd?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/decor",
    },
    {
      name: "Accessories",
      img: "https://images.unsplash.com/photo-1636544214591-0e3281375c09?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/accessories",
    },
    {
      name: "Essentials",
      img: "https://images.unsplash.com/photo-1644319470079-66b9b0e28327?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/essentials",
    },
    {
      name: "Artifacts",
      img: "https://images.unsplash.com/photo-1719169395513-c48ad5d43cb0?q=80&w=1014&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      href: "/artifacts",
    },
  ],
  footer: { note: "Explore the collection", link: { label: "Browse All", href: "/products/all" } },
  hold: 3.6,
  width: 960,
  gap: 20,
};

const SOCIALS = [
  { label: "Instagram", href: "#contact", icon: KilnInstagramIcon },
  { label: "X", href: "#contact", icon: KilnXIcon },
];

/**
 * Electric-blue thermal palette: cool sky -> electric blue -> deep cobalt -> neon cyan highlight.
 */
const HEAT = {
  palette: ["#bfdbfe", "#60a5fa", "#2563eb", "#0066ff", "#00e5ff"],
  thresholds: [0.3, 0.44, 0.6, 0.76, 0.9],
};

const INTENSITY = {
  levels: [
    { heat: -0.08, speed: 0.6, touch: 0.7 },
    { heat: 0, speed: 1, touch: 1 },
    { heat: 0.09, speed: 1.7, touch: 1.45 },
  ],
  start: 1,
  ease: 0.6,
};

const FIELD = {
  cell: 10,
  gap: 1,
  fps: 30,
  speed: 1,
  blob: 300,
  warmth: 0.44,
  contrast: 0.9,
  cloudCap: 0.72,
  body: 0.1,
  grain: 0.05,
  flicker: 1.2,
  reveal: 1.4,
};

const EDGE = {
  gapAboveCopy: 32,
  drip: 160,
  dripPhone: 100,
  dripWidth: 4,
  dripSpeed: 1,
};

const FLAMES = {
  count: 2,
  size: 160,
  strength: 0.36,
  speed: 1,
};

const CURSOR = {
  size: 96,
  strength: 0.45,
  ghost: 0.24,
  cool: 0.972,
  burstReach: 340,
  burstTime: 1.1,
  idleAfter: 2.5,
};

const ClientVoices = () => {
  const [active, setActive] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef("keyboard");
  const person = active === null ? null : VOICES.people[active];

  useEffect(() => {
    if (active === null) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setActive(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [active]);

  const handleHover = (index: number) => (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse") setActive(index);
  };

  const handlePointerDown = (event: ReactPointerEvent) => {
    pointerRef.current = event.pointerType;
  };

  const handleClick = (index: number) => () => {
    if (pointerRef.current === "mouse") setActive(index);
    else setActive((value) => (value === index ? null : index));
    pointerRef.current = "keyboard";
  };

  const handleLeave = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse") setActive(null);
  };

  return (
    <div ref={rootRef} onPointerLeave={handleLeave} className="kln-voices hidden lg:flex">
      <span className="kln-bar-label">{VOICES.label}</span>

      <ul className="flex items-center">
        {VOICES.people.map((item, i) => (
          <li key={item.name} className="-ml-1.5 first:ml-0">
            <button
              type="button"
              aria-label={`What ${item.name} says`}
              aria-expanded={active === i}
              aria-controls="kln-voice-note"
              onPointerEnter={handleHover(i)}
              onPointerDown={handlePointerDown}
              onClick={handleClick(i)}
              className={cn("kln-avatar", active === i && "kln-avatar-on")}
            >
              <KilnPixelAvatar face={item.face} className="size-full" />
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {person && (
          <motion.figure
            id="kln-voice-note"
            key="note"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97, transition: { duration: 0.14 } }}
            transition={{ duration: 0.28, ease: WINDOW_EASE }}
            className="kln-window kln-voice-note"
          >
            <div className="kln-window-card p-3.5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={person.name}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <blockquote className="kln-voice-quote">“{person.quote}”</blockquote>
                  <figcaption className="mt-3 flex items-center gap-2.5">
                    <KilnPixelAvatar face={person.face} className="size-8" />
                    <span className="min-w-0">
                      <span className="text-(--color-kln-ink) block text-sm font-medium">
                        {person.name}
                      </span>
                      <span className="text-(--color-kln-muted) block text-xs">
                        {person.role}
                      </span>
                    </span>
                  </figcaption>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.figure>
        )}
      </AnimatePresence>
    </div>
  );
};

const BottomBar = ({ onSpell }: { onSpell: (text: string | null) => void }) => {
  const [current, setCurrent] = useState<string>(NAV.links[0].label);
  const [hovered, setHovered] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const marked = hovered ?? current;

  useEffect(() => {
    const bar = barRef.current;
    const root = bar?.parentElement;
    if (!bar || !root) return;

    const measure = () => {
      root.style.setProperty("--kln-bar-space", `${bar.offsetHeight}px`);
    };

    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  const handleEnter = (label: string, spell: string) => () => {
    setHovered(label);
    onSpell(spell);
  };

  const handleLeave = () => {
    setHovered(null);
    onSpell(null);
  };

  const handleSelect = (label: string, href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    setCurrent(label);
    if (href === "#") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const syncSection = () => {
      const threshold = window.innerHeight * 0.45;
      const categoriesEl = document.getElementById("categories");
      const picksEl = document.getElementById("our-picks");

      if (categoriesEl && categoriesEl.getBoundingClientRect().top <= threshold) {
        setCurrent("Categories");
      } else if (picksEl && picksEl.getBoundingClientRect().top <= threshold) {
        setCurrent("Our Picks");
      } else {
        setCurrent("Home");
      }
    };

    syncSection();
    window.addEventListener("scroll", syncSection, { passive: true });
    return () => window.removeEventListener("scroll", syncSection);
  }, []);

  return (
    <motion.div
      ref={barRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.5, ease: EASE_OUT }}
      className="kln-bar kln-frame"
    >
      <ClientVoices />

      <nav aria-label="Collections" className="kln-tabs">
        <ul onPointerLeave={handleLeave} className="flex gap-0.5">
          {NAV.links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                aria-current={link.label === current ? "page" : undefined}
                onPointerEnter={handleEnter(link.label, link.spell)}
                onFocus={handleEnter(link.label, link.spell)}
                onBlur={handleLeave}
                onClick={handleSelect(link.label, link.href)}
                className={cn("kln-tab", marked === link.label && "kln-tab-on")}
              >
                {marked === link.label && (
                  <motion.span
                    layoutId="kln-tab-marker"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    className="kln-tab-marker"
                  />
                )}
                <span className="relative">{link.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <ul aria-label="Social" className="kln-bar-end hidden lg:flex">
        {SOCIALS.map((social) => (
          <li key={social.label}>
            <a href={social.href} aria-label={social.label} className="kln-social-key">
              <social.icon className="size-4" />
            </a>
          </li>
        ))}
      </ul>
    </motion.div>
  );
};

const hash2 = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

const smooth = (t: number) => t * t * (3 - 2 * t);

const noise2 = (x: number, y: number, seed: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};

const heatClouds = (x: number, y: number, t: number, seed: number) => {
  const wx = x + (noise2(x * 0.45 + t * 0.06, y * 0.45, seed + 3) - 0.5) * 1.3;
  const wy = y + (noise2(x * 0.45, y * 0.45 - t * 0.05, seed + 7) - 0.5) * 1.3;
  const a = noise2(wx + t * 0.11, wy - t * 0.07, seed);
  const b = noise2(wx * 2.1 - t * 0.17, wy * 2.1 + t * 0.09, seed + 11);
  const c = noise2(wx * 4.3 + t * 0.23, wy * 4.3 + t * 0.19, seed + 19);
  return a * 0.58 + b * 0.29 + c * 0.13;
};

const packColour = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255)) >>> 0;
};

type PropsHeatField = {
  copyRef: RefObject<HTMLDivElement | null>;
  playing: boolean;
  intensity: number;
  text: string;
};

type WaveType = { x: number; y: number; age: number };
type ControlsType = { sync: () => void; draw: () => void; spell: () => void };

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const HeatField = ({ copyRef, playing, intensity, text }: PropsHeatField) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef({ playing, intensity, text });
  const controlsRef = useRef<ControlsType | null>(null);

  useEffect(() => {
    liveRef.current.playing = playing;
    controlsRef.current?.sync();
  }, [playing]);

  useEffect(() => {
    liveRef.current.intensity = intensity;
    controlsRef.current?.draw();
  }, [intensity]);

  useEffect(() => {
    liveRef.current.text = text;
    controlsRef.current?.spell();
  }, [text]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");

    if (!canvas || !panel || !ctx || !offCtx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const palette = HEAT.palette.map(packColour);
    const seed = Math.random() * 100;
    const cell = FIELD.cell;

    let gridX = 0;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let heat = new Float32Array(0);
    let image: ImageData | null = null;
    let pixels = new Uint32Array(0);
    let floorPx = 0;
    let dripPx = EDGE.drip;

    const stencil = document.createElement("canvas");
    const stencilCtx = stencil.getContext("2d", { willReadFrequently: true });
    let mask = new Uint8Array(0);
    let maskW = 0;
    let bandTop = 0;
    let bandRows = 0;
    let shift = 0;
    let crawlPos = seed * MARQUEE.speed;
    const level = { ...INTENSITY.levels[liveRef.current.intensity] };

    let time = seed;
    let revealTime = reduce ? FIELD.reveal : 0;
    let last = 0;
    let pending = 0;
    let raf = 0;
    let running = false;
    let onScreen = true;

    let pointerX = -1;
    let pointerY = -1;
    let lastMove = -Infinity;
    let ghostX = -1;
    let ghostY = -1;
    const waves: WaveType[] = [];

    const spell = () => {
      const currentText = liveRef.current.text;
      if (!stencilCtx || bandRows < 5) {
        maskW = 0;
        return;
      }

      const size = Math.round(bandRows / 0.72);
      const font = `600 ${size}px "Host Grotesk", ui-sans-serif, system-ui, sans-serif`;

      stencilCtx.font = font;
      maskW = Math.ceil(stencilCtx.measureText(currentText).width) + 2;
      stencil.width = maskW;
      stencil.height = bandRows;
      stencilCtx.font = font;
      stencilCtx.textBaseline = "alphabetic";
      stencilCtx.fillStyle = "#000";
      stencilCtx.fillText(currentText, 1, bandRows);

      const alpha = stencilCtx.getImageData(0, 0, maskW, bandRows).data;
      mask = new Uint8Array(maskW * bandRows);

      for (let i = 0; i < mask.length; i++) if (alpha[i * 4 + 3] > 110) mask[i] = 2;

      const ring = Math.max(1, Math.round(bandRows / 14));
      for (let y = 0; y < bandRows; y++) {
        for (let x = 0; x < maskW; x++) {
          const i = y * maskW + x;
          if (mask[i] !== 0) continue;
          for (let dy = -ring; dy <= ring && mask[i] === 0; dy++) {
            for (let dx = -ring; dx <= ring; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && ny >= 0 && nx < maskW && ny < bandRows && mask[ny * maskW + nx] === 2) {
                mask[i] = 1;
                break;
              }
            }
          }
        }
      }
    };

    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = panel.clientWidth;
      height = panel.clientHeight;
      if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
        return;
      }

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const nextCols = Math.max(1, Math.ceil(width / cell));
      const nextRows = Math.max(1, Math.ceil(height / cell));
      gridX = Math.round((width - nextCols * cell) / 2);
      panel.style.setProperty("--kln-grid-x", `${gridX}px`);

      if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols;
        rows = nextRows;
        off.width = cols;
        off.height = rows;
        image = offCtx.createImageData(cols, rows);
        pixels = new Uint32Array(image.data.buffer);
        heat = new Float32Array(cols * rows);
      }

      const copy = copyRef.current;
      const headline = copy?.querySelector("h1");
      const copyTop = copy ? copy.offsetTop + (headline?.offsetTop ?? 0) : height * 0.62;

      floorPx = Math.max(cell * 6, copyTop - EDGE.gapAboveCopy);
      dripPx = Math.min(width < 640 ? EDGE.dripPhone : EDGE.drip, floorPx * 0.4);

      const laneRows = Math.floor((floorPx - dripPx) / cell) - 2;
      const fitRows = Math.floor(width / cell / (0.86 * MARQUEE.across));
      bandRows = Math.min(Math.floor(laneRows * MARQUEE.height), fitRows);
      bandTop = 1 + Math.floor((laneRows - bandRows) / 2);

      spell();
    };

    const deposit = (x: number, y: number, amount: number, radius: number) => {
      const cx = (x - gridX) / cell;
      const cy = y / cell;
      const r = radius / cell;
      const inv = 1 / (2 * (r * 0.5) * (r * 0.5));
      const c0 = Math.max(0, Math.floor(cx - r));
      const c1 = Math.min(cols - 1, Math.ceil(cx + r));
      const r0 = Math.max(0, Math.floor(cy - r));
      const r1 = Math.min(rows - 1, Math.ceil(cy + r));

      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const dx = col + 0.5 - cx;
          const dy = row + 0.5 - cy;
          const w = Math.exp(-(dx * dx + dy * dy) * inv);
          if (w < 0.02) continue;
          const i = row * cols + col;
          heat[i] = Math.max(heat[i], amount * w);
        }
      }
    };

    const stroke = (x0: number, y0: number, x1: number, y1: number, amount: number) => {
      const steps = Math.max(
        1,
        Math.min(40, Math.round(Math.hypot(x1 - x0, y1 - y0) / (cell * 0.8)))
      );
      for (let s = 1; s <= steps; s++) {
        const f = s / steps;
        deposit(
          x0 + (x1 - x0) * f,
          y0 + (y1 - y0) * f,
          amount,
          CURSOR.size * (0.7 + 0.3 * level.touch)
        );
      }
    };

    const render = () => {
      if (!image) return;

      const reveal = easeOut(Math.min(1, revealTime / FIELD.reveal));
      const floor = floorPx * reveal;
      const zoneTop = floor - dripPx;
      const unit = FIELD.blob / cell;
      const speckleBeat = Math.floor(time * FIELD.flicker);
      const edgeBeat = Math.floor(time * FIELD.flicker * 0.5);
      const thresholds = HEAT.thresholds;
      const flameR = FLAMES.size / cell;
      const flameInv = 1 / (2 * flameR * flameR * 0.25);
      const flames: number[] = [];

      for (let f = 0; f < FLAMES.count; f++) {
        const s = FLAMES.speed;
        flames.push(
          (width / cell) * (0.5 + 0.42 * Math.sin(time * 0.13 * s * (1 + f * 0.37) + f * 2.1)),
          (floorPx / cell) *
            (0.36 + 0.24 * Math.sin(time * 0.11 * s * (1 + f * 0.23) + f * 1.3 + 1))
        );
      }

      const fieldRows = Math.max(1, floorPx / cell);
      let sampled = 0;
      for (let sy = 0; sy < 8; sy++) {
        for (let sx = 0; sx < 16; sx++) {
          sampled += heatClouds(
            ((sx + 0.5) / 16) * (cols / unit),
            ((sy + 0.5) / 8) * (fieldRows / unit),
            time,
            seed
          );
        }
      }
      const centre = sampled / 128;

      const period = maskW + MARQUEE.gap;
      const crawl = Math.floor(crawlPos);

      for (let row = 0; row < rows; row++) {
        const y = (row + 0.5) * cell;
        const base = row * cols;

        if (y > floor) {
          pixels.fill(0, base, base + cols);
          continue;
        }

        const inZone = y > zoneTop;
        const depth = inZone ? (y - zoneTop) / dripPx : 0;
        const body = FIELD.body * (1 - y / Math.max(floor, 1));
        const stencilRow =
          maskW > 0 && row >= bandTop && row < bandTop + bandRows ? (row - bandTop) * maskW : -1;

        for (let col = 0; col < cols; col++) {
          const i = base + col;
          let h = Math.min(
            FIELD.cloudCap,
            (heatClouds(col / unit, row / unit, time, seed) - centre) * FIELD.contrast +
              FIELD.warmth
          );

          for (let f = 0; f < flames.length; f += 2) {
            const dx = col - flames[f];
            const dy = row - flames[f + 1];
            h += FLAMES.strength * level.touch * Math.exp(-(dx * dx + dy * dy) * flameInv);
          }

          h +=
            body +
            heat[i] +
            level.heat +
            (hash2(col, row, seed + speckleBeat) - 0.5) * FIELD.grain * 2;

          if (stencilRow >= 0) {
            const u = (col + crawl + shift) % period;
            const mark = u < maskW ? mask[stencilRow + u] : 0;
            if (mark === 2) h = Math.min(Math.max(h + 0.1, MARQUEE.heat), thresholds[4] - 0.01);
            else if (mark === 1) h = Math.min(h - MARQUEE.outline, thresholds[2] - 0.02);
          }

          if (inZone) {
            const group = Math.floor(col / EDGE.dripWidth);
            const ooze = noise2(group * 0.9 + seed, time * 0.12 * EDGE.dripSpeed, seed + 31);
            const reach = 0.1 + 0.95 * ooze * ooze + heat[i] * 0.6;
            const fray = hash2(col, row, seed + 41 + edgeBeat) * 0.2;
            if (depth > reach - fray) {
              pixels[i] = 0;
              continue;
            }
            h -= depth * 0.12;
          }

          if (h < thresholds[0]) {
            pixels[i] = 0;
            continue;
          }

          let band = thresholds.length - 1;
          while (band > 0 && h < thresholds[band]) band--;
          pixels[i] = palette[band];
        }
      }

      offCtx.putImageData(image, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(off, gridX, 0, cols * cell, rows * cell);

      const gap = FIELD.gap;
      const seamDepth = Math.min(height, floor + cell);
      for (let col = 1; col <= cols; col++)
        ctx.clearRect(gridX + col * cell - gap, 0, gap, seamDepth);
      for (let row = 1; row * cell - gap < seamDepth; row++)
        ctx.clearRect(0, row * cell - gap, width, gap);
    };

    const step = (dt: number) => {
      const goal = INTENSITY.levels[liveRef.current.intensity];
      const follow = 1 - Math.exp(-dt / (INTENSITY.ease / 3));

      level.heat += (goal.heat - level.heat) * follow;
      level.speed += (goal.speed - level.speed) * follow;
      level.touch += (goal.touch - level.touch) * follow;
      time += dt * FIELD.speed * level.speed;
      revealTime += dt;

      if (liveRef.current.playing) crawlPos += dt * MARQUEE.speed;

      const keep = Math.pow(CURSOR.cool, dt * 60);
      for (let i = 0; i < heat.length; i++) heat[i] *= keep;

      const idle = !finePointer || performance.now() - lastMove > CURSOR.idleAfter * 1000;
      if (idle) {
        const targetX = width * (0.5 + 0.4 * Math.sin(time * 0.31));
        const targetY = floorPx * (0.42 + 0.3 * Math.sin(time * 0.47 + 1));
        if (ghostX < 0) {
          ghostX = pointerX >= 0 ? pointerX : targetX;
          ghostY = pointerY >= 0 ? pointerY : targetY;
        }
        const ghostFollow = 1 - Math.exp(-dt * 1.2);
        const nextX = ghostX + (targetX - ghostX) * ghostFollow;
        const nextY = ghostY + (targetY - ghostY) * ghostFollow;
        stroke(ghostX, ghostY, nextX, nextY, Math.min(0.6, CURSOR.ghost * level.touch));
        ghostX = nextX;
        ghostY = nextY;
      } else {
        ghostX = -1;
      }

      for (let w = waves.length - 1; w >= 0; w--) {
        const wave = waves[w];
        wave.age += dt;
        const p = wave.age / CURSOR.burstTime;
        if (p >= 1) {
          waves.splice(w, 1);
          continue;
        }
        const radius = CURSOR.burstReach * level.touch * easeOut(p);
        const dots = Math.max(8, Math.ceil((2 * Math.PI * radius) / (cell * 1.4)));
        for (let d = 0; d < dots; d++) {
          const a = (d / dots) * Math.PI * 2;
          deposit(
            wave.x + Math.cos(a) * radius,
            wave.y + Math.sin(a) * radius,
            0.5 * (1 - p),
            cell * 2.2
          );
        }
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      pending += dt;
      if (pending < 1 / FIELD.fps) return;
      step(Math.min(pending, 0.25));
      pending = 0;
      render();
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const sync = () => {
      if (onScreen && !document.hidden && (!reduce || liveRef.current.playing)) start();
      else stop();
    };

    const draw = () => {
      if (running) return;
      Object.assign(level, INTENSITY.levels[liveRef.current.intensity]);
      render();
    };

    const respell = () => {
      spell();
      const period = maskW + MARQUEE.gap;
      shift = (period - ((cols + Math.floor(crawlPos)) % period)) % period;
      draw();
    };

    controlsRef.current = { sync, draw, spell: respell };

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer || !running) return;
      const rect = panel.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const strength = Math.min(0.7, CURSOR.strength * level.touch);

      if (pointerX >= 0 && performance.now() - lastMove < 120)
        stroke(pointerX, pointerY, x, y, strength);
      else deposit(x, y, strength, CURSOR.size * (0.7 + 0.3 * level.touch));

      pointerX = x;
      pointerY = y;
      lastMove = performance.now();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!running || (event.target as HTMLElement).closest("a, button")) return;
      const rect = panel.getBoundingClientRect();
      waves.push({ x: event.clientX - rect.left, y: event.clientY - rect.top, age: 0 });
    };

    const handleResize = () => {
      measure();
      render();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    const viewObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });

    measure();
    render();
    sync();
    resizeObserver.observe(panel);
    if (copyRef.current) resizeObserver.observe(copyRef.current);
    viewObserver.observe(canvas);
    document.fonts?.ready.then(handleResize);
    panel.addEventListener("pointermove", handlePointerMove, { passive: true });
    panel.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("visibilitychange", sync);

    return () => {
      stop();
      controlsRef.current = null;
      resizeObserver.disconnect();
      viewObserver.disconnect();
      panel.removeEventListener("pointermove", handlePointerMove);
      panel.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [copyRef]);

  return <canvas ref={canvasRef} aria-hidden className="kln-field" />;
};

const ServicesCard = () => {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (held || reduceMotion) return;
    const id = window.setTimeout(() => {
      setActive((index) => (index + 1) % SERVICES.items.length);
    }, SERVICES.hold * 1000);
    return () => window.clearTimeout(id);
  }, [active, held, reduceMotion]);

  return (
    <motion.aside
      aria-label="Featured collections"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5, ease: EASE_OUT }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      className="hidden lg:flex flex-col items-end gap-2 w-full"
    >
      <div className="grid grid-cols-7 gap-2 w-full">
        {SERVICES.items.map((item, i) => {
          const isCurrent = active === i;
          return (
            <a
              key={item.name}
              href={item.href}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={`group flex flex-col gap-1 border p-1 bg-white transition-colors ${
                isCurrent ? "border-[#0066FF]" : "border-neutral-200 hover:border-neutral-400"
              }`}
            >
              <div className="w-full h-14 xl:h-20 overflow-hidden bg-neutral-100">
                <img
                  src={item.img}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex items-baseline justify-between gap-1 px-0.5">
                <span className="text-[11px] font-mono text-neutral-600 shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`text-[11px] font-semibold uppercase tracking-tight truncate ${
                    isCurrent ? "text-[#0066FF]" : "text-neutral-900"
                  }`}
                >
                  {item.name}
                </span>
              </div>
            </a>
          );
        })}

        {/* Gray Box with Arrow for New Arrivals */}
        <Link
          href="/products/new-arrival"
          className="group flex flex-col justify-between border border-neutral-300 bg-neutral-100 hover:bg-[#0066FF] hover:border-[#0066FF] p-2 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-neutral-600 group-hover:text-white/80">
              07
            </span>
            <ArrowUpRight className="w-4 h-4 text-neutral-800 group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <span className="text-xs font-bold uppercase leading-tight text-neutral-900 group-hover:text-white">
            New Arrivals
          </span>
        </Link>
      </div>

      <a
        href={SERVICES.footer.link.href}
        className="inline-flex items-center gap-2 text-sm font-mono uppercase tracking-[0.16em] text-neutral-900 hover:text-[#0066FF] transition-colors"
      >
        <span>[</span>
        <span>{SERVICES.footer.note}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
        <span>]</span>
      </a>
    </motion.aside>
  );
};

type SegmentType = { text: string; accent?: boolean; pixel?: boolean };
const LENS = 0.8;
const NEAR = 0.05;
const LINES: readonly (readonly SegmentType[])[] = COPY.title;
const SPOKEN = LINES.map((line) => line.map((segment) => segment.text).join("")).join(" ");

const InkText = ({ line }: { line: readonly SegmentType[] }) => (
  <>
    {line.map((segment, i) => (
      <Fragment key={i}>
        {segment.accent ? (
          <span className="text-[#0066FF] italic">{segment.text}</span>
        ) : segment.pixel ? (
          <span className="kln-px-word">{segment.text}</span>
        ) : (
          segment.text
        )}
      </Fragment>
    ))}
  </>
);

const HeatText = ({ line }: { line: readonly SegmentType[] }) => (
  <>
    {line.map((segment, i) => (
      <Fragment key={i}>
        {segment.text.split("").map((char, c) =>
          char === " " ? (
            " "
          ) : (
            <span key={c} className="kln-hc">
              <span className={segment.pixel ? "kln-hc-size kln-px-word" : "kln-hc-size"}>
                {char}
              </span>
              <span className="kln-hc-face">{char}</span>
            </span>
          )
        )}
      </Fragment>
    ))}
  </>
);

const ThermalHeadline = () => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const title = titleRef.current;
    if (!title || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lines = Array.from(title.querySelectorAll<HTMLElement>("[data-line]"));
    const lens = { x: -9999, y: 0, r: 0 };
    let rect = title.getBoundingClientRect();
    let fontSize = 100;
    let pointerX = -1e4;
    let pointerY = -1e4;
    let lineTops = lines.map(() => 0);
    let raf = 0;
    let onScreen = true;
    let open = false;
    let measuredAt = 0;

    const measure = () => {
      measuredAt = performance.now();
      rect = title.getBoundingClientRect();
      fontSize = parseFloat(getComputedStyle(title).fontSize) || 100;
      lineTops = lines.map((line) => line.offsetTop);
    };

    const isNear = () => {
      const margin = fontSize * NEAR;
      return (
        pointerX > rect.left - margin &&
        pointerX < rect.right + margin &&
        pointerY > rect.top - margin &&
        pointerY < rect.bottom + margin
      );
    };

    const frame = () => {
      const near = isNear();
      let goalX = lens.x;
      let goalY = lens.y;
      let goalR = 0;

      if (near) {
        goalX = pointerX - rect.left;
        goalY = pointerY - rect.top;
        goalR = fontSize * LENS;
      }

      if (lens.r < 1) {
        lens.x = goalX;
        lens.y = goalY;
      } else {
        lens.x += (goalX - lens.x) * 0.18;
        lens.y += (goalY - lens.y) * 0.18;
      }

      lens.r += (goalR - lens.r) * 0.12;

      title.style.setProperty("--kln-lx", `${lens.x.toFixed(1)}px`);
      title.style.setProperty("--kln-ly", `${lens.y.toFixed(1)}px`);
      title.style.setProperty("--kln-lr", `${Math.max(0, lens.r).toFixed(1)}px`);
      lines.forEach((line, i) =>
        line.style.setProperty("--kln-ly", `${(lens.y - lineTops[i]).toFixed(1)}px`)
      );

      if (lens.r > 0.5 !== open) {
        open = lens.r > 0.5;
        if (open) title.dataset.lens = "open";
        else delete title.dataset.lens;
      }

      raf = onScreen && (near || open) ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
      if (!raf && onScreen && isNear()) raf = requestAnimationFrame(frame);
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (performance.now() - measuredAt > 400) measure();
      wake();
    };

    const handlePointerAway = (event: PointerEvent) => {
      if (event.type === "pointerout" && event.relatedTarget) return;
      if (event.type === "pointerup" && event.pointerType === "mouse") return;
      pointerX = -1e4;
      pointerY = -1e4;
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });

    const resizeObserver = new ResizeObserver(measure);

    measure();
    observer.observe(title);
    resizeObserver.observe(title);
    document.fonts?.ready.then(measure);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerAway, { passive: true });
    window.addEventListener("pointercancel", handlePointerAway, { passive: true });
    document.documentElement.addEventListener("pointerout", handlePointerAway, { passive: true });
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerAway);
      window.removeEventListener("pointercancel", handlePointerAway);
      document.documentElement.removeEventListener("pointerout", handlePointerAway);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <h1 ref={titleRef} id="kln-title" className="kln-title">
      <span className="sr-only">{SPOKEN}</span>
      {LINES.map((line, i) => (
        <motion.span
          key={i}
          aria-hidden
          data-line
          initial={reduceMotion ? false : { clipPath: "inset(-12% 100% -12% 0%)" }}
          animate={{ clipPath: "inset(-12% 0% -12% 0%)" }}
          transition={{ duration: 0.9, delay: 0.25 + i * 0.14, ease: EASE_OUT }}
          className="kln-title-line"
        >
          <span className="kln-ink">
            <InkText line={line} />
          </span>
          <span className="kln-heat">
            <HeatText line={line} />
          </span>
        </motion.span>
      ))}
    </h1>
  );
};

const HeroCopy = ({ copyRef }: { copyRef: RefObject<HTMLDivElement | null> }) => (
  <div ref={copyRef} className="kln-copy">
    <ThermalHeadline />
    <ServicesCard />
  </div>
);

const DIAL_VARS = {
  "--kln-cell": `${FIELD.cell}px`,
  "--kln-seam": `${FIELD.gap}px`,
  "--kln-card-px": SERVICES.width,
  "--kln-card-gap-px": SERVICES.gap,
  ...Object.fromEntries(HEAT.palette.map((hex, i) => [`--kln-heat-${i}`, hex])),
} as CSSProperties;

const HeroSection = () => {
  const { heroPlaying, heroIntensity } = useStore();
  const [spell, setSpell] = useState<string | null>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const playing = heroPlaying && !reduceMotion;

  return (
    <MotionConfig reducedMotion="user">
      <div style={DIAL_VARS} className="kln-root">
        <div className="kln-frame">
          <section id="home" aria-labelledby="kln-title" className="kln-panel border-t-0! border-b-0!">
            <HeatField
              copyRef={copyRef}
              playing={playing}
              intensity={heroIntensity}
              text={spell ?? MARQUEE.text}
            />
            <HeroCopy copyRef={copyRef} />
          </section>
        </div>

        <BottomBar onSpell={setSpell} />
      </div>
    </MotionConfig>
  );
};

const LateFonts = ({ href }: { href: string }) => {
  useEffect(() => {
    if (document.querySelector(`link[data-late-fonts="${href}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.lateFonts = href;
    document.head.appendChild(link);
  }, [href]);

  return null;
};

const CRITICAL_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Chakra+Petch:ital,wght@0,700;1,700&family=Host+Grotesk:wght@400;500;600&display=swap";

const LATE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Doto:wght@600&family=Instrument+Serif:ital@1&family=Martian+Mono:wght@400&display=swap";

export default function PixelHeatHero() {
  preconnect("https://fonts.googleapis.com");
  preconnect("https://fonts.gstatic.com", { crossOrigin: "anonymous" });

  return (
    <>
      <link rel="stylesheet" href={CRITICAL_FONTS_URL} precedence="default" />
      <LateFonts href={LATE_FONTS_URL} />
      <style>{BLOCK_CSS}</style>
      <div className="w-full antialiased">
        <HeroSection />
      </div>
    </>
  );
}

const BLOCK_CSS = `
:root {
  --color-kln-page: #ffffff;
  --color-kln-grid: #f1f4fa;
  --color-kln-chrome: #f1f4fa;
  --color-kln-chrome-hi: #e2e8f5;
  --color-kln-card: #ffffff;
  --color-kln-ink: #141414;
  --color-kln-body: #5e5e5e;
  --color-kln-muted: #767676;
  --color-kln-line: #e4eaf5;
  --color-kln-line-box: #d6e0f5;

  --font-(family-name:--font-kln-sans): 'Host Grotesk', 'Kln Host Grotesk Fallback', ui-sans-serif, system-ui, sans-serif;
  --font-(family-name:--font-kln-mono): 'Martian Mono', 'Courier New', monospace;
  --font-(family-name:--font-kln-display): 'Chakra Petch', ui-sans-serif, system-ui, sans-serif;
  --font-(family-name:--font-kln-serif): 'Instrument Serif', ui-serif, Georgia, serif;
  --font-(family-name:--font-kln-pixel): 'customfont', 'Courier New', monospace;
  --font-(family-name:--font-kln-dot): 'Doto', var(--font-(family-name:--font-kln-mono));
}

@font-face {
  font-family: 'Kln Archivo Fallback';
  src: local('Arial Bold'), local('Arial-BoldMT');
  size-adjust: 81.3%;
  ascent-override: 108.2%;
  descent-override: 25.8%;
  line-gap-override: 0%;
}

@font-face {
  font-family: 'Kln Host Grotesk Fallback';
  src: local('Arial'), local('ArialMT');
  font-weight: 100 550;
  size-adjust: 104.3%;
  ascent-override: 96.9%;
  descent-override: 30.7%;
  line-gap-override: 0%;
}

@font-face {
  font-family: 'Kln Host Grotesk Fallback';
  src: local('Arial Bold'), local('Arial-BoldMT');
  font-weight: 551 900;
  size-adjust: 92.9%;
  ascent-override: 108.7%;
  descent-override: 34.4%;
  line-gap-override: 0%;
}

@keyframes kln-crawl {
  to {
    transform: translateX(calc(-50% - 1.25em));
  }
}

@layer components {
  .kln-root {
    --kln-frame-x: 12px;
    --kln-inset-x: 16px;
    --kln-nav-space: 50px;
    --kln-bar-space: 90px;
    --kln-card-w: 0px;
    --kln-card-gap: 0px;
    --kln-ease: cubic-bezier(0.22, 1, 0.36, 1);
    --kln-lift: 0 1px 0 rgb(0 0 0 / 0.03), 0 10px 28px -14px rgb(0 60 180 / 0.22);

    min-height: calc(100dvh - 90px);
    background-color: var(--color-kln-page);
    color: var(--color-kln-ink);
    font-family: var(--font-(family-name:--font-kln-sans));
    interpolate-size: allow-keywords;
  }

  @media (min-width: 640px) {
    .kln-root {
      --kln-frame-x: 16px;
      --kln-inset-x: 24px;
    }
  }

  @media (min-width: 1024px) {
    .kln-root {
      --kln-frame-x: 20px;
      --kln-inset-x: 32px;
      --kln-card-w: calc(var(--kln-card-px) * 1px);
      --kln-card-gap: calc(var(--kln-card-gap-px) * 1px);
    }
  }

  .kln-root :focus-visible {
    outline: 2px solid var(--kln-heat-3);
    outline-offset: 2px;
  }

  .kln-frame {
    padding-inline: var(--kln-frame-x);
  }

  .kln-mono {
    font-family: var(--font-(family-name:--font-kln-mono));
    font-size: 0.8125rem;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    --kln-lx: -9999px;
    --kln-ly: 0px;
    --kln-lr: 0px;
    position: relative;
  }

  .kln-hot-dot {
    flex: none;
    width: 7px;
    height: 7px;
    background-color: var(--kln-heat-3);
  }

  .kln-header {
    position: relative;
    z-index: 20;
    padding-block: 10px;
  }

  .kln-slot {
    position: relative;
    height: 38px;
    min-width: 0;
  }

  .kln-window {
    position: relative;
    overflow: hidden;
    padding: 4px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
    box-shadow: var(--kln-lift);
  }

  .kln-window-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: 100%;
    height: 30px;
    padding-inline: 12px;
    border-radius: 0px;
    color: var(--color-kln-muted);
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    transition: color 0.2s ease;
  }

  @media (max-width: 399px) {
    .kln-window-bar:has(.kln-mark) .kln-window-label {
      display: none;
    }
  }

  .kln-window-bar:hover {
    color: var(--color-kln-ink);
  }

  .kln-window-card {
    border-radius: 0px;
    background-color: var(--color-kln-card);
  }

  .kln-window-bar + * > .kln-window-card {
    margin-top: 4px;
  }

  .kln-mark {
    --kln-mark-hot: var(--kln-heat-3);
    color: var(--color-kln-ink);
  }

  .kln-info-card {
    padding: 14px;
  }

  .kln-info-text {
    color: var(--color-kln-muted);
    font-size: clamp(1.0625rem, 0.95rem + 0.35vw, 1.25rem);
    line-height: 1.42;
    letter-spacing: -0.015em;
    text-wrap: pretty;
  }

  .kln-info-brand {
    color: var(--kln-heat-3);
    font-family: var(--font-(family-name:--font-kln-pixel));
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .kln-work-card {
    padding: 12px;
  }

  .kln-work-intro {
    color: var(--color-kln-body);
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .kln-work-row {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 9px 6px;
    border-top: 1px solid var(--color-kln-line);
    font-size: 0.875rem;
    line-height: 1.3;
    transition: background-color 0.2s ease;
  }

  .kln-work-row:hover {
    background-color: #f4f7fd;
  }

  .kln-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 38px;
    padding-inline: 16px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
    box-shadow: var(--kln-lift);
    color: #252525;
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: nowrap;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }

  .kln-pill:hover {
    background-color: var(--kln-heat-3);
    color: #ffffff;
  }

  .kln-pill:hover .kln-hot-dot {
    background-color: #ffffff;
  }

  @media (pointer: coarse) {
    .kln-avatar {
      width: 34px;
      height: 34px;
    }
  }

  .kln-status {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 38px;
    overflow: hidden;
    padding-right: 5px;
    padding-left: 5px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
    box-shadow: var(--kln-lift);
  }

  @media (min-width: 640px) {
    .kln-status {
      padding-right: 0;
    }
  }

  .kln-round-key {
    display: grid;
    flex: none;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 0px;
    background-color: var(--color-kln-ink);
    color: #ffffff;
    cursor: pointer;
    transition:
      background-color 0.2s ease,
      scale 0.15s ease;
  }

  .kln-round-key:hover:not(:disabled) {
    background-color: var(--kln-heat-3);
  }

  .kln-round-key:active:not(:disabled) {
    scale: 0.9;
  }

  .kln-round-key:disabled {
    cursor: not-allowed;
    opacity: 0.3;
  }

  .kln-readout {
    width: 124px;
    overflow: hidden;
    color: var(--color-kln-muted);
    font-family: var(--font-(family-name:--font-kln-dot));
    font-size: 0.9375rem;
    font-weight: 600;
    white-space: nowrap;
    -webkit-mask-image: linear-gradient(to right, transparent, #000 10%);
    mask-image: linear-gradient(to right, transparent, #000 10%);
  }

  .kln-crawl {
    display: inline-flex;
    gap: 2.5em;
    padding-left: 4px;
    animation: kln-crawl var(--kln-lap) linear infinite;
  }

  .kln-panel {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: calc(100dvh - 90px - var(--kln-bar-space));
    overflow: hidden;
    padding: clamp(160px, 30dvh, 380px) var(--kln-inset-x) clamp(24px, 4.5dvh, 44px);
    border: 1px solid var(--color-kln-line-box);
    border-radius: 0px;
    background-color: var(--color-kln-page);
  }

  .kln-panel::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background-image:
      linear-gradient(to right, transparent calc(var(--kln-cell) - var(--kln-seam)), var(--color-kln-grid) 0),
      linear-gradient(to bottom, transparent calc(var(--kln-cell) - var(--kln-seam)), var(--color-kln-grid) 0);
    background-size: var(--kln-cell) var(--kln-cell);
    background-position: var(--kln-grid-x, 0) 0;
  }

  .kln-field {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .kln-copy {
    position: relative;
    z-index: 1;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  @media (min-width: 1280px) {
    .kln-copy {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 56%);
      align-items: end;
      column-gap: var(--kln-card-gap);
    }
  }

  .kln-title {
    --kln-title-em: 7.2;
    color: var(--color-kln-ink);
    font-family: var(--font-(family-name:--font-kln-display));
    font-size: clamp(
      2.25rem,
      min((100vw - 2 * var(--kln-frame-x) - 2 * var(--kln-inset-x)) / var(--kln-title-em), 11dvh),
      5.5rem
    );
    font-weight: 800;
    line-height: 0.94;
    letter-spacing: -0.02em;
    text-transform: uppercase;
  }

  @media (min-width: 1280px) {
    .kln-title {
      font-size: clamp(2.75rem, min(4.3vw, 11dvh), 5.5rem);
    }
  }

  .kln-title-line {
    position: relative;
    display: block;
    height: 0.96em;
    white-space: nowrap;
  }

  .kln-title-line:has(.kln-px-word) {
    height: 1em;
  }

  .kln-ink {
    display: block;
    -webkit-mask-image: radial-gradient(
      circle var(--kln-lr) at var(--kln-lx) var(--kln-ly),
      transparent 97%,
      #000 98.5%
    );
    mask-image: radial-gradient(circle var(--kln-lr) at var(--kln-lx) var(--kln-ly), transparent 97%, #000 98.5%);
  }

  .kln-heat {
    visibility: hidden;
    position: absolute;
    inset: 0;
    color: transparent;
    background-image: radial-gradient(
      circle var(--kln-lr) at var(--kln-lx) var(--kln-ly),
      var(--kln-heat-4) 0%,
      var(--kln-heat-3) 24%,
      var(--kln-heat-2) 48%,
      var(--kln-heat-1) 70%,
      var(--kln-heat-0) 92%,
      var(--kln-heat-0) 97%,
      transparent 98.5%
    );
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-mask-image: repeating-linear-gradient(to bottom, #000 0 2px, rgb(0 0 0 / 0.6) 2px 3px);
    mask-image: repeating-linear-gradient(to bottom, #000 0 2px, rgb(0 0 0 / 0.6) 2px 3px);
    pointer-events: none;
  }

  .kln-title[data-lens='open'] .kln-heat {
    visibility: visible;
  }

  .kln-hc {
    display: inline-grid;
    align-items: baseline;
    justify-items: center;
  }

  .kln-hc > * {
    grid-area: 1 / 1;
  }

  .kln-hc-size {
    visibility: hidden;
  }

  .kln-hc-face {
    font-family: var(--font-(family-name:--font-kln-serif));
    font-size: 1.12em;
    font-stretch: normal;
    font-style: italic;
    font-weight: 400;
    letter-spacing: 0;
  }

  .kln-px-word {
    font-family: var(--font-(family-name:--font-kln-pixel));
    font-style: normal;
    font-weight: 600;
    font-size: 0.92em;
    line-height: 0.9;
    letter-spacing: 0.02em;
    color: var(--kln-heat-3);
  }

  .kln-services {
    padding: 6px;
    border: 1px solid var(--color-kln-line-box);
    border-radius: 0px;
    background-color: var(--color-kln-card);
    box-shadow:
      0 1px 0 rgb(0 0 0 / 0.02),
      0 18px 40px -24px rgb(0 60 180 / 0.24);
  }

  .kln-services-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px 8px;
  }

  .kln-services-status {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--color-kln-ink);
    font-size: 0.75rem;
    font-weight: 500;
  }

  .kln-services-dot {
    width: 6px;
    height: 6px;
    border-radius: 0px;
    background-color: var(--kln-heat-3);
    box-shadow: 0 0 0 3px rgb(0 102 255 / 0.18);
  }

  .kln-svc {
    position: relative;
    display: block;
    overflow: hidden;
    padding: 10px 12px;
    border-radius: 0px;
    transition: background-color 0.3s ease;
  }

  .kln-svc-on {
    background-color: #f4f7fd;
  }

  .kln-svc-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .kln-svc-index {
    color: var(--color-kln-muted);
    transition: color 0.3s ease;
  }

  .kln-svc-name {
    flex: 1;
    color: var(--color-kln-muted);
    font-family: var(--font-(family-name:--font-kln-display));
    font-size: 1.5rem;
    font-stretch: 75%;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.005em;
    text-transform: uppercase;
    transition: color 0.3s ease;
  }

  .kln-svc-on .kln-svc-name,
  .kln-svc-on .kln-svc-index {
    color: var(--color-kln-ink);
  }

  .kln-svc-arrow {
    color: var(--kln-heat-3);
    opacity: 0;
    translate: -6px 6px;
    transition:
      opacity 0.3s ease,
      translate 0.35s var(--kln-ease);
  }

  .kln-svc-on .kln-svc-arrow {
    opacity: 1;
    translate: 0 0;
  }

  .kln-svc-more {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.4s var(--kln-ease);
  }

  .kln-svc-on .kln-svc-more {
    grid-template-rows: 1fr;
  }

  .kln-svc-line {
    min-height: 0;
    overflow: hidden;
    padding-left: 30px;
    color: var(--color-kln-body);
    font-size: 0.8125rem;
    line-height: 1.45;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .kln-svc-on .kln-svc-line {
    padding-top: 6px;
    opacity: 1;
    transition-delay: 0.1s;
  }

  .kln-services-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 4px;
    padding: 10px 6px 4px 12px;
    border-top: 1px solid var(--color-kln-line);
    color: var(--color-kln-muted);
    font-size: 0.8125rem;
    white-space: nowrap;
  }

  .kln-bar {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'tabs';
    align-items: center;
    align-content: center;
    height: 90px;
    gap: 8px 12px;
    padding-block: 0;
    border-top: 1px solid #f5f5f5;
  }

  @media (min-width: 1024px) {
    .kln-bar {
      grid-template-columns: 1fr auto 1fr;
      grid-template-areas: 'voices tabs end';
      justify-content: stretch;
    }
  }

  .kln-bar-label {
    color: #374151;
    font-size: 0.875rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .kln-voices {
    position: relative;
    grid-area: voices;
    display: flex;
    align-items: center;
    gap: 8px;
    justify-self: start;
    height: 38px;
    padding-right: 4px;
    padding-left: 14px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
  }

  .kln-avatar {
    position: relative;
    display: block;
    width: 30px;
    height: 30px;
    overflow: hidden;
    border-radius: 0px;
    box-shadow: 0 0 0 2px var(--color-kln-chrome);
    cursor: pointer;
    transition:
      translate 0.25s var(--kln-ease),
      box-shadow 0.2s ease;
  }

  .kln-avatar-on {
    z-index: 1;
    translate: 0 -3px;
    box-shadow:
      0 0 0 2px var(--color-kln-chrome),
      0 0 0 3.5px var(--kln-heat-3);
  }

  .kln-voice-note {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 0;
    z-index: 50;
    width: min(300px, calc(100vw - 2 * var(--kln-frame-x)));
    transform-origin: bottom left;
  }

  .kln-voice-quote {
    color: var(--color-kln-ink);
    font-size: 0.9375rem;
    line-height: 1.45;
    letter-spacing: -0.01em;
    text-wrap: pretty;
  }

  .kln-social-key {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
    color: var(--color-kln-ink);
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }

  .kln-social-key:hover {
    background-color: var(--kln-heat-3);
    color: #ffffff;
  }

  .kln-tabs {
    grid-area: tabs;
    justify-self: center;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 3px;
    border-radius: 0px;
    background-color: var(--color-kln-chrome);
  }

  .kln-tabs::-webkit-scrollbar {
    display: none;
  }

  .kln-tab {
    position: relative;
    display: grid;
    place-items: center;
    height: 30px;
    padding-inline: 10px;
    border-radius: 0px;
    color: #374151;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
    transition: color 0.2s ease;
  }

  @media (min-width: 640px) {
    .kln-tab {
      height: 34px;
      padding-inline: 16px;
      font-size: 0.875rem;
    }
  }

  .kln-tab:hover {
    color: var(--color-kln-ink);
  }

  .kln-tab-on,
  .kln-tab-on:hover {
    color: #ffffff;
  }

  .kln-tab-marker {
    position: absolute;
    inset: 0;
    border-radius: 0px;
    background-color: var(--kln-heat-3);
  }

  .kln-bar-end {
    grid-area: end;
    display: flex;
    align-items: center;
    justify-self: end;
    gap: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    .kln-crawl {
      animation: none;
    }
  }
}
`;
