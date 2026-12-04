"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface SkateDeck {
  id: string;
  name: string;
  series?: string;
  width?: string;
  description?: string;
  image: string;
  gripImage?: string;
  tag?: string;
  details?: string[];
  href?: string;
}

export interface SkateDeckRailLabels {
  graphic: string;
  grip: string;
  close: string;
  open: string;
}

export interface SkateDeckRailProps extends React.ComponentProps<"section"> {
  items: SkateDeck[];
  eyebrow?: string;
  heading?: string;
  caption?: string;
  action?: React.ReactNode;
  autoplay?: boolean;
  interval?: number;
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
  labels?: SkateDeckRailLabels;
}

const DEFAULT_LABELS: SkateDeckRailLabels = {
  graphic: "Front",
  grip: "Back",
  close: "Close",
  open: "View details",
};

export function SkateDeckRail({
  items,
  eyebrow,
  heading,
  caption,
  action,
  autoplay = false,
  interval = 3000,
  active: activeProp,
  onActiveChange,
  labels = DEFAULT_LABELS,
  className,
  ...rest
}: SkateDeckRailProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const count = items.length;
  const [innerActive, setInnerActive] = React.useState<number>(0);
  const controlled = activeProp !== undefined && activeProp !== null;
  const active = controlled
    ? Math.min(Math.max(activeProp, 0), Math.max(count - 1, 0))
    : count > 0
      ? innerActive % count
      : 0;

  const [playing, setPlaying] = React.useState(autoplay);
  const [failed, setFailed] = React.useState<Record<string, boolean>>({});
  const dragStart = React.useRef<number | null>(null);
  const didDrag = React.useRef(false);

  const choose = React.useCallback(
    (index: number) => {
      if (count === 0) return;
      const clamped = ((index % count) + count) % count;
      if (!controlled) setInnerActive(clamped);
      onActiveChange?.(clamped);
    },
    [controlled, count, onActiveChange]
  );

  React.useEffect(() => {
    if (!playing || count <= 1) return;
    const timer = window.setInterval(() => {
      choose((active + 1) % count);
    }, interval);
    return () => window.clearInterval(timer);
  }, [playing, count, interval, active, choose]);

  const handlePrev = () => {
    setPlaying(false);
    choose(active - 1);
  };

  const handleNext = () => {
    setPlaying(false);
    choose(active + 1);
  };

  const current = items[active] ?? null;

  // Compute circular offset relative to active so items wrap smoothly in the carousel
  const getOffset = (i: number) => {
    let diff = i - active;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section
      {...rest}
      data-slot="skate-deck-rail"
      className={`relative w-full overflow-hidden bg-white text-neutral-900 py-14 ${className ?? ""}`}
    >
      {(eyebrow || heading) && (
        <header className="flex flex-col items-start gap-1.5 px-7 sm:px-10 lg:px-[52px] text-left mb-4">
          {heading && (
            <h2 className="font-retro text-balance text-2xl md:text-3xl tracking-tight">
              {heading}
            </h2>
          )}
          {eyebrow && (
            <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#0066FF]">
              {eyebrow}
            </p>
          )}
        </header>
      )}

      {/* Centered Carousel Stage (no scrollbar/slider) */}
      <div
        className="relative w-full h-[380px] sm:h-[430px] flex items-center justify-center select-none overflow-hidden"
        onMouseEnter={() => setPlaying(false)}
        onPointerDown={(e) => {
          dragStart.current = e.clientX;
          didDrag.current = false;
        }}
        onPointerUp={(e) => {
          if (dragStart.current === null) return;
          const dx = e.clientX - dragStart.current;
          dragStart.current = null;
          if (Math.abs(dx) > 45) {
            didDrag.current = true;
            setPlaying(false);
            choose(dx < 0 ? active + 1 : active - 1);
          }
        }}
      >
        {count > 1 && (
          <button
            type="button"
            aria-label="Previous pick"
            onClick={handlePrev}
            className="hidden sm:flex items-center justify-center absolute left-6 lg:left-[52px] top-1/2 -translate-y-1/2 z-30 w-11 h-11 bg-white border border-neutral-300 hover:border-[#0066FF] hover:text-[#0066FF] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="relative w-full h-full flex items-center justify-center">
          {items.map((item, i) => {
            const offset = getOffset(i);
            const isActive = offset === 0;
            const maxOffset = count >= 9 ? 4 : Math.min(3, Math.floor((count - 1) / 2));
            const isMounted = Math.abs(offset) <= maxOffset;
            const isGhostEdge = count >= 9 && Math.abs(offset) === 4;
            const isFallback = !!failed[item.id];

            if (!isMounted) return null;

            const translateX = offset * 300;
            const scale = isActive
              ? 1.08
              : Math.abs(offset) === 1
                ? 0.84
                : Math.abs(offset) <= 3
                  ? 0.72
                  : 0.64;
            const opacity = isGhostEdge
              ? 0
              : isActive
                ? 1
                : Math.abs(offset) === 1
                  ? 0.75
                  : 0.4;
            const zIndex = isActive ? 30 : 20 - Math.abs(offset);
            const rotateY = offset === 0 ? 0 : offset < 0 ? 12 : -12;

            const cardContent = (
              <>
                <div className="w-[240px] h-[250px] sm:w-[290px] sm:h-[295px] flex items-center justify-center">
                  <img
                    src={isFallback ? "/img/pc2.png" : item.image}
                    alt={item.name}
                    draggable={false}
                    onError={() =>
                      setFailed((old) => (old[item.id] ? old : { ...old, [item.id]: true }))
                    }
                    className="max-w-full max-h-full object-contain select-none"
                  />
                </div>

                {item.tag && (
                  <span
                    className={`mt-3 font-retro text-xs transition-colors duration-300 ${
                      isActive ? "text-[#0066FF] font-semibold" : "text-neutral-500"
                    }`}
                  >
                    {item.tag}
                  </span>
                )}
              </>
            );

            return (
              <div
                key={item.id}
                aria-hidden={isGhostEdge || undefined}
                className={`group absolute flex flex-col items-center transition-[transform,opacity] duration-500 ease-out will-change-transform ${
                  isGhostEdge ? "pointer-events-none" : ""
                }`}
                style={{
                  transform: `translate3d(${translateX}px, 0, 0) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                  opacity,
                  zIndex,
                }}
              >
                {isActive && item.href ? (
                  <Link
                    href={item.href}
                    aria-label={item.name}
                    onClick={(e) => {
                      if (didDrag.current) {
                        e.preventDefault();
                        didDrag.current = false;
                      }
                    }}
                    className="flex flex-col items-center cursor-pointer outline-none"
                  >
                    {cardContent}
                  </Link>
                ) : (
                  <button
                    type="button"
                    tabIndex={isGhostEdge ? -1 : undefined}
                    onClick={() => {
                      if (didDrag.current) {
                        didDrag.current = false;
                        return;
                      }
                      setPlaying(false);
                      choose(i);
                    }}
                    aria-label={item.name}
                    aria-pressed={isActive}
                    className="flex flex-col items-center cursor-pointer outline-none"
                  >
                    {cardContent}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <button
            type="button"
            aria-label="Next pick"
            onClick={handleNext}
            className="hidden sm:flex items-center justify-center absolute right-6 lg:right-[52px] top-1/2 -translate-y-1/2 z-30 w-11 h-11 bg-white border border-neutral-300 hover:border-[#0066FF] hover:text-[#0066FF] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Carousel Dots + Active Item Details */}
      <div className="flex flex-col items-center gap-4 px-7 sm:px-10 lg:px-[52px] pt-2 text-center">
        {count > 1 && (
          <div className="flex items-center gap-2" role="group" aria-label="Carousel pagination">
            {items.map((item, i) => {
              const isCurrent = i === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Select ${item.name}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    setPlaying(false);
                    choose(i);
                  }}
                  className={`h-2 transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? "w-7 bg-[#0066FF]"
                      : "w-2 bg-neutral-300 hover:bg-neutral-400"
                  }`}
                />
              );
            })}
          </div>
        )}

        <div id={`${uid}-caption`} aria-live="polite" className="min-h-[2.75rem]">
          {current?.href ? (
            <Link
              href={current.href}
              className="font-retro text-base sm:text-lg uppercase hover:text-[#0066FF] transition-colors"
            >
              {current.name}
            </Link>
          ) : (
            <p className="font-retro text-base sm:text-lg uppercase">
              {current ? current.name : caption}
            </p>
          )}
          {current && (
            <p className="mt-1 text-xs font-mono text-neutral-500 uppercase tracking-wider">
              {[current.series, current.tag].filter(Boolean).join(" · ")}
              {current.href ? (
                <>
                  {" · "}
                  <Link
                    href={current.href}
                    className="text-[#0066FF] hover:underline"
                  >
                    {labels.open}
                  </Link>
                </>
              ) : null}
            </p>
          )}
        </div>

        {action}
      </div>
    </section>
  );
}

export default SkateDeckRail;
