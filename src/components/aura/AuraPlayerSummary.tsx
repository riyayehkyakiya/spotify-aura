import { useEffect, useMemo, useRef, useState } from "react";
import type { SVGProps } from "react";
import { DualArcCurve, PhaseOrb } from "./AuraOrb";
import {
  ChevronDown,
  CloseIcon,
  DevicesIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  ShareIcon,
  ShuffleIcon,
  SlidersIcon,
  SparkIcon,
} from "./icons";
import { getEffectivePhaseTrack, getPhase, getPhaseLabels } from "./session";
import { computeDynamicSummaryMetrics } from "./storage";
import type {
  CoverStyle,
  LyricalDensity,
  PhaseOrbColors,
  PlaybackPace,
  RecalibrationRecord,
  SessionConfig,
} from "./types";

export type VibeNudge = "too_intense" | "no_vocals" | "lift_energy";

type ActiveSheet = "none" | "queue" | "why" | "sensing" | "menu";
type StageMode = "orb" | "artwork";

const LYRICAL_PILL: Record<
  LyricalDensity,
  { short: string; className: string; dot: string }
> = {
  none: {
    short: "Zero lyrics",
    className: "bg-[#1ED760]/12 text-[#6ee7b7] border-[#1ED760]/25",
    dot: "#1ED760",
  },
  low: {
    short: "Sparse",
    className: "bg-sky-400/12 text-sky-300 border-sky-400/25",
    dot: "#38bdf8",
  },
  medium: {
    short: "Moderate",
    className: "bg-amber-300/12 text-amber-200 border-amber-300/25",
    dot: "#fcd34d",
  },
  high: {
    short: "Familiar vocals",
    className: "bg-rose-300/12 text-rose-200 border-rose-300/25",
    dot: "#fda4af",
  },
};

const DENSITY_INLINE_LABEL: Record<LyricalDensity, string> = {
  none: "Zero lyrics",
  low: "Sparse vocals",
  medium: "Moderate vocals",
  high: "Familiar vocals",
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map(ch => ch + ch)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) return [42, 92, 86];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getLuminance([r, g, b]: [number, number, number]): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function mixRgb(
  base: [number, number, number],
  tint: [number, number, number],
  weight: number,
): string {
  const w = Math.max(0, Math.min(1, weight));
  const r = Math.round(base[0] * (1 - w) + tint[0] * w);
  const g = Math.round(base[1] * (1 - w) + tint[1] * w);
  const b = Math.round(base[2] * (1 - w) + tint[2] * w);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Builds rich, luminance-clamped Spotify Now Playing backdrop & tinted card colors
 * from the active Aura session glow hex so white text always reads crisply.
 */
function buildPlayerPalette(glowHex: string) {
  const rgb = parseHexRgb(glowHex);
  const lum = getLuminance(rgb);
  const topWeight = lum > 0.6 ? 0.34 : lum > 0.35 ? 0.48 : 0.6;
  const midWeight = topWeight * 0.44;
  const cardTopWeight = lum > 0.6 ? 0.35 : lum > 0.35 ? 0.47 : 0.58;
  const cardBotWeight = cardTopWeight * 0.72;

  const darkBase: [number, number, number] = [11, 12, 14];
  const cardBase: [number, number, number] = [18, 22, 28];

  return {
    backdrop: `radial-gradient(125% 58% at 50% 18%, ${mixRgb(darkBase, rgb, topWeight)} 0%, ${mixRgb(darkBase, rgb, midWeight)} 48%, #0b0b0c 84%, #09090a 100%)`,
    cardBg: `linear-gradient(158deg, ${mixRgb(cardBase, rgb, cardTopWeight)} 0%, ${mixRgb(cardBase, rgb, cardBotWeight)} 100%)`,
    accentWash: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.24)`,
  };
}

function formatTrackTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function computePhaseOrbColors(
  session: SessionConfig,
  isRecalibrated: boolean,
  energy: number,
): PhaseOrbColors {
  const glow = isRecalibrated ? session.recalibratedOrbGlow : session.orbGlow;
  const primary =
    energy >= 0.65 ? "#132227" : energy >= 0.35 ? "#0d1620" : "#080c16";
  return { primary, glow };
}

/* ---------- Self-contained crisp inline SVG icons ---------- */
function VolumeOnIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6" />
    </svg>
  );
}

function VolumeOffIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="m22 9-6 6" />
      <path d="m16 9 6 6" />
    </svg>
  );
}

function DotsVerticalIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" {...p}>
      <circle cx="12" cy="5.5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="18.5" r="1.8" />
    </svg>
  );
}

function ExpandDiagonalIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M14 4h6v6" />
      <path d="M20 4l-7 7" />
      <path d="M10 20H4v-6" />
      <path d="M4 20l7-7" />
    </svg>
  );
}

function ArrowDownIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

function BanIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m5.7 5.7 12.6 12.6" />
    </svg>
  );
}

function ArrowUpIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  );
}

function CheckIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function CheckCircleFilledIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" {...p}>
      <circle cx="12" cy="12" r="10.5" fill="#1ED760" />
      <path
        d="m7.7 12.3 2.8 2.9 5.9-6.2"
        stroke="#090909"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UndoIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M3 9h11a5 5 0 1 1 0 10h-3" />
      <path d="M7 5 3 9l4 4" />
    </svg>
  );
}

function ShieldCheckIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function BookmarkIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M6 4h12v16l-6-4-6 4V4Z" />
    </svg>
  );
}

function SpeedIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M12 14 16 8" />
      <path d="M4.6 18.4A9 9 0 1 1 19.4 18.4" />
    </svg>
  );
}

function WindIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </svg>
  );
}

/* ---------- Self-contained bespoke CoverStyle artwork card ---------- */
function CoverMotifGraphic({ style }: { style: CoverStyle }) {
  const { motif, accent, secondary } = style;
  return (
    <svg
      viewBox="0 0 200 200"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {motif === "rings" && (
        <g fill="none" strokeLinecap="round">
          <circle cx="100" cy="100" r="28" stroke={accent} strokeOpacity="0.55" strokeWidth="1.8" />
          <circle cx="100" cy="100" r="48" stroke={secondary} strokeOpacity="0.38" strokeWidth="1.4" />
          <circle cx="100" cy="100" r="70" stroke={accent} strokeOpacity="0.2" strokeWidth="1.2" />
          <circle cx="100" cy="100" r="9" fill={accent} fillOpacity="0.65" />
        </g>
      )}
      {motif === "waves" && (
        <g fill="none" strokeLinecap="round">
          {[68, 92, 116, 140].map((y, i) => (
            <path
              key={y}
              d={`M -10,${y} Q 45,${y - 22} 100,${y} T 210,${y}`}
              stroke={i % 2 === 0 ? accent : secondary}
              strokeOpacity={0.55 - i * 0.08}
              strokeWidth="2.2"
            />
          ))}
        </g>
      )}
      {motif === "horizon" && (
        <g>
          <circle cx="100" cy="96" r="34" fill={accent} fillOpacity="0.32" />
          <line x1="0" y1="112" x2="200" y2="112" stroke={accent} strokeOpacity="0.6" strokeWidth="2" />
          <line x1="22" y1="126" x2="178" y2="126" stroke={secondary} strokeOpacity="0.38" strokeWidth="1.5" />
          <line x1="48" y1="140" x2="152" y2="140" stroke={accent} strokeOpacity="0.25" strokeWidth="1.2" />
        </g>
      )}
      {motif === "orbit" && (
        <g fill="none">
          <ellipse cx="100" cy="100" rx="70" ry="26" transform="rotate(-24 100 100)" stroke={accent} strokeOpacity="0.52" strokeWidth="1.8" />
          <ellipse cx="100" cy="100" rx="58" ry="22" transform="rotate(32 100 100)" stroke={secondary} strokeOpacity="0.38" strokeWidth="1.4" />
          <circle cx="100" cy="100" r="14" fill={accent} fillOpacity="0.55" />
          <circle cx="152" cy="78" r="5" fill="#fff" fillOpacity="0.82" />
        </g>
      )}
      {motif === "bars" && (
        <g fill={accent}>
          {[32, 62, 92, 48, 80, 56, 36].map((h, i) => (
            <rect
              key={i}
              x={38 + i * 19}
              y={128 - h}
              width="10"
              height={h}
              rx="5"
              fill={i % 2 === 0 ? accent : secondary}
              fillOpacity={0.62}
            />
          ))}
        </g>
      )}
      {motif === "vinyl" && (
        <g fill="none">
          <circle cx="100" cy="100" r="68" fill="rgba(0,0,0,0.34)" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="54" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <circle cx="100" cy="100" r="40" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <circle cx="100" cy="100" r="22" fill={accent} fillOpacity="0.72" />
          <circle cx="100" cy="100" r="5" fill="#121212" />
        </g>
      )}
      {motif === "moon" && (
        <g>
          <circle cx="106" cy="92" r="42" fill={accent} fillOpacity="0.46" />
          <circle cx="122" cy="80" r="36" fill="rgba(0,0,0,0.45)" />
          <circle cx="58" cy="60" r="2.5" fill="#fff" fillOpacity="0.7" />
          <circle cx="72" cy="136" r="2" fill={secondary} fillOpacity="0.8" />
          <circle cx="148" cy="132" r="2.2" fill="#fff" fillOpacity="0.6" />
        </g>
      )}
      {motif === "prism" && (
        <g fill="none" strokeLinejoin="round">
          <polygon points="100,40 156,138 44,138" stroke={accent} strokeOpacity="0.62" strokeWidth="2" />
          <polygon points="100,64 136,128 64,128" fill={secondary} fillOpacity="0.24" stroke={secondary} strokeOpacity="0.45" strokeWidth="1.2" />
        </g>
      )}
      {motif === "grid" && (
        <g stroke={accent} strokeOpacity="0.26" strokeWidth="1.2">
          {[50, 84, 118, 152].map(v => (
            <line key={`v-${v}`} x1={v} y1="24" x2={v} y2="176" />
          ))}
          {[50, 84, 118, 152].map(h => (
            <line key={`h-${h}`} x1="24" y1={h} x2="176" y2={h} />
          ))}
        </g>
      )}
      {motif === "heart" && (
        <path
          d="M100 144s-42-25-42-56a23 23 0 0 1 42-13 23 23 0 0 1 42 13c0 31-42 56-42 56Z"
          fill={accent}
          fillOpacity="0.42"
          stroke={secondary}
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
      )}
      {motif === "mic" && (
        <g fill="none" stroke={accent} strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round">
          <rect x="84" y="48" width="32" height="58" rx="16" fill={secondary} fillOpacity="0.2" />
          <path d="M64 96a36 36 0 0 0 72 0" />
          <line x1="100" y1="132" x2="100" y2="156" />
        </g>
      )}
    </svg>
  );
}

function TrackArtworkCard({
  coverStyle,
  title,
  album,
  size = 188,
  compact = false,
}: {
  coverStyle: CoverStyle;
  title?: string;
  album?: string;
  size?: number;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${
        compact
          ? "rounded-[6px] shadow-[0_6px_16px_rgba(0,0,0,0.42)]"
          : "rounded-2xl border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.58)]"
      }`}
      style={{ width: size, height: size, background: coverStyle.background }}
    >
      <CoverMotifGraphic style={coverStyle} />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 25% 18%, rgba(255,255,255,0.16), transparent 55%), linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.58) 100%)",
        }}
      />
      {!compact && coverStyle.badge && (
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-sm border border-white/15 text-[9px] font-bold tracking-[0.14em] text-white/90">
          {coverStyle.badge}
        </span>
      )}
      {!compact && (title || album) && (
        <div className="absolute bottom-2.5 inset-x-3">
          {title && (
            <div className="text-[12.5px] font-bold text-white truncate drop-shadow">
              {title}
            </div>
          )}
          {album && (
            <div className="text-[10px] text-white/70 truncate">{album}</div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Scoped bottom sheet wrapper (absolute, NEVER fixed) ---------- */
function ScopedSheet({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/62 backdrop-blur-[2px] transition-opacity"
        aria-label={`Close ${title}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 max-h-[82%] flex flex-col rounded-t-3xl bg-[#181818] border-t border-white/[0.1] shadow-[0_-20px_50px_rgba(0,0,0,0.65)] animate-slide-up"
      >
        <div className="shrink-0 flex flex-col items-center pt-2.5 pb-2 px-4 border-b border-white/[0.07]">
          <div className="w-10 h-1 rounded-full bg-white/25 mb-2.5" />
          <div className="w-full flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[15.5px] font-bold tracking-[-0.015em] text-white truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11.5px] text-white/55 truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full grid place-items-center text-white/65 hover:text-white hover:bg-white/[0.08] shrink-0"
              aria-label="Dismiss sheet"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 pb-6">
          {children}
        </div>
      </div>
    </div>
  );
}

function MetricBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
      <div className="flex items-center justify-between text-[10.5px] mb-1.5">
        <span className="text-white/55 font-medium">{label}</span>
        <span className="text-white font-semibold tabular-nums">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.1] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#1ED760] transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const VIBE_NUDGES: Array<{
  id: VibeNudge;
  label: string;
  toast: string;
}> = [
  { id: "too_intense", label: "Softer", toast: "Softened tempo & energy ahead" },
  { id: "no_vocals", label: "Drop vocals", toast: "Dropped vocals in upcoming phases" },
  { id: "lift_energy", label: "More energy", toast: "Lifted energy gently without harsh spikes" },
];

function NudgeActionIcon({ id }: { id: VibeNudge }) {
  if (id === "too_intense") return <ArrowDownIcon width={11} height={11} className="shrink-0" />;
  if (id === "no_vocals") return <BanIcon width={11} height={11} className="shrink-0" />;
  return <ArrowUpIcon width={11} height={11} className="shrink-0" />;
}

export interface PlayerScreenProps {
  session: SessionConfig;
  phaseIndex: number;
  elapsedSec: number;
  isPlaying: boolean;
  isRecalibrated: boolean;
  activeRecalibration: RecalibrationRecord | null;
  skipPulseNotice?: string | null;
  isRecalibratingPulse?: boolean;
  muted: boolean;
  pace: PlaybackPace;
  isLiked: boolean;
  durationMin?: number;
  onMinimize: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onSelectPhase: (index: number) => void;
  onToggleLike: () => void;
  onToggleMute: () => void;
  onTogglePace: () => void;
  onVibeNudge: (nudge: VibeNudge) => void;
  onUndoRecalibration: () => void;
  onEndSession: () => void;
  onSaveToLibrary: () => void;
  isSavedToLibrary?: boolean;
}

export function PlayerScreen({
  session,
  phaseIndex,
  elapsedSec,
  isPlaying,
  isRecalibrated,
  activeRecalibration,
  skipPulseNotice = null,
  isRecalibratingPulse = false,
  muted,
  pace,
  isLiked,
  onMinimize,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onSelectPhase,
  onToggleLike,
  onToggleMute,
  onTogglePace,
  onVibeNudge,
  onUndoRecalibration,
  onEndSession,
  onSaveToLibrary,
  isSavedToLibrary = false,
}: PlayerScreenProps) {
  const [stageMode, setStageMode] = useState<StageMode>("orb");
  const [shuffleOn, setShuffleOn] = useState(false);
  const [repeatOn, setRepeatOn] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>("none");
  const [lastNudge, setLastNudge] = useState<VibeNudge | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const safePhaseIdx = Math.max(0, Math.min(3, phaseIndex));
  const phase = getPhase(session, safePhaseIdx);
  const effectiveTrack = getEffectivePhaseTrack(phase, isRecalibrated, safePhaseIdx);
  const phaseLabels = useMemo(() => getPhaseLabels(session), [session]);
  const isTrackAdapted = isRecalibrated && safePhaseIdx >= 2;

  const durationSec = Math.max(1, effectiveTrack.durationSec);
  const clampedElapsed = Math.max(0, Math.min(durationSec, elapsedSec));
  const trackProgressPct = (clampedElapsed / durationSec) * 100;
  const overallArcT = Math.max(
    0,
    Math.min(1, (safePhaseIdx + clampedElapsed / durationSec) / 4),
  );

  const activeGlowHex = isRecalibrated ? session.recalibratedOrbGlow : session.orbGlow;
  const palette = useMemo(() => buildPlayerPalette(activeGlowHex), [activeGlowHex]);

  const orbColors = useMemo(
    () => computePhaseOrbColors(session, isRecalibrated, effectiveTrack.energy),
    [session, isRecalibrated, effectiveTrack.energy],
  );
  const densityMeta = LYRICAL_PILL[effectiveTrack.lyricalDensity];
  const densityInlineLabel = DENSITY_INLINE_LABEL[effectiveTrack.lyricalDensity];
  const hasOverlayPopup = Boolean(isRecalibratingPulse || skipPulseNotice);
  const heroOrbSize = isRecalibrated ? 196 : 216;
  const heroArtSize = isRecalibrated ? 182 : 202;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastText(msg);
    if (typeof window !== "undefined") {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastText(null);
        toastTimerRef.current = null;
      }, 2100);
    }
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast("Session link copied");
  };

  const handleNudge = (nudge: VibeNudge) => {
    setLastNudge(nudge);
    onVibeNudge(nudge);
    const hit = VIBE_NUDGES.find(n => n.id === nudge);
    if (hit) showToast(hit.toast);
  };

  const handleUndo = () => {
    setLastNudge(null);
    onUndoRecalibration();
    showToast("Reverted to original session arc");
  };

  const adaptationDiffSummary = useMemo(() => {
    if (!isTrackAdapted) return null;
    if (phase.lyricalDensity !== "none" && effectiveTrack.lyricalDensity === "none") {
      return "Replaced vocal track with zero-lyric ambient texture";
    }
    if (effectiveTrack.bpm < phase.bpm) {
      return `Slowed pacing from ${phase.bpm} BPM down to ${effectiveTrack.bpm} BPM`;
    }
    return `Swapped to ${effectiveTrack.trackName} for smoother flow`;
  }, [isTrackAdapted, phase, effectiveTrack]);

  return (
    <div
      className="relative h-full w-full flex flex-col overflow-hidden text-white transition-[background] duration-700"
      style={{ background: palette.backdrop }}
    >
      {/* Subtle full-bleed cover tint wash when viewing Artwork mode */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[56%] pointer-events-none transition-opacity duration-500 ${
          stageMode === "artwork" ? "opacity-45" : "opacity-0"
        }`}
        style={{
          background: effectiveTrack.coverStyle.background,
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)",
        }}
      />

      {/* Symmetric 3-Column Spotify Header */}
      <div className="relative z-10 shrink-0 h-[48px] flex items-center gap-2 px-3 pt-1.5 pb-1">
        <div className="w-10 shrink-0 flex items-center justify-start">
          <button
            type="button"
            onClick={onMinimize}
            className="w-9 h-9 -ml-1 rounded-full grid place-items-center text-white/90 hover:bg-white/[0.1] active:scale-95 transition-all"
            aria-label="Minimize player"
          >
            <ChevronDown width={24} height={24} />
          </button>
        </div>

        <div className="flex-1 min-w-0 text-center">
          <div className="text-[11px] font-medium text-white/75 leading-tight">
            Playing from Aura
          </div>
          <div className="text-[13px] font-bold text-white truncate leading-tight mt-[1px]">
            {session.sessionName}
          </div>
        </div>

        <div className="w-10 shrink-0 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setActiveSheet("menu")}
            className="w-9 h-9 -mr-1 rounded-full grid place-items-center text-white/90 hover:bg-white/[0.1] active:scale-95 transition-all"
            aria-label="Session options"
          >
            <DotsVerticalIcon width={20} height={20} />
          </button>
        </div>
      </div>

      {/* Main Content Container (anchors lower controls & colored card inside 393×778, scrolls on shorter viewports) */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar">
        <div className="min-h-full flex flex-col px-4 pb-2.5">
          {/* Upper Hero Canvas: Tap Orb ↔ Artwork directly (no chunky toggle pill or scattered badges) */}
          <div className="relative flex-1 min-h-[192px] flex flex-col items-center justify-center py-1">
            <button
              type="button"
              onClick={() => setStageMode(m => (m === "orb" ? "artwork" : "orb"))}
              aria-label={
                stageMode === "orb"
                  ? "Show track artwork"
                  : "Show adaptive Aura orb"
              }
              className="relative group grid place-items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 transition-transform active:scale-[0.98]"
              style={{
                width: heroOrbSize,
                height: heroOrbSize,
              }}
            >
              {/* Soft emerald pulse ring when recalibrating */}
              {isRecalibratingPulse && (
                <span
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-[#1ED760]/60 shadow-[0_0_40px_rgba(30,215,96,0.45)] animate-ping pointer-events-none"
                  style={{ animationDuration: "1.6s" }}
                />
              )}

              {/* Crossfading Orb layer */}
              <div
                className={`absolute inset-0 grid place-items-center transition-all duration-500 ease-out ${
                  stageMode === "orb"
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-90 pointer-events-none"
                }`}
              >
                <PhaseOrb
                  colors={orbColors}
                  size={heroOrbSize}
                  intensity={isRecalibratingPulse ? 1.18 : isPlaying ? 1 : 0.76}
                  glowMultiplier={
                    isRecalibratingPulse
                      ? Math.max(1.25, effectiveTrack.orbOpacity * 1.3)
                      : effectiveTrack.orbOpacity * 1.12
                  }
                  breathing={isPlaying}
                  calm={session.id === "safe-grounding" || isRecalibrated}
                />
              </div>

              {/* Crossfading Artwork layer */}
              <div
                className={`absolute inset-0 grid place-items-center transition-all duration-500 ease-out ${
                  stageMode === "artwork"
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-95 pointer-events-none"
                }`}
              >
                <TrackArtworkCard
                  coverStyle={effectiveTrack.coverStyle}
                  title={effectiveTrack.trackName}
                  album={effectiveTrack.album}
                  size={heroArtSize}
                />
              </div>
            </button>

            {/* Understated tap hint — hidden whenever a live pulse popup appears */}
            <span
              className={`mt-0.5 text-[9.5px] font-medium text-white/30 tracking-[0.01em] pointer-events-none select-none transition-opacity duration-300 ${
                hasOverlayPopup ? "opacity-0" : "opacity-100"
              }`}
            >
              {stageMode === "orb" ? "Tap orb for artwork" : "Tap art for orb"}
            </span>

            {/* Floating Recalibrating Glass Overlay / Skip Pulse Pill (zero layout shift) */}
            {isRecalibratingPulse ? (
              <div
                role="status"
                aria-live="polite"
                className="absolute bottom-1 inset-x-0 flex justify-center pointer-events-none z-20 animate-fade-up"
              >
                <div className="w-full max-w-[336px] rounded-2xl bg-[#0c1a14]/88 backdrop-blur-xl border border-[#1ED760]/48 px-3.5 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.62),0_0_30px_rgba(30,215,96,0.22)] flex items-start gap-2.5">
                  <span className="mt-1 relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1ED760] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1ED760]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[12px] font-bold text-white leading-tight">
                      <SparkIcon width={12} height={12} className="text-[#1ED760] shrink-0" />
                      <span>Aura is recalibrating your arc…</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-white/80 line-clamp-2">
                      {activeRecalibration?.narration ??
                        "2 quick skips detected · softening upcoming phases"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              skipPulseNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute bottom-1.5 inset-x-0 flex justify-center pointer-events-none z-20 animate-fade-up"
                >
                  <div className="inline-flex items-center gap-2 rounded-full bg-black/68 backdrop-blur-md border border-white/18 px-3.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.52)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse shrink-0" />
                    <span className="text-[11px] font-semibold text-white/95 whitespace-nowrap">
                      {skipPulseNotice}
                    </span>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Authentic Spotify Track Row */}
          <div className="mt-1.5 flex items-center gap-3 shrink-0">
            <TrackArtworkCard
              coverStyle={effectiveTrack.coverStyle}
              size={44}
              compact
            />

            <div className="min-w-0 flex-1">
              <h1 className="text-[19px] font-bold tracking-[-0.02em] text-white truncate leading-[1.18]">
                {effectiveTrack.trackName}
              </h1>
              <div className="mt-0.5 flex items-center gap-1 min-w-0 text-[13.5px] text-white/75 leading-[1.24]">
                <span className="truncate">
                  {effectiveTrack.artist} · {densityInlineLabel}
                </span>
                {isTrackAdapted && (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1ED760]">
                    <span className="text-white/40">·</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1ED760]" />
                    Adapted
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleLike}
              className="w-8 h-8 rounded-full grid place-items-center shrink-0 transition-transform active:scale-90"
              aria-label={isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"}
              aria-pressed={isLiked}
            >
              {isLiked ? (
                <CheckCircleFilledIcon />
              ) : (
                <span className="w-[26px] h-[26px] rounded-full border-[1.8px] border-white/75 hover:border-white grid place-items-center text-white transition-colors">
                  <PlusIcon width={14} height={14} />
                </span>
              )}
            </button>
          </div>

          {/* Spotify Progress Bar (elapsed left, total duration right) */}
          <div className="mt-2.5 shrink-0">
            <div className="relative h-4 flex items-center group">
              <div className="w-full h-[3.5px] rounded-full bg-white/[0.22] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-colors ${
                    isScrubbing ? "bg-[#1ED760]" : "bg-white group-hover:bg-[#1ED760]"
                  }`}
                  style={{ width: `${trackProgressPct}%` }}
                />
              </div>
              <div
                className={`w-[11px] h-[11px] rounded-full shadow-[0_1px_4px_rgba(0,0,0,0.45)] absolute -translate-x-1/2 pointer-events-none transition-transform ${
                  isScrubbing
                    ? "scale-125 bg-[#1ED760]"
                    : "bg-white group-hover:scale-110"
                }`}
                style={{ left: `${trackProgressPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={durationSec}
                step={1}
                value={Math.round(clampedElapsed)}
                onChange={e => onSeek(Number(e.target.value))}
                onPointerDown={() => setIsScrubbing(true)}
                onPointerUp={() => setIsScrubbing(false)}
                onPointerCancel={() => setIsScrubbing(false)}
                onBlur={() => setIsScrubbing(false)}
                aria-label="Seek track position"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/70 tabular-nums leading-tight mt-0.5">
              <span>{formatTrackTime(clampedElapsed)}</span>
              <span>{formatTrackTime(durationSec)}</span>
            </div>
          </div>

          {/* Spotify 5-Button Transport Row */}
          <div className="mt-1 flex items-center justify-between px-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setShuffleOn(s => !s)}
              className={`relative p-2 transition-colors ${
                shuffleOn ? "text-[#1ED760]" : "text-white/80 hover:text-white"
              }`}
              aria-label="Toggle shuffle"
              aria-pressed={shuffleOn}
            >
              <ShuffleIcon width={20} height={20} />
              {shuffleOn && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1ED760]" />
              )}
            </button>

            <button
              type="button"
              onClick={onPrev}
              className="p-2 text-white hover:text-white active:scale-90 transition-transform"
              aria-label="Previous phase"
            >
              <PrevIcon width={28} height={28} />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="w-[58px] h-[58px] rounded-full bg-white text-[#0a0a0a] grid place-items-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:scale-[1.03] active:scale-95 transition-transform"
              aria-label={isPlaying ? "Pause session" : "Play session"}
            >
              {isPlaying ? (
                <PauseIcon width={26} height={26} />
              ) : (
                <PlayIcon width={26} height={26} className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              className="p-2 text-white hover:text-white active:scale-90 transition-transform"
              aria-label="Next track"
            >
              <NextIcon width={28} height={28} />
            </button>

            <button
              type="button"
              onClick={() => setRepeatOn(r => !r)}
              className={`relative p-2 transition-colors ${
                repeatOn ? "text-[#1ED760]" : "text-white/80 hover:text-white"
              }`}
              aria-label="Toggle repeat"
              aria-pressed={repeatOn}
            >
              <RepeatIcon width={20} height={20} />
              {repeatOn && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1ED760]" />
              )}
            </button>
          </div>

          {/* Spotify Utility Row (Devices left · Share + Queue right) */}
          <div className="mt-1 flex items-center justify-between px-1 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => showToast("This device")}
                className="p-1 -ml-1 text-white/75 hover:text-white active:scale-90 transition-all"
                aria-label="Connect to a device"
              >
                <DevicesIcon width={18} height={18} />
              </button>
              {pace === "demo" && (
                <button
                  type="button"
                  onClick={onTogglePace}
                  className="px-2 py-0.5 rounded-full bg-amber-400/14 border border-amber-300/30 text-[9.5px] font-semibold text-amber-200 tabular-nums hover:bg-amber-400/22 transition-colors"
                >
                  12× demo
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleShare}
                className="p-1 text-white/75 hover:text-white active:scale-90 transition-all"
                aria-label="Share session"
              >
                <ShareIcon width={18} height={18} />
              </button>
              <button
                type="button"
                onClick={() => setActiveSheet("queue")}
                className="p-1 -mr-1 text-white/80 hover:text-white active:scale-90 transition-all"
                aria-label="Open 4-phase queue"
              >
                <QueueIcon width={18} height={18} />
              </button>
            </div>
          </div>

          {/* Native Spotify Bottom Colored Aura Card (Lyrics preview slot) */}
          <div
            className="mt-2.5 shrink-0 rounded-2xl px-3.5 pt-2.5 pb-3 border border-white/[0.08] shadow-[0_12px_32px_rgba(0,0,0,0.34)] transition-colors duration-700"
            style={{ background: palette.cardBg }}
          >
            {/* Card Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <SparkIcon width={12} height={12} className="text-[#1ED760] shrink-0" />
                <span className="text-[13px] font-bold tracking-[-0.015em] text-white truncate">
                  Aura · Phase {safePhaseIdx + 1}/4 · {phase.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet("why")}
                className="w-7 h-7 rounded-full bg-black/22 hover:bg-black/38 active:scale-95 grid place-items-center text-white/90 shrink-0 transition-all"
                aria-label="Expand track and arc rationale"
              >
                <ExpandDiagonalIcon width={13} height={13} />
              </button>
            </div>

            {/* Interactive Slim DualArcCurve */}
            <div className="mt-1">
              <DualArcCurve
                t={overallArcT}
                arcPath={session.arcPath}
                recalibratedArcPath={session.recalibratedArcPath}
                isRecalibrated={isRecalibrated}
                phaseLabels={phaseLabels}
                activePhaseIndex={safePhaseIdx}
                onSelectPhase={onSelectPhase}
                slim
                showLegend={isRecalibrated}
              />
            </div>

            {/* 1-sentence plain-English AI narration */}
            <p className="mt-1 text-[11.5px] leading-[1.35] text-white/90 font-medium line-clamp-2">
              {effectiveTrack.orchestrationCopy}
            </p>

            {/* Compact recalibration bar inside the colored card */}
            {isRecalibrated && activeRecalibration && (
              <div
                role="status"
                className="mt-2 rounded-xl bg-black/26 border border-white/[0.09] px-2.5 py-1.5 flex items-center justify-between gap-2 animate-fade-up"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#1ED760] shrink-0 mt-1 animate-pulse" />
                  <p className="text-[10.5px] leading-snug text-white/92 font-medium line-clamp-2">
                    {activeRecalibration.narration}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveSheet("sensing")}
                    className="px-2 py-0.5 rounded-full bg-white/18 hover:bg-white/28 text-[10px] font-bold text-white transition-colors"
                  >
                    Why?
                  </button>
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/30 hover:bg-black/48 text-[10px] font-semibold text-white/85 transition-colors"
                    aria-label="Undo recalibration"
                  >
                    <UndoIcon width={10} height={10} />
                    <span>Undo</span>
                  </button>
                </div>
              </div>
            )}

            {/* Unmistakably Interactive User Steering Controls */}
            <div className="mt-2.5 pt-2 border-t border-white/[0.12]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/82">
                <SlidersIcon width={12} height={12} className="text-white/80 shrink-0" />
                <span>Want Aura to adjust?</span>
              </div>

              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                {VIBE_NUDGES.map(nudge => {
                  const active =
                    isRecalibrated &&
                    activeRecalibration?.triggerType === "nudge" &&
                    lastNudge === nudge.id;
                  return (
                    <button
                      key={nudge.id}
                      type="button"
                      onClick={() => handleNudge(nudge.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] whitespace-nowrap border transition-all active:scale-[0.96] cursor-pointer ${
                        active
                          ? "bg-[#1ED760] hover:bg-[#2be06c] border-[#1ED760] text-[#090909] font-bold shadow-[0_4px_14px_rgba(30,215,96,0.3)]"
                          : "bg-white/15 hover:bg-white/25 border-white/20 text-white font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
                      }`}
                    >
                      {active ? (
                        <CheckIcon width={11} height={11} className="shrink-0" />
                      ) : (
                        <NudgeActionIcon id={nudge.id} />
                      )}
                      <span>{nudge.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scoped non-blocking feedback toast */}
      {toastText && (
        <div className="absolute top-14 inset-x-6 z-30 flex justify-center pointer-events-none animate-fade-up">
          <div className="px-3.5 py-2 rounded-full bg-[#242424]/95 border border-white/15 shadow-xl text-[11.5px] font-medium text-white backdrop-blur-md">
            {toastText}
          </div>
        </div>
      )}

      {/* Sheet 1: Queue Drawer */}
      <ScopedSheet
        open={activeSheet === "queue"}
        title="4-Phase Arc Queue"
        subtitle={`${session.sessionName} · Tap any phase to jump`}
        onClose={() => setActiveSheet("none")}
      >
        <div className="space-y-2">
          {session.phases.map((p, idx) => {
            const trackForPhase = getEffectivePhaseTrack(p, isRecalibrated, idx);
            const adapted = isRecalibrated && idx >= 2;
            const current = idx === safePhaseIdx;
            const meta = LYRICAL_PILL[trackForPhase.lyricalDensity];
            return (
              <button
                key={`${p.name}-${idx}`}
                type="button"
                onClick={() => {
                  onSelectPhase(idx);
                  setActiveSheet("none");
                }}
                className={`w-full text-left rounded-xl p-2.5 border flex items-center gap-3 transition-colors ${
                  current
                    ? "bg-white/[0.09] border-[#1ED760]/40"
                    : "bg-white/[0.04] border-white/[0.07] hover:bg-white/[0.07]"
                }`}
              >
                <TrackArtworkCard
                  coverStyle={trackForPhase.coverStyle}
                  size={44}
                  compact
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                      P{idx + 1} · {p.name}
                    </span>
                    {adapted && (
                      <span className="px-1.5 py-[1px] rounded-full bg-[#1ED760]/18 text-[#6ee7b7] text-[9px] font-semibold">
                        Adapted
                      </span>
                    )}
                    {current && (
                      <span className="text-[9.5px] font-semibold text-[#1ED760]">
                        Playing
                      </span>
                    )}
                  </div>
                  <div className="text-[13px] font-semibold text-white truncate mt-0.5">
                    {trackForPhase.trackName}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-white/55 mt-0.5">
                    <span className="truncate">{trackForPhase.artist}</span>
                    <span className="shrink-0 tabular-nums">
                      · {formatTrackTime(trackForPhase.durationSec)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="text-[9.5px] font-semibold text-white/65 tabular-nums bg-black/30 px-1.5 py-0.5 rounded">
                      {trackForPhase.bpm} BPM
                    </span>
                    <span
                      className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full border ${meta.className}`}
                    >
                      {meta.short}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </ScopedSheet>

      {/* Sheet 2: Why This Track Drawer */}
      <ScopedSheet
        open={activeSheet === "why"}
        title="Why this track?"
        subtitle={`Phase ${safePhaseIdx + 1}: ${phase.name} · ${phase.goal}`}
        onClose={() => setActiveSheet("none")}
      >
        <div className="space-y-3.5">
          <div className="flex items-center gap-3">
            <TrackArtworkCard
              coverStyle={effectiveTrack.coverStyle}
              size={52}
              compact
            />
            <div className="min-w-0">
              <div className="text-[14.5px] font-bold text-white truncate">
                {effectiveTrack.trackName}
              </div>
              <div className="text-[12px] text-white/60 truncate">
                {effectiveTrack.artist} · {effectiveTrack.album}
              </div>
              <span
                className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${densityMeta.className}`}
              >
                {densityMeta.short}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 mb-1">
              Lyrical density decision
            </div>
            <p className="text-[12.5px] leading-relaxed text-white/85">
              {effectiveTrack.lyricalReason}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 mb-2">
              <span>Audio targets</span>
              <span className="text-white/75 tabular-nums">{effectiveTrack.bpm} BPM</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5 flex flex-col justify-between">
                <span className="text-[10.5px] text-white/55 font-medium">Tempo</span>
                <span className="text-[16px] font-bold text-white tabular-nums mt-0.5">
                  {effectiveTrack.bpm} <span className="text-[10.5px] font-medium text-white/50">BPM</span>
                </span>
              </div>
              <MetricBar label="Energy" value={effectiveTrack.energy} />
              <MetricBar label="Valence" value={effectiveTrack.valence} />
              <MetricBar label="Instrumental" value={effectiveTrack.instrumentalness} />
            </div>
          </div>

          {isTrackAdapted && adaptationDiffSummary && (
            <div className="rounded-xl bg-[#1ED760]/10 border border-[#1ED760]/28 p-3 space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6ee7b7]">
                Adaptation applied
              </div>
              <p className="text-[12.5px] font-medium text-white">
                {adaptationDiffSummary}
              </p>
              <p className="text-[11px] text-white/60">
                Original: {phase.trackName} ({phase.bpm} BPM · {LYRICAL_PILL[phase.lyricalDensity].short})
              </p>
            </div>
          )}
        </div>
      </ScopedSheet>

      {/* Sheet 3: Sensing Breakdown Sheet (opened via "Why?" on banner) */}
      <ScopedSheet
        open={activeSheet === "sensing"}
        title="Why Aura adjusted your arc"
        subtitle={activeRecalibration?.reason ?? "Mid-session listening signals"}
        onClose={() => setActiveSheet("none")}
      >
        {activeRecalibration ? (
          <div className="space-y-3.5">
            <div className="rounded-xl bg-black/25 border border-white/[0.08] p-2.5">
              <DualArcCurve
                t={overallArcT}
                arcPath={session.arcPath}
                recalibratedArcPath={session.recalibratedArcPath}
                isRecalibrated
                compact={false}
                showLegend
              />
            </div>

            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 mb-1.5">
                Signals observed
              </div>
              <ul className="space-y-1.5">
                {activeRecalibration.insights.map((item, i) => (
                  <li key={i} className="text-[12px] leading-snug text-white/82 flex gap-2">
                    <span className="text-[#6ee7b7] shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 mb-1.5">
                What changed
              </div>
              <ul className="space-y-1.5">
                {activeRecalibration.actions.map((item, i) => (
                  <li key={i} className="text-[12px] leading-snug text-white/85 flex gap-2">
                    <span className="text-[#1ED760] shrink-0">
                      <CheckIcon width={12} height={12} className="mt-0.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#1ED760]/8 border border-[#1ED760]/20 px-3 py-2 flex items-center gap-2 text-[11px] text-[#a7f3d0]">
              <ShieldCheckIcon width={15} height={15} className="shrink-0" />
              <span>Skip & dwell signals only — zero mic or biometrics</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleUndo();
                  setActiveSheet("none");
                }}
                className="py-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-[12.5px] font-semibold text-white/85 transition-colors"
              >
                Revert changes
              </button>
              <button
                type="button"
                onClick={() => setActiveSheet("none")}
                className="py-2.5 rounded-full bg-[#1ED760] hover:bg-[#2be06c] text-[#090909] text-[12.5px] font-bold transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[12.5px] text-white/65">
            No recalibrations are active right now.
          </p>
        )}
      </ScopedSheet>

      {/* Sheet 4: ... Menu Sheet */}
      <ScopedSheet
        open={activeSheet === "menu"}
        title="Session options"
        subtitle={session.sessionName}
        onClose={() => setActiveSheet("none")}
      >
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onSaveToLibrary();
              showToast(isSavedToLibrary ? "Already saved in Library" : "Saved to Library");
              setActiveSheet("none");
            }}
            className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white/[0.07] text-left transition-colors"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-medium text-white">
              <BookmarkIcon width={17} height={17} className="text-[#1ED760]" />
              {isSavedToLibrary ? "Saved to library" : "Save session to library"}
            </span>
            {isSavedToLibrary && <CheckIcon className="text-[#1ED760]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onTogglePace();
              showToast(
                pace === "demo" ? "Playback pace: Normal (1×)" : "Playback pace: Fast demo (12×)",
              );
            }}
            className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white/[0.07] text-left transition-colors"
          >
            <span className="flex items-center gap-3">
              <SpeedIcon width={17} height={17} className="text-sky-300" />
              <span className="flex flex-col">
                <span className="text-[13.5px] font-medium text-white">
                  Playback pace
                </span>
                <span className="text-[11px] text-white/50">
                  Switch between real-time and 12× demo progression
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border ${
                pace === "demo"
                  ? "bg-amber-400/15 border-amber-300/30 text-amber-200"
                  : "bg-white/[0.06] border-white/[0.12] text-white/75"
              }`}
            >
              {pace === "demo" ? "Fast 12×" : "Normal"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleMute();
              showToast(muted ? "Ambient audio preview on" : "Ambient audio preview off");
            }}
            className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white/[0.07] text-left transition-colors"
          >
            <span className="flex items-center gap-3">
              {muted ? (
                <VolumeOffIcon width={17} height={17} className="text-white/60" />
              ) : (
                <VolumeOnIcon width={17} height={17} className="text-[#1ED760]" />
              )}
              <span className="flex flex-col">
                <span className="text-[13.5px] font-medium text-white">
                  Preview ambient audio
                </span>
                <span className="text-[11px] text-white/50">
                  Optional Web Audio pad synced to BPM & mood
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border ${
                muted
                  ? "bg-white/[0.06] border-white/[0.12] text-white/65"
                  : "bg-[#1ED760]/16 border-[#1ED760]/30 text-[#6ee7b7]"
              }`}
            >
              {muted ? "Off" : "On"}
            </span>
          </button>

          <div className="pt-2 mt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setActiveSheet("none");
                onEndSession();
              }}
              className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-[13.5px] font-semibold text-white transition-colors"
            >
              End session & view summary
            </button>
          </div>
        </div>
      </ScopedSheet>
    </div>
  );
}

const CHECK_IN_OPTIONS = ["Calmer", "Focused", "Energized", "Still tense"] as const;
type CheckInMood = (typeof CHECK_IN_OPTIONS)[number];

export interface SummaryScreenProps {
  session: SessionConfig;
  durationMin: number;
  elapsedTotalSec?: number;
  adaptationsCount: number;
  isRecalibrated: boolean;
  earlySkips?: number;
  likesCount?: number;
  completedPhases?: number;
  isSaved: boolean;
  onSaveSession: (outcome: string) => void;
  onViewLibrary: () => void;
  onReplay: () => void;
  onGenerateSimilar: () => void;
  onExtendCooldown: () => void;
  onClose?: () => void;
}

export function SummaryScreen({
  session,
  durationMin,
  elapsedTotalSec,
  adaptationsCount,
  isRecalibrated,
  earlySkips = 0,
  likesCount = 0,
  completedPhases = 4,
  isSaved,
  onSaveSession,
  onViewLibrary,
  onReplay,
  onGenerateSimilar,
  onExtendCooldown,
  onClose,
}: SummaryScreenProps) {
  const [selectedMood, setSelectedMood] = useState<CheckInMood | null>(null);

  const summary = useMemo(
    () =>
      computeDynamicSummaryMetrics({
        session,
        durationMin,
        elapsedTotalSec,
        adaptationsCount,
        isRecalibrated,
        earlySkips,
        likesCount,
        completedPhases,
      }),
    [
      session,
      durationMin,
      elapsedTotalSec,
      adaptationsCount,
      isRecalibrated,
      earlySkips,
      likesCount,
      completedPhases,
    ],
  );

  const phaseLabels = useMemo(() => getPhaseLabels(session), [session]);
  const orbColors = useMemo(
    () => ({
      primary: "#0c141c",
      glow: isRecalibrated ? session.recalibratedOrbGlow : session.orbGlow,
    }),
    [isRecalibrated, session.orbGlow, session.recalibratedOrbGlow],
  );

  const reflectionText = isRecalibrated
    ? session.recalibratedReflection
    : session.reflection;

  const handleSave = () => {
    const outcome = selectedMood
      ? `Check-in: ${selectedMood} · ${reflectionText}`
      : reflectionText;
    onSaveSession(outcome);
  };

  return (
    <div
      className="relative h-full w-full flex flex-col overflow-hidden text-white"
      style={{ background: session.atmosphere.summary }}
    >
      {/* Top bar */}
      <div className="shrink-0 flex items-center justify-between px-4 pt-2 pb-1">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full grid place-items-center text-white/75 hover:bg-white/[0.08]"
            aria-label="Close summary"
          >
            <ChevronDown width={22} height={22} />
          </button>
        ) : (
          <span className="w-9" />
        )}

        <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.18em] text-[#6ee7b7] uppercase">
          <SparkIcon width={11} height={11} className="text-[#1ED760]" />
          <span>Session Complete</span>
        </div>

        <span className="w-9" />
      </div>

      {/* Scrollable Summary Body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-12">
        <div className="flex flex-col items-center text-center pt-0.5 pb-1">
          <PhaseOrb
            colors={orbColors}
            size={96}
            intensity={0.95}
            glowMultiplier={1.0}
            breathing
            calm
          />
          <h1 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em] text-white leading-tight">
            {session.sessionName}
          </h1>
          <div className="mt-1 flex items-center justify-center flex-wrap gap-2 text-[11px] text-white/60">
            <span className="tabular-nums">
              {summary.durationMin}m completed · {completedPhases} phases
            </span>
            {(isRecalibrated || summary.adaptationsCount > 0) && (
              <span className="px-2 py-0.5 rounded-full bg-[#1ED760]/14 border border-[#1ED760]/30 text-[10px] font-semibold text-[#6ee7b7] tabular-nums">
                Recalibrated ×{Math.max(1, summary.adaptationsCount)}
              </span>
            )}
          </div>
        </div>

        {/* 3 Dynamic KPI tiles */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {summary.metrics.map(metric => (
            <div
              key={metric.l}
              className="rounded-2xl bg-white/[0.05] border border-white/[0.09] px-2 py-2.5 text-center flex flex-col justify-between"
            >
              <span className="text-[9px] font-bold tracking-[0.11em] text-white/48 uppercase truncate">
                {metric.l}
              </span>
              <span className="mt-0.5 text-[20px] font-bold text-white tabular-nums tracking-[-0.02em]">
                {metric.v}
              </span>
              <span className="mt-0.5 text-[9.5px] text-white/50 leading-tight">
                {metric.t}
              </span>
            </div>
          ))}
        </div>

        {/* Completed DualArcCurve */}
        <div className="mt-2.5 rounded-2xl bg-black/22 border border-white/[0.08] px-2.5 pt-2 pb-1">
          <DualArcCurve
            t={1}
            arcPath={session.arcPath}
            recalibratedArcPath={session.recalibratedArcPath}
            isRecalibrated={isRecalibrated}
            phaseLabels={phaseLabels}
            activePhaseIndex={3}
          />
        </div>

        {/* Grounded Reflection */}
        <div className="mt-2.5 rounded-2xl bg-white/[0.05] border border-white/[0.09] p-3">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/48 mb-0.5">
            Session reflection
          </div>
          <p className="text-[12.5px] leading-[1.42] text-white/88">
            {reflectionText}
          </p>
        </div>

        {/* Adaptive Check-in */}
        <div className="mt-2.5 rounded-2xl bg-white/[0.045] border border-white/[0.08] p-3">
          <div className="text-[12px] font-semibold text-white mb-1.5">
            How do you feel now?
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CHECK_IN_OPTIONS.map(mood => {
              const active = selectedMood === mood;
              const isTense = mood === "Still tense";
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(mood)}
                  className={`py-1.5 px-3 rounded-xl text-[11.5px] font-semibold border transition-all ${
                    active
                      ? isTense
                        ? "bg-sky-300/18 border-sky-300/45 text-sky-100"
                        : "bg-[#1ED760]/18 border-[#1ED760]/45 text-[#6ee7b7]"
                      : "bg-white/[0.05] border-white/[0.08] text-white/75 hover:bg-white/[0.09]"
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>

          {selectedMood === "Still tense" && (
            <div className="mt-2.5 rounded-xl bg-[#10242e]/85 border border-sky-300/25 p-2.5 space-y-2 animate-fade-up">
              <p className="text-[11px] leading-snug text-white/78">
                No rush to feel shifted. Want ten quiet, zero-lyric minutes to keep settling?
              </p>
              <button
                type="button"
                onClick={onExtendCooldown}
                className="w-full py-2 rounded-full bg-[#6bb8c9]/22 hover:bg-[#6bb8c9]/32 border border-[#6bb8c9]/45 text-[#d9f3f8] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <WindIcon width={14} height={14} />
                <span>Extend with 10m gentle cooldown</span>
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-3 space-y-2">
          {isSaved ? (
            <button
              type="button"
              onClick={onViewLibrary}
              className="w-full py-3 rounded-full bg-[#1ED760]/16 hover:bg-[#1ED760]/24 border border-[#1ED760]/45 text-[#6ee7b7] text-[13.5px] font-bold tracking-[-0.01em] transition-all inline-flex items-center justify-center gap-2"
            >
              <CheckIcon width={15} height={15} />
              <span>Saved to Library · View →</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="w-full py-3 rounded-full bg-[#1ED760] hover:bg-[#2be06c] active:scale-[0.99] text-[#090909] text-[13.5px] font-bold tracking-[-0.01em] transition-all shadow-[0_8px_22px_rgba(30,215,96,0.24)]"
            >
              Save session
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[12px] font-semibold text-white transition-colors"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={onGenerateSimilar}
              className="py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[12px] font-semibold text-white transition-colors"
            >
              Generate similar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
