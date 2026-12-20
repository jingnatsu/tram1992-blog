"use client";

import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import { type CSSProperties, Fragment, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { timeQuotes } from "@/data/time-quotes";
import { cn } from "@/lib/utils";

/** How long the hourglass takes to flip at the top of each minute. */
const FLIP_MS = 1000;

/** A random quote index other than `current`, so a flip always shows a new quote. */
function randomOtherIndex(current: number) {
  const next = Math.floor(Math.random() * (timeQuotes.length - 1));
  return next >= current ? next + 1 : next;
}

// Hourglass geometry (viewBox 0 0 120 180): bulbs meet at the neck, y = 90.
const NECK_Y = 90;
const TOP_BULB = "M24 14 C24 52 54 76 57 90 L63 90 C66 76 96 52 96 14 Z";
const BOTTOM_BULB = "M24 166 C24 128 54 104 57 90 L63 90 C66 104 96 128 96 166 Z";
const GLASS = "M24 14 C24 52 54 76 57 90 C54 104 24 128 24 166 L96 166 C96 128 66 104 63 90 C66 76 96 52 96 14 Z";

/** The three grains that hop off the top of the sand pile: horizontal drift and delay. */
const GRAINS = [
  { dx: "-7px", delay: "0s" },
  { dx: "6px", delay: "0.25s" },
  { dx: "-3px", delay: "0.5s" },
];

function Hourglass({ progress, flipping }: { progress: number; flipping: boolean }) {
  const p = Math.min(Math.max(progress, 0), 1);
  // Unique clip-path ids so several hourglasses can share a page.
  const id = useId();
  const topClip = `${id}-top`;
  const bottomClip = `${id}-bottom`;

  // Top sand: its surface sinks toward the neck and dips in the middle as it drains.
  const topY = 30 + 58 * p;
  const topSand = `M16 ${topY} Q60 ${topY + 2 + 8 * (1 - p)} 104 ${topY} V${NECK_Y + 2} H16 Z`;

  // Bottom sand: a mound that rises and peaks as the seconds pile up.
  const baseY = 164 - 44 * p;
  const peakY = baseY - 14 * Math.min(1, p * 3);
  const bottomSand = `M16 168 V${baseY + 6} Q60 ${peakY - 6} 104 ${baseY + 6} V168 Z`;
  const pileTopY = (baseY + peakY) / 2;

  const pouring = !flipping && p > 0.002 && p < 0.997;

  return (
    <svg
      viewBox="0 0 120 180"
      aria-hidden="true"
      className="h-full w-full overflow-visible"
      style={{
        transform: `rotate(${flipping ? 180 : 0}deg)`,
        transition: flipping ? `transform ${FLIP_MS}ms cubic-bezier(0.65, -0.3, 0.3, 1.3)` : "none",
      }}
    >
      <defs>
        <clipPath id={topClip}>
          <path d={TOP_BULB} />
        </clipPath>
        <clipPath id={bottomClip}>
          <path d={BOTTOM_BULB} />
        </clipPath>
      </defs>

      {/* Glass */}
      <path d={GLASS} className="fill-white/45 dark:fill-white/5" />

      {/* Sand */}
      <g className="fill-[#e2b25a] dark:fill-[#e9c67a]">
        <path d={topSand} clipPath={`url(#${topClip})`} />
        <path d={bottomSand} clipPath={`url(#${bottomClip})`} />
      </g>
      {pouring && (
        <g>
          <line
            x1="60"
            y1={NECK_Y - 1}
            x2="60"
            y2={pileTopY}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="1.5 2.5"
            className="animate-sand-fall stroke-[#e2b25a] motion-reduce:animate-none dark:stroke-[#e9c67a]"
          />
          <g transform={`translate(60 ${pileTopY})`} className="fill-[#e2b25a] dark:fill-[#e9c67a]">
            {GRAINS.map((grain) => (
              <circle
                key={grain.dx}
                r="1.1"
                className="animate-grain-hop motion-reduce:animate-none"
                style={{ "--dx": grain.dx, animationDelay: grain.delay } as CSSProperties}
              />
            ))}
          </g>
        </g>
      )}

      {/* Glass outline and shine */}
      <path
        d={GLASS}
        className="fill-none stroke-foreground"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <g className="fill-none stroke-white" strokeWidth="2.5" strokeLinecap="round">
        <path d="M31 24 C31 44 40 60 49 71" opacity="0.7" />
        <path d="M31 156 C31 138 38 124 46 114" opacity="0.4" />
      </g>

      {/* Wooden frame */}
      <g className="fill-[#a0703c] stroke-foreground dark:fill-[#b98450]" strokeWidth="2" strokeLinejoin="round">
        <rect x="13" y="12" width="5" height="156" rx="2" />
        <rect x="102" y="12" width="5" height="156" rx="2" />
        <rect x="6" y="4" width="108" height="10" rx="3" />
        <rect x="6" y="166" width="108" height="10" rx="3" />
      </g>
    </svg>
  );
}

/**
 * Tracks whether the element is currently laid out (non-zero box).
 * Pauses clock/quote timers when CSS hides the component (e.g. `hidden md:flex` on mobile).
 */
function useElementVisible(ref: React.RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = (width: number, height: number) => {
      setVisible(width > 0 && height > 0);
    };

    const rect = el.getBoundingClientRect();
    const initTimer = window.setTimeout(() => update(rect.width, rect.height), 0);

    if (typeof ResizeObserver === "undefined") {
      return () => window.clearTimeout(initTimer);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);

    return () => {
      window.clearTimeout(initTimer);
      observer.disconnect();
    };
  }, [ref]);

  return visible;
}

/**
 * Picks a new random quote once per minute while `enabled` is true.
 * Isolated from per-second clock state so `AnimatedQuote` only renders once a minute.
 */
function useMinuteQuote(enabled: boolean) {
  // Index 0 on the server and first paint; randomized after mount to avoid a hydration mismatch.
  const [quoteIndex, setQuoteIndex] = useState(0);
  const minuteRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let timer = 0;

    const scheduleNext = () => {
      const now = Date.now();
      const minute = Math.floor(now / 60_000);

      if (minuteRef.current === null) {
        minuteRef.current = minute;
        setQuoteIndex(Math.floor(Math.random() * timeQuotes.length));
      } else if (minute !== minuteRef.current) {
        minuteRef.current = minute;
        setQuoteIndex(randomOtherIndex);
      }

      const msUntilNextMinute = 60_000 - (now % 60_000);
      timer = window.setTimeout(scheduleNext, msUntilNextMinute);
    };

    timer = window.setTimeout(scheduleNext, 0);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  return quoteIndex;
}

/**
 * Drives the hourglass and digital clock once per second (aligned to wall-clock seconds),
 * pausing completely when `enabled` is false.
 */
function useSecondClock(enabled: boolean, reduceMotion: boolean | null) {
  const [progress, setProgress] = useState(0);
  // Current time (ms); null until mounted, since the server cannot know the visitor's clock.
  const [now, setNow] = useState<number | null>(null);
  const [flipping, setFlipping] = useState(false);
  const minuteRef = useRef<number | null>(null);
  const flippingRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    let tickTimer = 0;
    let flipTimer: number | undefined;

    const tick = () => {
      const current = Date.now();
      const minute = Math.floor(current / 60_000);
      const elapsedSeconds = Math.floor((current % 60_000) / 1000);

      if (minuteRef.current === null) {
        minuteRef.current = minute;
      } else if (minute !== minuteRef.current) {
        minuteRef.current = minute;
        if (!reduceMotion) {
          // Freeze the sand (bottom full) while the glass turns over; once it lands
          // upside down it looks exactly like a fresh, top-full minute.
          flippingRef.current = true;
          setFlipping(true);
          flipTimer = window.setTimeout(() => {
            flippingRef.current = false;
            setFlipping(false);
          }, FLIP_MS);
        }
      }

      if (!flippingRef.current) setProgress(elapsedSeconds / 60);
      setNow(current);

      const msUntilNextSecond = 1000 - (current % 1000);
      tickTimer = window.setTimeout(tick, msUntilNextSecond);
    };

    tickTimer = window.setTimeout(tick, 0);
    return () => {
      window.clearTimeout(tickTimer);
      window.clearTimeout(flipTimer);
      flippingRef.current = false;
    };
  }, [enabled, reduceMotion]);

  const clock = now === null ? null : formatClock(new Date(now));
  return { progress, clock, flipping };
}

function formatClock(date: Date) {
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

function ClockLabel({ clock }: { clock: string | null }) {
  return (
    <p className="font-display text-base leading-none tabular-nums text-muted-foreground" aria-hidden="true">
      {clock ?? "--:--:--"}
    </p>
  );
}

/** The current quote; fades out, then the next one blurs in word by word. */
function AnimatedQuote({
  quoteIndex,
  reduceMotion,
  textClassName,
  captionClassName,
}: {
  quoteIndex: number;
  reduceMotion: boolean | null;
  /** Classes for the quote text; a function gets the quote so long ones can be set smaller. */
  textClassName: string | ((text: string) => string);
  captionClassName?: string;
}) {
  const quote = timeQuotes.at(quoteIndex) ?? timeQuotes[0];
  const words = quote.text.split(" ");

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.figure
        key={quoteIndex}
        className="relative space-y-1"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(6px)" }}
        // Drop the filter once done: a lingering blur(0px) inside the note's drop-shadow renders text soft.
        animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(6px)" }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <blockquote
          className={cn(
            "font-display text-pretty",
            typeof textClassName === "function" ? textClassName(quote.text) : textClassName
          )}
        >
          {words.map((word, i) => (
            // Words never reorder within one quote, so position + word is a stable key.
            <Fragment key={`${i}-${word}`}>
              <m.span
                className="inline-block"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.15 + i * 0.05, ease: "easeOut" }}
              >
                {word}
              </m.span>{" "}
            </Fragment>
          ))}
        </blockquote>
        <figcaption className={cn("text-muted-foreground", captionClassName)}>
          — {quote.attributed && "attributed to "}
          {quote.author}
        </figcaption>
      </m.figure>
    </AnimatePresence>
  );
}

/** Gentle idle bob for the hourglass (off with reduced motion). */
function Floating({ reduceMotion, className, children }: { reduceMotion: boolean | null; className: string; children: ReactNode }) {
  return (
    <m.div
      className={className}
      animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
      transition={{ duration: 4, ease: "easeInOut", repeat: Infinity }}
    >
      {children}
    </m.div>
  );
}

/** Lines written on the right page: [x1, x2, y]. The left page holds their mirror image. */
const BOOK_LINES = [
  [66, 104, 28],
  [66, 104, 36],
  [66, 98, 44],
] as const;
const RIGHT_PAGE = "M60 18 Q86 10 112 14 L112 68 Q86 64 60 72 Z";
const LEFT_PAGE = "M8 14 Q34 10 60 18 L60 72 Q34 64 8 68 Z";
const PAGE_FILL = "fill-[#fffaf0] dark:fill-[#e8e2d4]";
const INK = "stroke-[#3b4a6b] dark:stroke-[#2c3550]";

/**
 * Open notebook doodle: a pencil writes three lines on the right page, lifts, and the
 * page turns over; then it starts again. All parts share one 9s loop (keyframes in
 * globals.css) so they stay in step. With reduced motion it is a still drawing.
 */
function BookDoodle() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" className="h-full w-full overflow-visible">
      {/* Cover */}
      <path
        d="M3 17 L60 23 L117 17 L117 71 L60 77 L3 71 Z"
        className="fill-[#a85b46] stroke-foreground dark:fill-[#b86a52]"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Pages */}
      <g className="stroke-foreground" strokeWidth="1.5" strokeLinejoin="round">
        <path d={LEFT_PAGE} className={PAGE_FILL} />
        <path d={RIGHT_PAGE} className={PAGE_FILL} />
      </g>
      <line x1="60" y1="18" x2="60" y2="72" className="stroke-foreground/50" strokeWidth="1" />

      {/* Already-written left page */}
      <g className={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.75">
        {BOOK_LINES.map(([x1, x2, y]) => (
          <line key={y} x1={120 - x2} y1={y} x2={120 - x1} y2={y} />
        ))}
      </g>

      {/* Lines being written on the right page */}
      <g className={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.75">
        {BOOK_LINES.map(([x1, x2, y], i) => (
          <line
            key={y}
            x1={x1}
            y1={y}
            x2={x2}
            y2={y}
            pathLength={1}
            strokeDasharray="1"
            className={cn(
              "motion-reduce:animate-none",
              i === 0 && "animate-[book-line-1_9s_linear_infinite]",
              i === 1 && "animate-[book-line-2_9s_linear_infinite]",
              i === 2 && "animate-[book-line-3_9s_linear_infinite]"
            )}
          />
        ))}
      </g>

      {/* The page that turns: a copy of the finished right page, folded over the spine. */}
      <g
        opacity="0"
        className="animate-[book-flip_9s_ease-in-out_infinite] motion-reduce:animate-none"
        style={{ transformBox: "view-box", transformOrigin: "60px 45px" }}
      >
        <path d={RIGHT_PAGE} className={cn(PAGE_FILL, "stroke-foreground")} strokeWidth="1.5" strokeLinejoin="round" />
        <path d={RIGHT_PAGE} className="animate-[book-shade_9s_ease-in-out_infinite] fill-black" opacity="0" />
        <g className={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.75">
          {BOOK_LINES.map(([x1, x2, y]) => (
            <line key={y} x1={x1} y1={y} x2={x2} y2={y} />
          ))}
        </g>
      </g>

      {/* Pencil: the outer group travels along the lines, the inner one scribbles. */}
      <g
        className="animate-[book-pen_9s_linear_infinite] motion-reduce:animate-none"
        style={{ transform: "translate(98px, 44px)" }}
      >
        <g className="animate-[pen-scribble_0.25s_ease-in-out_infinite] motion-reduce:animate-none">
          <g transform="rotate(32)" strokeLinejoin="round">
            <path d="M0 0 L-2.6 -7 L2.6 -7 Z" className="fill-[#f4d9a8] stroke-foreground" strokeWidth="1" />
            <path d="M0 0 L-0.9 -2.4 L0.9 -2.4 Z" className="fill-foreground" />
            <rect x="-2.6" y="-31" width="5.2" height="24" className="fill-[#f0c040] stroke-foreground" strokeWidth="1" />
            <rect x="-2.6" y="-35" width="5.2" height="4" rx="1" className="fill-[#e88a9a] stroke-foreground" strokeWidth="1" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function HourglassTimepiece({
  enabled,
  reduceMotion,
  hourglassClassName,
}: {
  enabled: boolean;
  reduceMotion: boolean | null;
  hourglassClassName: string;
}) {
  const { progress, clock, flipping } = useSecondClock(enabled, reduceMotion);

  return (
    <>
      <Floating reduceMotion={reduceMotion} className={hourglassClassName}>
        <Hourglass progress={progress} flipping={flipping} />
      </Floating>
      <ClockLabel clock={clock} />
    </>
  );
}

/**
 * Banner for the top of /blogs: an hourglass whose sand is the current minute's seconds,
 * beside a quote about time that changes on every flip.
 */
export function HourglassHero() {
  const containerRef = useRef<HTMLElement>(null);
  const visible = useElementVisible(containerRef);
  const reduceMotion = useReducedMotion();
  const quoteIndex = useMinuteQuote(visible);

  return (
    <LazyMotion features={domAnimation} strict>
      <section
        ref={containerRef}
        aria-label="Quote of the minute"
        className="sketch flex items-center gap-5 px-5 py-2.5 sm:gap-8 sm:px-8"
      >
        <div className="flex shrink-0 flex-col items-center gap-1">
          <HourglassTimepiece
            enabled={visible}
            reduceMotion={reduceMotion}
            hourglassClassName="h-20 w-[3.4rem] sm:h-[5.5rem] sm:w-[3.75rem]"
          />
        </div>

        <div className="relative min-w-0 flex-1 pl-8 sm:pl-10">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 left-0 font-display text-6xl leading-none text-highlight-alt select-none"
          >
            “
          </span>
          <AnimatedQuote
            quoteIndex={quoteIndex}
            reduceMotion={reduceMotion}
            textClassName="text-2xl leading-snug"
          />
        </div>

        {/* Its own flex column, so it fills the empty right side without ever covering the quote. */}
        <div className="hidden h-20 w-30 shrink-0 -rotate-3 sm:block">
          <BookDoodle />
        </div>
      </section>
    </LazyMotion>
  );
}

/**
 * The same hourglass and quote on a small taped sticky note, for the side column of
 * other pages. The caller decides where it sits (and makes it sticky or fixed).
 */
/** Smaller type for longer quotes so every quote fits the note's fixed height. */
function noteQuoteSize(text: string) {
  if (text.length > 70) return "text-lg leading-snug text-balance";
  if (text.length > 45) return "text-xl leading-tight text-balance";
  return "text-2xl leading-tight text-balance";
}

export function HourglassNote() {
  const containerRef = useRef<HTMLElement>(null);
  const visible = useElementVisible(containerRef);
  const reduceMotion = useReducedMotion();
  const quoteIndex = useMinuteQuote(visible);

  return (
    <LazyMotion features={domAnimation} strict>
      <aside
        ref={containerRef}
        aria-label="Quote of the minute"
        // Fills the empty space under the photo; on phones the column stacks, so it is hidden there.
        className="sketch relative hidden h-68 w-52 -rotate-2 flex-col items-center gap-3 px-4 pt-6 pb-4 text-center [--sketch-bg:var(--note)] drop-shadow-[2px_3px_0_rgb(0_0_0/0.08)] md:flex"
      >
        {/* Tape */}
        <span
          aria-hidden="true"
          className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3 bg-white/55 shadow-sm dark:bg-white/15"
        />
        <div className="flex items-end gap-2">
          <HourglassTimepiece
            enabled={visible}
            reduceMotion={reduceMotion}
            hourglassClassName="h-20 w-[3.4rem]"
          />
        </div>
        {/* Fills the rest of the fixed-height note, so a longer or shorter quote never resizes it. */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
          <AnimatedQuote
            quoteIndex={quoteIndex}
            reduceMotion={reduceMotion}
            textClassName={noteQuoteSize}
            captionClassName="text-sm"
          />
        </div>
      </aside>
    </LazyMotion>
  );
}
