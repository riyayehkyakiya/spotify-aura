import { useEffect, useMemo, useRef, useState } from "react";
import type { SVGProps } from "react";
import { DualArcCurve, PhaseOrb } from "./AuraOrb";
import {
  ChevronDown,
  CloseIcon,
  Dots,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PrevIcon,
  ShuffleIcon,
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

function getDensityContextLabel(
  density: LyricalDensity,
  sessionIntent: string,
  phaseGoal: string,
): string {
  const intent = sessionIntent.toLowerCase();
  if (density === "none") {
    if (intent.includes("focus")) return "Zero lyrics · Protecting focus";
    if (intent.includes("night") || intent.includes("sleep") || intent.includes("calm")) {
      return "Zero lyrics · Quiet rest bed";
    }
    if (intent.includes("ground")) return "Zero lyrics · Steady breathing";
    return `Zero lyrics · ${phaseGoal}`;
  }
  if (density === "low") {
    return "Sparse · Gentle melodic texture";
  }
  if (density === "medium") {
    return "Moderate · Balanced lyrical warmth";
  }
  if (intent.includes("energy") || intent.includes("lift")) {
    return "Familiar vocals · Momentum boost";
  }
  return "Familiar vocals · Emotional release";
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

function InfoIcon(p: SVGProps<SVGSVGElement>) {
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
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 11v5" />
      <path d="M12 7.5h.01" />
    </svg>
  );
}

function QueueIcon(p: SVGProps<SVGSVGElement>) {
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
      <path d="M4 6h16" />
      <path d="M4 12h10" />
      <path d="M4 18h10" />
      <path d="m17 15 4 2.5-4 2.5v-5Z" />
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
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" {...p}>
      <circle cx="12" cy="12" r="10" fill="#1ED760" />
      <path
        d="m8 12.2 2.7 2.8 5.6-6"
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
      className={`relative shrink-0 overflow-hidden border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ${
        compact ? "rounded-lg" : "rounded-2xl"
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

const VIBE_NUDGES: Array<{ id: VibeNudge; label: string; toast: string }> = [
  { id: "too_intense", label: "Too intense", toast: "Softened tempo & energy ahead" },
  { id: "no_vocals", label: "No vocals", toast: "Switched upcoming arc to zero-lyric beds" },
  { id: "lift_energy", label: "Lift energy", toast: "Lifted pacing gently without harsh spikes" },
];

export interface PlayerScreenProps {
  session: SessionConfig;
  phaseIndex: number;
  elapsedSec: number;
  isPlaying: boolean;
  isRecalibrated: boolean;
  activeRecalibration: RecalibrationRecord | null;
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
  const remainingSec = Math.max(0, durationSec - clampedElapsed);
  const trackProgressPct = (clampedElapsed / durationSec) * 100;
  const overallArcT = Math.max(
    0,
    Math.min(1, (safePhaseIdx + clampedElapsed / durationSec) / 4),
  );

  const orbColors = useMemo(
    () => computePhaseOrbColors(session, isRecalibrated, effectiveTrack.energy),
    [session, isRecalibrated, effectiveTrack.energy],
  );
  const densityPill = getDensityContextLabel(
    effectiveTrack.lyricalDensity,
    session.intent,
    phase.goal,
  );
  const densityMeta = LYRICAL_PILL[effectiveTrack.lyricalDensity];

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
      }, 2200);
    }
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
      className="relative h-full w-full flex flex-col overflow-hidden text-white"
      style={{ background: session.atmosphere.player }}
    >
      {/* Top Bar */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 pt-2 pb-1">
        <button
          type="button"
          onClick={onMinimize}
          className="w-9 h-9 rounded-full grid place-items-center text-white/85 hover:bg-white/[0.08] shrink-0"
          aria-label="Minimize player"
        >
          <ChevronDown width={22} height={22} />
        </button>

        <div className="flex-1 min-w-0 text-center px-1">
          <div className="text-[9.5px] font-bold tracking-[0.16em] text-white/60 uppercase">
            Playing from Aura
          </div>
          <div className="text-[12px] font-semibold text-white truncate">
            {session.sessionName}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
              muted
                ? "bg-white/[0.07] border-white/[0.12] text-white/65 hover:text-white"
                : "bg-[#1ED760]/16 border-[#1ED760]/35 text-[#6ee7b7]"
            }`}
            aria-label={muted ? "Unmute Aura soundscape" : "Mute Aura soundscape"}
          >
            {muted ? <VolumeOffIcon width={12} height={12} /> : <VolumeOnIcon width={12} height={12} />}
            <span>{muted ? "Muted" : "Audio on"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet("menu")}
            className="w-8 h-8 rounded-full grid place-items-center text-white/80 hover:bg-white/[0.08]"
            aria-label="Session options"
          >
            <Dots width={18} height={18} />
          </button>
        </div>
      </div>

      {/* Main Scrollable Player Content */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-10 flex flex-col">
        {/* Stage toggle pill + Orb / Artwork */}
        <div className="flex flex-col items-center pt-0.5 pb-1">
          <div className="inline-flex p-0.5 rounded-full bg-black/35 border border-white/[0.1] mb-1">
            {(["orb", "artwork"] as StageMode[]).map(mode => {
              const active = stageMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setStageMode(mode)}
                  className={`px-3 py-0.5 rounded-full text-[10.5px] font-semibold transition-all ${
                    active
                      ? "bg-white/16 text-white shadow-sm"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  {mode === "orb" ? "Orb" : "Artwork"}
                </button>
              );
            })}
          </div>

          <div className="h-[156px] flex items-center justify-center">
            {stageMode === "orb" ? (
              <PhaseOrb
                colors={orbColors}
                size={156}
                intensity={isPlaying ? 1 : 0.72}
                glowMultiplier={effectiveTrack.orbOpacity * 1.1}
                breathing={isPlaying}
                calm={session.id === "safe-grounding" || isRecalibrated}
              />
            ) : (
              <TrackArtworkCard
                coverStyle={effectiveTrack.coverStyle}
                title={effectiveTrack.trackName}
                album={effectiveTrack.album}
                size={148}
              />
            )}
          </div>

          {/* Lyrical Density Pill directly under stage */}
          <span
            className={`mt-0.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${densityMeta.className}`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: densityMeta.dot }}
            />
            {densityPill}
          </span>
        </div>

        {/* Track info + Like button */}
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-[18px] font-bold tracking-[-0.02em] text-white truncate leading-tight">
              {effectiveTrack.trackName}
            </h1>
            <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
              <span className="text-[12.5px] text-white/65 truncate">
                {effectiveTrack.artist}
              </span>
              <span className="shrink-0 px-1.5 py-[1px] rounded bg-white/[0.08] text-[9.5px] font-semibold text-white/70 tabular-nums">
                {effectiveTrack.bpm} BPM
              </span>
              {isTrackAdapted && (
                <span className="shrink-0 px-1.5 py-[1px] rounded bg-[#1ED760]/16 text-[9.5px] font-semibold text-[#6ee7b7]">
                  Adapted
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLike}
            className={`w-8 h-8 rounded-full grid place-items-center shrink-0 transition-transform active:scale-90 ${
              isLiked ? "" : "border border-white/30 text-white/80 hover:border-white"
            }`}
            aria-label={isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"}
            aria-pressed={isLiked}
          >
            {isLiked ? <CheckCircleFilledIcon /> : <PlusIcon width={16} height={16} />}
          </button>
        </div>

        {/* Scrubbable Seek Bar */}
        <div className="mt-1.5">
          <div className="relative h-4 flex items-center group">
            <div className="w-full h-[3.5px] rounded-full bg-white/[0.18] overflow-hidden">
              <div
                className={`h-full rounded-full transition-colors ${
                  isScrubbing ? "bg-[#1ED760]" : "bg-white group-hover:bg-[#1ED760]"
                }`}
                style={{ width: `${trackProgressPct}%` }}
              />
            </div>
            <div
              className={`w-3 h-3 rounded-full bg-white shadow absolute -translate-x-1/2 pointer-events-none transition-transform ${
                isScrubbing ? "scale-125 bg-[#1ED760]" : "group-hover:scale-110"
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
          <div className="flex items-center justify-between text-[10px] text-white/55 tabular-nums">
            <span>{formatTrackTime(clampedElapsed)}</span>
            <span>-{formatTrackTime(remainingSec)}</span>
          </div>
        </div>

        {/* Spotify Transport Row */}
        <div className="mt-1 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setShuffleOn(s => !s)}
            className={`relative p-1.5 transition-colors ${
              shuffleOn ? "text-[#1ED760]" : "text-white/60 hover:text-white"
            }`}
            aria-label="Toggle shuffle"
            aria-pressed={shuffleOn}
          >
            <ShuffleIcon width={17} height={17} />
            {shuffleOn && (
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1ED760]" />
            )}
          </button>

          <button
            type="button"
            onClick={onPrev}
            className="p-1.5 text-white/90 hover:text-white active:scale-90 transition-transform"
            aria-label="Previous phase"
          >
            <PrevIcon width={24} height={24} />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="w-[48px] h-[48px] rounded-full bg-white text-[#121212] grid place-items-center shadow-[0_6px_22px_rgba(0,0,0,0.4)] hover:scale-[1.03] active:scale-95 transition-transform"
            aria-label={isPlaying ? "Pause session" : "Play session"}
          >
            {isPlaying ? <PauseIcon width={22} height={22} /> : <PlayIcon width={22} height={22} className="ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            className="p-1.5 text-white/90 hover:text-white active:scale-90 transition-transform"
            aria-label="Next track"
          >
            <NextIcon width={24} height={24} />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet("queue")}
            className="p-1.5 text-white/75 hover:text-white active:scale-90 transition-transform"
            aria-label="Open 4-phase queue"
          >
            <QueueIcon width={18} height={18} />
          </button>
        </div>

        {/* Utility row: Why this track? · Pace indicator · Queue */}
        <div className="mt-1 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setActiveSheet("why")}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] text-[10.5px] font-medium text-white/80 transition-colors"
          >
            <InfoIcon width={12} height={12} className="text-[#6ee7b7]" />
            <span>Why this track?</span>
          </button>

          <div className="flex items-center gap-1.5">
            {pace === "demo" && (
              <button
                type="button"
                onClick={onTogglePace}
                className="px-2 py-0.5 rounded-full bg-amber-400/14 border border-amber-300/25 text-[9.5px] font-semibold text-amber-200 tabular-nums"
              >
                12× demo
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveSheet("queue")}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] text-[10.5px] font-medium text-white/75 transition-colors tabular-nums"
            >
              <span>P{safePhaseIdx + 1}/4 · {phase.name}</span>
            </button>
          </div>
        </div>

        {/* Interactive DualArcCurve */}
        <div className="mt-2 rounded-2xl bg-black/22 border border-white/[0.07] px-2.5 pt-1.5 pb-0.5">
          <DualArcCurve
            t={overallArcT}
            arcPath={session.arcPath}
            recalibratedArcPath={session.recalibratedArcPath}
            isRecalibrated={isRecalibrated}
            phaseLabels={phaseLabels}
            activePhaseIndex={safePhaseIdx}
            onSelectPhase={onSelectPhase}
          />
        </div>

        {/* Silent In-Place Recalibration Banner */}
        {isRecalibrated && activeRecalibration && (
          <div
            role="status"
            className="mt-2 rounded-xl bg-[#1ED760]/12 border border-[#1ED760]/28 px-2.5 py-1.5 flex items-center justify-between gap-2 animate-fade-up"
          >
            <div className="flex items-start gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#1ED760] shrink-0 mt-1 animate-pulse" />
              <p className="text-[11px] leading-snug text-white/90">
                {activeRecalibration.narration}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSheet("sensing")}
                className="px-2 py-0.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-[10px] font-semibold text-white transition-colors"
              >
                Why?
              </button>
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/25 hover:bg-black/40 text-[10px] font-semibold text-white/80 transition-colors"
                aria-label="Undo recalibration"
              >
                <UndoIcon width={10} height={10} />
                <span>Undo</span>
              </button>
            </div>
          </div>
        )}

        {/* Subtle 1-sentence AI narration + Quick Vibe Nudge chips */}
        <div className="mt-2 rounded-2xl bg-white/[0.045] border border-white/[0.08] p-2.5">
          <div className="flex items-center gap-1.5 text-[9.5px] font-semibold tracking-[0.12em] text-white/50 uppercase mb-0.5">
            <SparkIcon width={10} height={10} className="text-[#1ED760]" />
            <span>{phase.name} · {phase.goal}</span>
          </div>
          <p className="text-[11.5px] leading-[1.4] text-white/84">
            {effectiveTrack.orchestrationCopy}
          </p>

          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            {VIBE_NUDGES.map(nudge => {
              const active = isRecalibrated && lastNudge === nudge.id;
              return (
                <button
                  key={nudge.id}
                  type="button"
                  onClick={() => handleNudge(nudge.id)}
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border transition-all ${
                    active
                      ? "bg-[#1ED760]/18 border-[#1ED760]/40 text-[#6ee7b7]"
                      : "bg-white/[0.06] border-white/[0.09] text-white/75 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  {active ? `✓ ${nudge.label}` : nudge.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scoped non-blocking feedback toast */}
      {toastText && (
        <div className="absolute bottom-5 inset-x-6 z-30 flex justify-center pointer-events-none animate-fade-up">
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
              showToast(muted ? "Soundscape audio enabled" : "Soundscape muted");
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
                  Manage audio soundscape
                </span>
                <span className="text-[11px] text-white/50">
                  Adaptive Web Audio chord-pad synced to BPM & mood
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
              {muted ? "Muted" : "On"}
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
