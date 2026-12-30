import { useId } from "react";
import { ARC_VIEWBOX, getBezierPoint } from "./session";
import type { PhaseOrbColors } from "./types";

export type AuraPalette = "focus" | "fatigue" | "calm" | "recovery" | "compose" | "energy";

const PALETTES: Record<
  AuraPalette,
  { core: string; mid: string; outer: string; halo: string; conic: string }
> = {
  // Deep focus — cool indigo / dark teal / subdued electric blue
  focus: {
    core: "oklch(0.78 0.12 220 / 0.92)",
    mid: "oklch(0.48 0.16 235 / 0.7)",
    outer: "oklch(0.22 0.09 255 / 0.55)",
    halo: "oklch(0.55 0.18 230 / 0.32)",
    conic:
      "conic-gradient(from 0deg, oklch(0.45 0.15 235), oklch(0.35 0.1 200), oklch(0.55 0.18 260), oklch(0.45 0.15 235))",
  },
  // Burnout / cognitive fatigue — muted amber, warm charcoal, soft bronze
  fatigue: {
    core: "oklch(0.8 0.07 72 / 0.88)",
    mid: "oklch(0.48 0.09 58 / 0.58)",
    outer: "oklch(0.24 0.05 45 / 0.5)",
    halo: "oklch(0.55 0.1 65 / 0.2)",
    conic:
      "conic-gradient(from 0deg, oklch(0.48 0.09 58), oklch(0.34 0.06 42), oklch(0.5 0.1 75), oklch(0.48 0.09 58))",
  },
  // Late-night calm — navy + lavender fog
  calm: {
    core: "oklch(0.86 0.06 285 / 0.92)",
    mid: "oklch(0.5 0.12 280 / 0.6)",
    outer: "oklch(0.2 0.06 270 / 0.55)",
    halo: "oklch(0.55 0.14 285 / 0.28)",
    conic:
      "conic-gradient(from 0deg, oklch(0.45 0.12 285), oklch(0.3 0.08 260), oklch(0.55 0.14 300), oklch(0.45 0.12 285))",
  },
  // Emotional recovery — muted rose, warm coral
  recovery: {
    core: "oklch(0.85 0.09 25 / 0.9)",
    mid: "oklch(0.55 0.14 20 / 0.6)",
    outer: "oklch(0.25 0.08 15 / 0.55)",
    halo: "oklch(0.6 0.16 20 / 0.28)",
    conic:
      "conic-gradient(from 0deg, oklch(0.5 0.14 20), oklch(0.4 0.1 10), oklch(0.55 0.15 35), oklch(0.5 0.14 20))",
  },
  // Composing — neutral teal/indigo Aura signature (subtle, brand)
  compose: {
    core: "oklch(0.82 0.1 180 / 0.9)",
    mid: "oklch(0.5 0.13 210 / 0.6)",
    outer: "oklch(0.22 0.08 250 / 0.55)",
    halo: "oklch(0.55 0.16 200 / 0.28)",
    conic:
      "conic-gradient(from 0deg, oklch(0.5 0.14 200), oklch(0.4 0.1 240), oklch(0.55 0.15 170), oklch(0.5 0.14 200))",
  },
  energy: {
    core: "oklch(0.84 0.11 165 / 0.88)",
    mid: "oklch(0.52 0.14 175 / 0.62)",
    outer: "oklch(0.24 0.08 200 / 0.5)",
    halo: "oklch(0.58 0.15 170 / 0.22)",
    conic:
      "conic-gradient(from 0deg, oklch(0.5 0.14 165), oklch(0.42 0.1 200), oklch(0.55 0.15 150), oklch(0.5 0.14 165))",
  },
};

export function AuraOrb({
  size = 280,
  intensity = 1,
  palette = "focus",
}: {
  size?: number;
  intensity?: number;
  palette?: AuraPalette;
}) {
  const p = PALETTES[palette];
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* ambient halo */}
      <div
        className="absolute inset-0 rounded-full blur-3xl animate-orb-breathe"
        style={{ background: p.halo, opacity: 0.42 * intensity }}
      />
      <div
        className="absolute inset-6 rounded-full animate-aura-rotate"
        style={{ background: p.conic, filter: "blur(24px)", opacity: 0.4 * intensity }}
      />
      <div
        className="absolute inset-12 rounded-full animate-orb-breathe"
        style={{
          background: `radial-gradient(circle at 36% 30%, ${p.core}, ${p.mid} 55%, ${p.outer} 88%)`,
          boxShadow: `inset 0 0 60px oklch(1 0 0 / 0.06), 0 0 50px ${p.halo}`,
          animationDelay: "0.6s",
        }}
      />
      {/* specular highlight */}
      <div
        className="absolute inset-14 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 40% 30% at 35% 25%, oklch(1 0 0 / 0.18), transparent 70%)",
        }}
      />
    </div>
  );
}

export interface PhaseOrbProps {
  colors: PhaseOrbColors;
  size?: number;
  intensity?: number;
  glowMultiplier?: number;
  breathing?: boolean;
  calm?: boolean;
  className?: string;
}

/**
 * Multi-layered adaptive Aura orb with smooth CSS color transitions across
 * session phases, recalibration, and calm grounding states.
 */
export function PhaseOrb({
  colors,
  size = 240,
  intensity = 1,
  glowMultiplier = 1,
  breathing = true,
  calm = false,
  className = "",
}: PhaseOrbProps) {
  const outerInset = Math.round(size * 0.08);
  const coreInset = Math.round(size * 0.15);
  const rimInset = Math.round(size * 0.15);
  const haloOpacity = Math.max(0.18, Math.min(0.85, (calm ? 0.34 : 0.44) * intensity * glowMultiplier));
  const sheenOpacity = Math.max(0.14, Math.min(0.65, (calm ? 0.24 : 0.42) * intensity));
  const breatheDuration = calm ? "7.2s" : "5.2s";
  const rotateDuration = calm ? "38s" : "24s";

  return (
    <div
      className={`relative grid place-items-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Layer 1: wide ambient halo */}
      <div
        className={`absolute inset-0 rounded-full blur-3xl transition-all duration-1000 ease-out ${
          breathing ? "animate-orb-breathe" : ""
        }`}
        style={{
          background: `radial-gradient(circle, ${colors.glow} 0%, transparent 72%)`,
          opacity: haloOpacity,
          animationDuration: breatheDuration,
        }}
      />

      {/* Layer 2: drifting conic atmospheric sheen */}
      <div
        className={`absolute rounded-full transition-all duration-1000 ease-out ${
          breathing ? "animate-aura-rotate" : ""
        }`}
        style={{
          inset: outerInset,
          background: `conic-gradient(from 0deg, ${colors.glow}cc, transparent 32%, ${colors.primary}dd 55%, ${colors.glow}88 78%, transparent 100%)`,
          filter: `blur(${Math.max(12, Math.round(size * 0.1))}px)`,
          opacity: sheenOpacity,
          animationDuration: rotateDuration,
        }}
      />

      {/* Layer 3: translucent orbital ring */}
      <div
        className="absolute rounded-full pointer-events-none transition-all duration-1000 ease-out"
        style={{
          inset: Math.round(size * 0.1),
          border: `1px solid color-mix(in srgb, ${colors.glow} ${calm ? "22%" : "30%"}, transparent)`,
          opacity: breathing ? 0.65 : 0.4,
        }}
      />

      {/* Layer 4: primary sphere body */}
      <div
        className={`absolute rounded-full transition-all duration-1000 ease-out ${
          breathing ? "animate-orb-breathe" : ""
        }`}
        style={{
          inset: coreInset,
          background: `radial-gradient(circle at 34% 28%, ${colors.glow}f0 0%, color-mix(in srgb, ${colors.glow} 58%, ${colors.primary}) 44%, ${colors.primary} 88%)`,
          boxShadow: `inset 0 0 ${Math.round(size * 0.22)}px rgba(255,255,255,0.12), inset 0 -${Math.round(size * 0.08)}px ${Math.round(size * 0.16)}px rgba(0,0,0,0.45), 0 0 ${Math.round(size * 0.26)}px color-mix(in srgb, ${colors.glow} 48%, transparent)`,
          animationDelay: "0.45s",
          animationDuration: breatheDuration,
        }}
      />

      {/* Layer 5: secondary internal drifting mist */}
      <div
        className="absolute rounded-full pointer-events-none overflow-hidden transition-all duration-1000 ease-out"
        style={{ inset: coreInset }}
      >
        <div
          className={`absolute -inset-[25%] rounded-full ${breathing ? "animate-aura-rotate" : ""}`}
          style={{
            background: `radial-gradient(ellipse 46% 36% at 68% 72%, color-mix(in srgb, ${colors.glow} 55%, white 10%), transparent 68%)`,
            opacity: calm ? 0.28 : 0.42,
            animationDuration: calm ? "44s" : "20s",
            animationDirection: "reverse",
          }}
        />
      </div>

      {/* Layer 6: crisp specular glass highlight & rim */}
      <div
        className="absolute rounded-full pointer-events-none transition-all duration-1000 ease-out"
        style={{
          inset: rimInset,
          background:
            "radial-gradient(ellipse 44% 30% at 34% 22%, rgba(255,255,255,0.28), rgba(255,255,255,0.06) 45%, transparent 72%)",
          boxShadow: "inset 0 1px 1px rgba(255,255,255,0.22)",
        }}
      />

      {/* Soft inner atmospheric bloom for calm states (no hard center dot) */}
      {calm && (
        <div
          className={`absolute rounded-full pointer-events-none blur-xl transition-all duration-1000 ${
            breathing ? "animate-aura-pulse" : ""
          }`}
          style={{
            inset: Math.round(size * 0.28),
            background: `radial-gradient(circle, color-mix(in srgb, ${colors.glow} 55%, white 18%) 0%, transparent 72%)`,
            opacity: 0.42,
            animationDuration: "6.4s",
          }}
        />
      )}
    </div>
  );
}

const PHASE_MARKER_TS = [0.08, 0.36, 0.64, 0.92] as const;

export interface DualArcCurveProps {
  t: number;
  arcPath: string;
  recalibratedArcPath?: string;
  isRecalibrated?: boolean;
  phaseLabels?: [string, string, string, string] | string[];
  activePhaseIndex?: number;
  onSelectPhase?: (index: number) => void;
  compact?: boolean;
  /** Compact height with clickable phase labels for the Spotify bottom Aura card. */
  slim?: boolean;
  className?: string;
  /** Optional 0..1 line-draw progress used during session composition. */
  drawProgress?: number;
  showLegend?: boolean;
}

/**
 * Interactive dual-arc emotional trajectory curve.
 * When recalibrated, renders the original planned arc as a faint dashed
 * reference and the recalibrated path as the glowing active solid curve.
 */
export function DualArcCurve({
  t,
  arcPath,
  recalibratedArcPath,
  isRecalibrated = false,
  phaseLabels,
  activePhaseIndex,
  onSelectPhase,
  compact = false,
  slim = false,
  className = "",
  drawProgress,
  showLegend,
}: DualArcCurveProps) {
  const id = useId().replace(/:/g, "");
  const clampedT = Math.max(0, Math.min(1, t));
  const hasRecalibration = Boolean(isRecalibrated && recalibratedArcPath);
  const activeArc = hasRecalibration ? (recalibratedArcPath as string) : arcPath;
  const playhead = getBezierPoint(activeArc, clampedT);
  const startPt = getBezierPoint(activeArc, 0);
  const endPt = getBezierPoint(activeArc, 1);
  const fillPath = `${activeArc} L ${endPt.x.toFixed(1)},80 L ${startPt.x.toFixed(1)},80 Z`;

  const resolvedActiveIdx =
    typeof activePhaseIndex === "number"
      ? Math.max(0, Math.min(3, activePhaseIndex))
      : Math.min(3, Math.floor(clampedT * 4));

  const clampedDraw =
    typeof drawProgress === "number" ? Math.max(0, Math.min(1, drawProgress)) : 1;

  const shouldShowLegend = showLegend ?? (hasRecalibration && !compact);

  return (
    <div className={`w-full ${className}`}>
      {shouldShowLegend && (
        <div
          className={`flex items-center justify-between px-0.5 font-medium tracking-wide ${
            slim ? "mb-0.5 text-[9.5px]" : "mb-1 px-1 text-[10px]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-[#1ED760]">
            <span className="w-2.5 h-[2px] rounded-full bg-[#1ED760]" />
            Recalibrated arc
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/55">
            <span className="w-3 border-t border-dashed border-white/50" />
            Original plan
          </span>
        </div>
      )}

      <svg
        viewBox={ARC_VIEWBOX}
        className={`w-full overflow-visible ${
          compact ? "h-12" : slim ? "h-[50px]" : "h-[74px]"
        }`}
        role="img"
        aria-label={hasRecalibration ? "Recalibrated emotional energy arc" : "Emotional energy arc"}
      >
        <defs>
          <linearGradient id={`${id}-stroke`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={hasRecalibration ? "#4ecdc4" : "#64b5f6"} />
            <stop offset="52%" stopColor={hasRecalibration ? "#1ed760" : "#34d399"} />
            <stop offset="100%" stopColor={hasRecalibration ? "#a7f3d0" : "#a78bfa"} />
          </linearGradient>
          <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop
              offset="0%"
              stopColor={hasRecalibration ? "rgba(30, 215, 96, 0.24)" : "rgba(52, 211, 153, 0.20)"}
            />
            <stop
              offset="65%"
              stopColor={hasRecalibration ? "rgba(78, 205, 196, 0.08)" : "rgba(100, 181, 246, 0.08)"}
            />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
          </linearGradient>
          <filter id={`${id}-glow`} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation={hasRecalibration ? "2.6" : "1.8"} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal reference lines */}
        {[20, 42, 64].map(y => (
          <line
            key={y}
            x1="10"
            x2="390"
            y1={y}
            y2={y}
            stroke="rgba(255,255,255,0.045)"
            strokeWidth="1"
          />
        ))}

        {/* Original dashed curve when recalibrated */}
        {hasRecalibration && (
          <path
            d={arcPath}
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth={compact ? "1.2" : "1.35"}
            strokeDasharray="4 4"
            strokeLinecap="round"
            className="transition-opacity duration-700 ease-out"
          />
        )}

        {/* Active curve fill */}
        <path
          d={fillPath}
          fill={`url(#${id}-fill)`}
          opacity={drawProgress !== undefined ? clampedDraw : 1}
          className="transition-all duration-700 ease-out"
        />

        {/* Active glowing solid curve */}
        <path
          d={activeArc}
          stroke={`url(#${id}-stroke)`}
          strokeWidth={compact ? "2" : hasRecalibration ? "2.6" : "2.15"}
          fill="none"
          strokeLinecap="round"
          filter={`url(#${id}-glow)`}
          pathLength={drawProgress !== undefined ? 1 : undefined}
          strokeDasharray={drawProgress !== undefined ? 1 : undefined}
          strokeDashoffset={drawProgress !== undefined ? 1 - clampedDraw : undefined}
          className="transition-all duration-500 ease-out"
        />

        {/* 4 phase marker dots along the active curve */}
        {PHASE_MARKER_TS.map((markerT, idx) => {
          const pt = getBezierPoint(activeArc, markerT);
          const isCurrent = idx === resolvedActiveIdx;
          const isDone = idx < resolvedActiveIdx || clampedT >= markerT;
          const visible = drawProgress === undefined || clampedDraw >= markerT - 0.08;
          const interactive = Boolean(onSelectPhase);

          return (
            <g
              key={idx}
              style={{
                opacity: visible ? 1 : 0,
                transition: "opacity 320ms ease-out",
                cursor: interactive ? "pointer" : "default",
              }}
              onClick={interactive ? () => onSelectPhase?.(idx) : undefined}
            >
              {interactive && <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />}
              {isCurrent && !compact && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={slim ? "6" : "7.5"}
                  fill={hasRecalibration ? "rgba(30,215,96,0.22)" : "rgba(255,255,255,0.18)"}
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={compact ? 2.4 : isCurrent ? (slim ? 3.2 : 3.5) : 2.6}
                fill={
                  isCurrent
                    ? "#ffffff"
                    : isDone
                      ? hasRecalibration
                        ? "#1ED760"
                        : "#93e4c1"
                      : "#181818"
                }
                stroke={
                  isCurrent || isDone
                    ? "rgba(255,255,255,0.6)"
                    : "rgba(255,255,255,0.4)"
                }
                strokeWidth="1.2"
                className="transition-all duration-500 ease-out"
              />
            </g>
          );
        })}

        {/* Animated playhead glow dot */}
        {(drawProgress === undefined || clampedDraw > 0.05) && (
          <g
            style={{
              transform: `translate(${playhead.x}px, ${playhead.y}px)`,
              transition: "transform 180ms linear",
            }}
          >
            <circle
              r={compact ? 5.5 : slim ? 6.8 : 8}
              fill={hasRecalibration ? "rgba(30, 215, 96, 0.3)" : "rgba(255, 255, 255, 0.24)"}
            />
            <circle
              r={compact ? 3.2 : slim ? 3.8 : 4.2}
              fill="#ffffff"
              style={{
                filter: hasRecalibration
                  ? "drop-shadow(0 0 6px rgba(30,215,96,0.95))"
                  : "drop-shadow(0 0 6px rgba(255,255,255,0.85))",
              }}
            />
          </g>
        )}
      </svg>

      {/* Interactive phase labels */}
      {phaseLabels && phaseLabels.length > 0 && !compact && (
        <div className={`grid grid-cols-4 gap-1 px-0.5 ${slim ? "mt-0" : "mt-0.5"}`}>
          {phaseLabels.slice(0, 4).map((label, idx) => {
            const isCurrent = idx === resolvedActiveIdx;
            const isAdaptedPhase = hasRecalibration && idx >= 2;
            const Tag = onSelectPhase ? "button" : "div";

            return (
              <Tag
                key={`${label}-${idx}`}
                {...(onSelectPhase
                  ? {
                      type: "button" as const,
                      onClick: () => onSelectPhase(idx),
                      "aria-current": isCurrent ? ("step" as const) : undefined,
                    }
                  : {})}
                className={`flex flex-col items-center rounded-md text-center transition-colors duration-200 ${
                  slim ? "py-0.5 px-0.5" : "py-1 px-1"
                } ${
                  onSelectPhase
                    ? "hover:bg-white/[0.08] active:bg-white/[0.14] cursor-pointer"
                    : ""
                }`}
              >
                <span
                  className={`leading-tight truncate max-w-full tracking-[-0.01em] ${
                    slim ? "text-[10px]" : "text-[10.5px]"
                  } ${
                    isCurrent
                      ? "text-white font-semibold"
                      : idx < resolvedActiveIdx
                        ? "text-white/75 font-medium"
                        : slim
                          ? "text-white/55 font-medium"
                          : "text-white/40 font-medium"
                  }`}
                >
                  {label}
                </span>
                {isAdaptedPhase && (
                  <span
                    className={`font-semibold uppercase tracking-wider text-[#1ED760] ${
                      slim ? "text-[7.5px] leading-none mt-[2px]" : "mt-0.5 text-[8.5px]"
                    }`}
                  >
                    adapted
                  </span>
                )}
              </Tag>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Waveform({ bars = 32, className = "" }: { bars?: number; className?: string }) {
  return (
    <div className={`flex items-end gap-[3px] h-10 ${className}`}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-primary animate-wave"
          style={{
            height: `${30 + ((i * 37) % 70)}%`,
            animationDelay: `${(i * 73) % 900}ms`,
            animationDuration: `${900 + ((i * 53) % 700)}ms`,
            opacity: 0.55 + (i % 5) * 0.09,
          }}
        />
      ))}
    </div>
  );
}

export function EnergyCurve({
  progress = 0.35,
  className = "",
  soft = false,
}: {
  progress?: number;
  className?: string;
  soft?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const path =
    "M0,64 C32,62 58,50 86,42 C114,34 138,22 166,22 C194,22 214,36 238,42 C262,48 286,54 320,48";
  const fill = `${path} L320,80 L0,80 Z`;
  const x = Math.max(0, Math.min(1, progress)) * 320;
  const markerY = soft ? 38 : 36;
  return (
    <svg viewBox="0 0 320 80" className={`w-full h-20 ${className}`}>
      <defs>
        <linearGradient id={`${id}-stroke`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="oklch(0.68 0.08 220)" />
          <stop offset="55%" stopColor="oklch(0.75 0.12 165)" />
          <stop offset="100%" stopColor="oklch(0.62 0.1 280)" />
        </linearGradient>
        <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.12 175 / 0.22)" />
          <stop offset="55%" stopColor="oklch(0.65 0.1 220 / 0.12)" />
          <stop offset="100%" stopColor="oklch(0.72 0.12 175 / 0)" />
        </linearGradient>
      </defs>
      {[24, 44, 64].map(y => (
        <line
          key={y}
          x1="0"
          x2="320"
          y1={y}
          y2={y}
          stroke="oklch(1 0 0 / 0.03)"
          strokeWidth="1"
        />
      ))}
      <path d={fill} fill={`url(#${id}-fill)`} className="transition-all duration-700 ease-out" />
      <path
        d={path}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.75"
        fill="none"
        strokeLinecap="round"
        className="transition-all duration-700 ease-out"
      />
      <line
        x1={x}
        x2={x}
        y1="8"
        y2="72"
        stroke="oklch(1 0 0 / 0.12)"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <circle
        cx={x}
        cy={markerY}
        r="3"
        fill="oklch(0.95 0 0 / 0.9)"
        className="transition-all duration-500 ease-out"
      />
    </svg>
  );
}