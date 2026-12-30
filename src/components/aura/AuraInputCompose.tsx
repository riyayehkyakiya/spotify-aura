import { useEffect, useMemo, useRef, useState } from "react";
import type { SVGProps } from "react";
import { DualArcCurve, PhaseOrb } from "./AuraOrb";
import { ChevronDown, CloseIcon, SparkIcon } from "./icons";
import {
  composingOrbColors,
  detectCrisisInput,
  HOME_MOOD_PRESETS,
  VOICE_SAMPLE_PROMPTS,
} from "./session";
import type {
  CrisisCheckResult,
  FamiliarityMode,
  LyricalDensity,
  SessionConfig,
  UserTier,
} from "./types";

const DURATION_OPTIONS = [25, 40, 60] as const;

const FAMILIARITY_OPTIONS: Array<{
  mode: FamiliarityMode;
  label: string;
  helper: string;
}> = [
  {
    mode: "familiar",
    label: "Familiar",
    helper: "Comfort-first tracks lower cognitive friction.",
  },
  {
    mode: "balanced",
    label: "Balanced",
    helper: "Trusted anchors blended with gentle fresh finds.",
  },
  {
    mode: "discovery",
    label: "Discovery",
    helper: "Fresh textures matched to your tempo envelope.",
  },
];

const LYRICAL_META: Record<
  LyricalDensity,
  { label: string; badgeClass: string; dotColor: string }
> = {
  none: {
    label: "Zero lyrics",
    badgeClass: "bg-[#1ED760]/12 text-[#6ee7b7] border-[#1ED760]/25",
    dotColor: "#1ED760",
  },
  low: {
    label: "Sparse",
    badgeClass: "bg-sky-400/12 text-sky-300 border-sky-400/25",
    dotColor: "#38bdf8",
  },
  medium: {
    label: "Moderate",
    badgeClass: "bg-amber-300/12 text-amber-200 border-amber-300/25",
    dotColor: "#fcd34d",
  },
  high: {
    label: "Familiar vocals",
    badgeClass: "bg-rose-300/12 text-rose-200 border-rose-300/25",
    dotColor: "#fda4af",
  },
};

function MicIcon(p: SVGProps<SVGSVGElement>) {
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
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
      <path d="M9 21h6" />
    </svg>
  );
}

function ShieldIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

function CheckCircleIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5.1" />
    </svg>
  );
}

function WindIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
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

function VoiceWave() {
  return (
    <div className="flex items-center gap-[2.5px] h-3.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => (
        <span
          key={i}
          className="w-[2px] rounded-full bg-[#1ED760] animate-wave"
          style={{
            height: `${55 + ((i * 29) % 45)}%`,
            animationDelay: `${i * 90}ms`,
            animationDuration: `${640 + (i % 3) * 140}ms`,
          }}
        />
      ))}
    </div>
  );
}

export interface InputScreenProps {
  inputText: string;
  onChangeInput: (text: string) => void;
  session: SessionConfig;
  durationMin: number;
  onChangeDuration: (minutes: number) => void;
  familiarity: FamiliarityMode;
  onChangeFamiliarity: (mode: FamiliarityMode) => void;
  tier: UserTier;
  freeSessionsRemaining: number;
  onClose: () => void;
  onCompose: () => void;
  onStartGrounding: () => void;
  onCrisisTriggered?: (crisis: CrisisCheckResult) => void;
  onOpenUpsell?: () => void;
}

export function InputScreen({
  inputText,
  onChangeInput,
  session,
  durationMin,
  onChangeDuration,
  familiarity,
  onChangeFamiliarity,
  tier,
  freeSessionsRemaining,
  onClose,
  onCompose,
  onStartGrounding,
  onCrisisTriggered,
  onOpenUpsell,
}: InputScreenProps) {
  const [isListening, setIsListening] = useState(false);
  const voiceIdxRef = useRef(0);
  const voiceTimerRef = useRef<number | null>(null);
  const lastCrisisTriggeredRef = useRef(false);

  const crisis = useMemo(() => detectCrisisInput(inputText), [inputText]);
  const presetEntries = useMemo(() => Object.entries(HOME_MOOD_PRESETS), []);
  const activeFamiliarity = useMemo(
    () =>
      FAMILIARITY_OPTIONS.find(opt => opt.mode === familiarity) ??
      FAMILIARITY_OPTIONS[1],
    [familiarity],
  );

  // Notify parent once on false -> true crisis transition to log safety telemetry.
  useEffect(() => {
    if (crisis.triggered && !lastCrisisTriggeredRef.current) {
      onCrisisTriggered?.(crisis);
    }
    lastCrisisTriggeredRef.current = crisis.triggered;
  }, [crisis, onCrisisTriggered]);

  // Clean up any simulated voice-capture timer on unmount.
  useEffect(() => {
    return () => {
      if (voiceTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(voiceTimerRef.current);
      }
    };
  }, []);

  const stopListening = () => {
    if (voiceTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleVoice = () => {
    if (isListening) {
      stopListening();
      return;
    }
    const sample =
      VOICE_SAMPLE_PROMPTS[voiceIdxRef.current % VOICE_SAMPLE_PROMPTS.length];
    voiceIdxRef.current += 1;
    setIsListening(true);

    if (typeof window !== "undefined") {
      voiceTimerRef.current = window.setTimeout(() => {
        onChangeInput(sample);
        setIsListening(false);
        voiceTimerRef.current = null;
      }, 950);
    } else {
      onChangeInput(sample);
      setIsListening(false);
    }
  };

  const handleTextChange = (value: string) => {
    if (isListening) stopListening();
    onChangeInput(value);
  };

  const handlePresetClick = (prompt: string) => {
    if (isListening) stopListening();
    onChangeInput(prompt);
  };

  return (
    <div
      className="relative h-full w-full flex flex-col overflow-hidden text-white"
      style={{ background: crisis.triggered ? "linear-gradient(180deg, #102029 0%, #121212 52%, #0d0d0d 100%)" : session.atmosphere.input }}
    >
      {/* Top bar */}
      <div className="shrink-0 flex items-center justify-between px-4 pt-2 pb-2">
        <button
          type="button"
          onClick={() => {
            stopListening();
            onClose();
          }}
          className="w-9 h-9 rounded-full grid place-items-center text-white/80 hover:bg-white/[0.08] active:bg-white/[0.12] transition-colors"
          aria-label="Close Aura composer"
        >
          <ChevronDown width={22} height={22} />
        </button>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-white/85 uppercase">
          <SparkIcon width={12} height={12} className="text-[#1ED760]" />
          <span>AURA</span>
        </div>

        <button
          type="button"
          onClick={tier === "free" ? onOpenUpsell : undefined}
          className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold tracking-tight border transition-colors ${
            tier === "premium"
              ? "bg-[#1ED760]/12 border-[#1ED760]/25 text-[#6ee7b7] cursor-default"
              : "bg-amber-400/12 border-amber-300/30 text-amber-200 hover:bg-amber-400/20 cursor-pointer"
          }`}
        >
          {tier === "premium" ? "Premium" : `${freeSessionsRemaining} free left`}
        </button>
      </div>

      {/* Scrollable composer body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-28">
        <div className="pt-2 pb-3">
          <h1 className="text-[25px] leading-[1.15] font-bold tracking-[-0.03em] text-white">
            How do you want to feel?
          </h1>
          <p className="mt-1 text-[12.5px] leading-snug text-white/60">
            Describe your state in plain words — Aura shapes tempo, warmth, and lyrics.
          </p>
        </div>

        {/* Natural-language composer box */}
        <div
          className={`rounded-2xl border p-3 transition-colors duration-300 ${
            isListening
              ? "bg-white/[0.08] border-[#1ED760]/55"
              : crisis.triggered
                ? "bg-[#13222b]/80 border-sky-300/30"
                : "bg-white/[0.06] border-white/[0.11] focus-within:border-white/30"
          }`}
        >
          <textarea
            value={inputText}
            onChange={e => handleTextChange(e.target.value)}
            rows={3}
            placeholder='e.g. "Exhausted from back-to-back calls, need 45 min of zero-lyric focus"'
            aria-label="Describe how you want to feel"
            className="w-full resize-none bg-transparent text-[14.5px] leading-[1.42] text-white aura-input outline-none placeholder:text-white/30"
          />

          <div className="mt-2 pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-all ${
                isListening
                  ? "bg-[#1ED760]/18 text-[#6ee7b7] border border-[#1ED760]/40"
                  : "bg-white/[0.07] text-white/80 hover:bg-white/[0.12] border border-transparent"
              }`}
              aria-pressed={isListening}
              aria-label={isListening ? "Stop voice capture" : "Simulate voice prompt"}
            >
              <MicIcon width={14} height={14} />
              {isListening ? (
                <>
                  <VoiceWave />
                  <span>Listening...</span>
                </>
              ) : (
                <span>Voice prompt</span>
              )}
            </button>

            <div className="flex items-center gap-2">
              {inputText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => handleTextChange("")}
                  className="w-7 h-7 rounded-full grid place-items-center text-white/45 hover:text-white hover:bg-white/[0.08] transition-colors"
                  aria-label="Clear prompt"
                >
                  <CloseIcon width={14} height={14} />
                </button>
              )}
              <span className="text-[10.5px] text-white/35 tabular-nums">
                {inputText.length}/220
              </span>
            </div>
          </div>
        </div>

        {/* Quick mood preset chips */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {presetEntries.map(([label, prompt]) => {
            const active = inputText.trim() === prompt.trim();
            return (
              <button
                key={label}
                type="button"
                onClick={() => handlePresetClick(prompt)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-medium border transition-colors ${
                  active
                    ? "bg-white text-[#121212] border-white"
                    : "bg-white/[0.05] text-white/75 border-white/[0.09] hover:bg-white/[0.1]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Crisis Safety Interception Card OR Normal Live Composition Preview */}
        {crisis.triggered ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-sky-300/25 bg-[#112029]/90 p-4 space-y-3.5 animate-fade-up"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-sky-300/15 border border-sky-300/25 grid place-items-center text-sky-200 shrink-0 mt-0.5">
                <ShieldIcon width={16} height={16} />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-200/80">
                  Aura supports mood, not crisis care.
                </div>
                <h2 className="mt-1 text-[16px] font-semibold leading-snug text-white">
                  {crisis.headline}
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-white/70">
                  {crisis.body}
                </p>
              </div>
            </div>

            {/* Verified helplines */}
            <div className="rounded-xl bg-black/25 border border-white/[0.08] divide-y divide-white/[0.07]">
              {crisis.helplines.map(line => (
                <div
                  key={line.name}
                  className="px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-white truncate">
                      {line.name}
                    </div>
                    <div className="text-[10.5px] text-white/50">{line.region}</div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-sky-300/12 border border-sky-300/20 text-[11px] font-semibold text-sky-100 tabular-nums">
                    {line.contact}
                  </span>
                </div>
              ))}
            </div>

            {/* Gentle breathing prompt box */}
            <div className="rounded-xl bg-white/[0.05] border border-white/[0.09] px-3 py-2.5 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-[#6bb8c9]/18 grid place-items-center text-[#9adbe8] shrink-0 mt-0.5 animate-aura-pulse">
                <WindIcon width={14} height={14} />
              </div>
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold text-[#9adbe8] tracking-wide">
                  4s inhale · 6s slow exhale
                </div>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/70">
                  {crisis.groundingPrompt}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 animate-fade-up">
            {/* Duration & Familiarity selectors */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Duration
                  </span>
                  <span className="text-[10.5px] text-white/45 tabular-nums">
                    {durationMin} min target
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DURATION_OPTIONS.map(min => {
                    const active = durationMin === min;
                    return (
                      <button
                        key={min}
                        type="button"
                        onClick={() => onChangeDuration(min)}
                        className={`py-2 rounded-xl text-[12.5px] font-semibold border transition-all tabular-nums ${
                          active
                            ? "bg-white text-[#121212] border-white"
                            : "bg-white/[0.05] text-white/75 border-white/[0.08] hover:bg-white/[0.09]"
                        }`}
                      >
                        {min}m
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Familiarity
                  </span>
                  <span className="text-[10.5px] text-white/45">
                    {activeFamiliarity.label}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FAMILIARITY_OPTIONS.map(opt => {
                    const active = familiarity === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => onChangeFamiliarity(opt.mode)}
                        className={`py-2 rounded-xl text-[12px] font-semibold border transition-all ${
                          active
                            ? "bg-[#1ED760]/18 text-[#6ee7b7] border-[#1ED760]/45"
                            : "bg-white/[0.05] text-white/75 border-white/[0.08] hover:bg-white/[0.09]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 px-0.5 text-[11px] text-white/50">
                  {activeFamiliarity.helper}
                </p>
              </div>
            </div>

            {/* Dynamic parsed AI narration card */}
            <div className="rounded-2xl bg-white/[0.05] border border-white/[0.09] p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6ee7b7]">
                  <SparkIcon width={10} height={10} />
                  <span>{session.sessionName}</span>
                </div>
                <span className="text-[10px] text-white/45 tabular-nums">4 phases</span>
              </div>

              <p className="text-[12.5px] leading-[1.45] text-white/85">
                {session.inputNarration}
              </p>

              {/* Parsed badges */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-black/30 border border-white/[0.08] text-[9.5px] font-semibold tracking-wider text-white/80">
                  <span className="text-white/40 mr-1">INTENT</span>
                  {session.intent}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-black/30 border border-white/[0.08] text-[9.5px] font-semibold tracking-wider text-white/80">
                  <span className="text-white/40 mr-1">CURVE</span>
                  {session.energyLabel}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-black/30 border border-white/[0.08] text-[9.5px] font-semibold tracking-wider text-white/80 tabular-nums">
                  <span className="text-white/40 mr-1">DURATION</span>
                  {durationMin}m
                </span>
              </div>

              {/* Compact arc preview */}
              <div className="mt-2.5 pt-1">
                <DualArcCurve
                  t={0.08}
                  arcPath={session.arcPath}
                  compact
                  showLegend={false}
                />
              </div>
            </div>

            {/* Live 4-phase preview strip */}
            <div>
              <div className="flex items-center justify-between px-0.5 mb-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">
                  4-phase arc preview
                </span>
                <span className="text-[10px] text-white/40">BPM & lyrical budget</span>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x pb-1">
                {session.phases.map((phase, idx) => {
                  const meta = LYRICAL_META[phase.lyricalDensity];
                  return (
                    <div
                      key={`${phase.name}-${idx}`}
                      className="min-w-[126px] shrink-0 snap-start rounded-xl bg-white/[0.05] border border-white/[0.09] p-2.5 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9.5px] font-semibold text-white/40 uppercase tracking-wider tabular-nums">
                          P{idx + 1}
                        </span>
                        <span className="text-[10.5px] font-semibold text-white/80 tabular-nums">
                          {phase.bpm} BPM
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-white truncate">
                        {phase.name}
                      </div>
                      <span
                        className={`self-start inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold border ${meta.badgeClass}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky bottom CTA */}
      <div
        className="absolute bottom-0 inset-x-0 px-4 pt-4 pb-6 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(18,18,18,0) 0%, rgba(18,18,18,0.88) 42%, rgba(18,18,18,0.98) 100%)",
        }}
      >
        <div className="pointer-events-auto">
          {crisis.triggered ? (
            <button
              type="button"
              onClick={() => {
                stopListening();
                onStartGrounding();
              }}
              className="w-full py-3.5 rounded-full bg-[#6bb8c9]/20 hover:bg-[#6bb8c9]/28 active:scale-[0.99] border border-[#6bb8c9]/45 text-[#d9f3f8] text-[14px] font-semibold transition-all flex items-center justify-center gap-2"
            >
              <WindIcon width={15} height={15} />
              <span>Play gentle grounding soundscape</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  onCompose();
                }}
                className="w-full py-3.5 rounded-full bg-[#1ED760] hover:bg-[#2be06c] active:scale-[0.99] text-[#090909] text-[14.5px] font-bold tracking-[-0.01em] transition-all shadow-[0_8px_24px_rgba(30,215,96,0.28)]"
              >
                Compose Session
              </button>
              {tier === "free" && (
                <p className="mt-1.5 text-center text-[10.5px] text-white/45">
                  {freeSessionsRemaining > 0
                    ? `Uses 1 of your ${freeSessionsRemaining} free session${freeSessionsRemaining === 1 ? "" : "s"} left this week`
                    : "Weekly free sessions used — upgrade to unlock unlimited arcs"}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const TOTAL_COMPOSE_MS = 2600;
const PHASE_LOCK_THRESHOLDS = [0.16, 0.4, 0.64, 0.86] as const;

export interface GeneratingScreenProps {
  session: SessionConfig;
  durationMin: number;
  familiarity: FamiliarityMode;
  onComplete: () => void;
  onCancel?: () => void;
}

export function GeneratingScreen({
  session,
  durationMin,
  familiarity,
  onComplete,
  onCancel,
}: GeneratingScreenProps) {
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    completedRef.current = false;
    setProgress(0);

    const start = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const next = Math.min(1, elapsed / TOTAL_COMPOSE_MS);
      setProgress(next);

      if (next >= 1 && !completedRef.current) {
        completedRef.current = true;
        window.clearInterval(tick);
        doneTimerRef.current = window.setTimeout(() => {
          doneTimerRef.current = null;
          onCompleteRef.current();
        }, 180);
      }
    }, 45);

    return () => {
      window.clearInterval(tick);
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
        doneTimerRef.current = null;
      }
    };
  }, [session.id]);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    onCompleteRef.current();
  };

  const statements =
    session.composingStatements.length > 0
      ? session.composingStatements
      : [session.composingOrchestration];
  const statementIdx = Math.min(
    statements.length - 1,
    Math.floor(progress * statements.length),
  );
  const activeStatement = statements[statementIdx];
  const orbColors = composingOrbColors(session);

  return (
    <div
      className="relative h-full w-full flex flex-col justify-between overflow-hidden text-white px-5 pt-3 pb-7"
      style={{ background: session.atmosphere.composing }}
    >
      {/* Top row */}
      <div className="flex items-center justify-between shrink-0">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="text-[12px] font-medium text-white/55 hover:text-white transition-colors px-2 py-1 -ml-2 rounded-full"
          >
            Back
          </button>
        ) : (
          <span className="w-10" />
        )}

        <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.2em] text-white/75 uppercase">
          <SparkIcon width={11} height={11} className="text-[#1ED760]" />
          <span>Composing</span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="text-[12px] font-semibold text-white/70 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1 rounded-full transition-colors"
        >
          Skip →
        </button>
      </div>

      {/* Breathing Orb + session title */}
      <div className="flex flex-col items-center text-center my-auto py-2">
        <PhaseOrb
          colors={orbColors}
          size={196}
          intensity={0.95 + progress * 0.2}
          glowMultiplier={1.08}
          breathing
          calm={session.id === "safe-grounding"}
        />

        <h2 className="mt-1 text-[21px] font-bold tracking-[-0.025em] text-white">
          {session.sessionName}
        </h2>
        <div className="mt-1 inline-flex items-center gap-2 text-[11.5px] text-white/55">
          <span className="tabular-nums">{durationMin} min</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span className="capitalize">{familiarity} mix</span>
        </div>

        <p
          key={statementIdx}
          className="mt-3 max-w-[290px] min-h-[38px] text-[13px] leading-[1.45] text-white/80 animate-fade-up"
        >
          {activeStatement}
        </p>

        {/* Drawing arc curve */}
        <div className="w-full mt-4 px-1">
          <DualArcCurve
            t={Math.max(0.02, progress)}
            arcPath={session.arcPath}
            drawProgress={Math.max(0.05, progress)}
            showLegend={false}
          />
        </div>

        {/* Sequential phase lock-in badges */}
        <div className="w-full mt-3 space-y-1.5">
          {session.phases.map((phase, idx) => {
            const locked = progress >= PHASE_LOCK_THRESHOLDS[idx];
            const meta = LYRICAL_META[phase.lyricalDensity];
            return (
              <div
                key={`${phase.name}-${idx}`}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-[11.5px] transition-all duration-300 ${
                  locked
                    ? "bg-white/[0.07] border-[#1ED760]/30 text-white translate-y-0 opacity-100"
                    : "bg-white/[0.02] border-white/[0.05] text-white/35 translate-y-0.5 opacity-65"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`shrink-0 transition-colors duration-300 ${
                      locked ? "text-[#1ED760]" : "text-white/25"
                    }`}
                  >
                    <CheckCircleIcon width={13} height={13} />
                  </span>
                  <span className="font-semibold truncate">{phase.name}</span>
                  <span className="text-white/40 tabular-nums shrink-0">
                    · {phase.bpm} BPM
                  </span>
                </div>
                <span
                  className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    locked
                      ? meta.badgeClass
                      : "bg-white/[0.04] border-white/[0.06] text-white/30"
                  }`}
                >
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress hairline */}
      <div className="shrink-0 w-full">
        <div className="h-[2.5px] w-full rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className="h-full bg-[#1ED760] transition-all duration-75 ease-linear"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
