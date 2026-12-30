import { type ReactNode, useMemo, useState } from "react";
import { buildLlmIntentJson } from "./session";
import type {
  ActiveOverlay,
  CrisisCheckResult,
  FamiliarityMode,
  PlaybackPace,
  PrivacySettings,
  SessionConfig,
  TelemetryEvent,
  TelemetryEventType,
  UserTier,
} from "./types";

type InspectorTab = "intent" | "telemetry" | "actions";

export interface PmInspectorProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  inputText: string;
  session: SessionConfig;
  familiarity: FamiliarityMode;
  crisis: CrisisCheckResult;
  isRecalibrated: boolean;
  telemetryEvents: TelemetryEvent[];
  earlySkipCount: number;
  privacy: PrivacySettings;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
  pace: PlaybackPace;
  overlay: ActiveOverlay;
  onSimulateRapidSkips: () => void;
  onTestCrisisGuardrail: () => void;
  onToggleTier: () => void;
  onJumpToSummary: () => void;
  onTogglePace: () => void;
  onResetPrototype: () => void;
}

function PanelIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M14 4v16" />
    </svg>
  );
}

function CopyIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function BoltIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  );
}

function ShieldIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 3 5 6v6c0 4.6 3.1 8 7 9 3.9-1 7-4.4 7-9V6l-7-3Z" />
    </svg>
  );
}

function SkipIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 4v16l9-8-9-8Z" />
      <path d="M19 5v14" />
    </svg>
  );
}

function RefreshIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function SparkMiniIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2c.4 4.8 5.2 9.6 10 10-4.8.4-9.6 5.2-10 10-.4-4.8-5.2-9.6-10-10 4.8-.4 9.6-5.2 10-10Z" />
    </svg>
  );
}

function ChartIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 5-6" />
    </svg>
  );
}

function renderHighlightedLine(line: string, index: number): ReactNode {
  const keyMatch = line.match(/^(\s*)("[^"]+")(\s*:\s*)(.*)$/);
  if (keyMatch) {
    const [, indent, key, colon, rest] = keyMatch;
    return (
      <div key={index} className="leading-[1.55] whitespace-pre-wrap break-words">
        <span>{indent}</span>
        <span className="text-[#8be9c1]">{key}</span>
        <span className="text-white/40">{colon}</span>
        {renderJsonValue(rest)}
      </div>
    );
  }
  return (
    <div key={index} className="leading-[1.55] whitespace-pre-wrap break-words">
      {renderJsonValue(line)}
    </div>
  );
}

function renderJsonValue(value: string): ReactNode {
  const trailingComma = value.endsWith(",") ? "," : "";
  const core = trailingComma ? value.slice(0, -1) : value;
  const leadingSpaceMatch = core.match(/^(\s*)(.*)$/);
  const indent = leadingSpaceMatch ? leadingSpaceMatch[1] : "";
  const trimmed = leadingSpaceMatch ? leadingSpaceMatch[2] : core;

  if (trimmed === '"support_triggered"') {
    return (
      <>
        <span>{indent}</span>
        <span className="rounded bg-amber-500/20 px-1 text-amber-300 font-semibold">{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  if (trimmed === '"clear"') {
    return (
      <>
        <span>{indent}</span>
        <span className="text-[#1ED760] font-semibold">{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return (
      <>
        <span>{indent}</span>
        <span className="text-[#d4e7d9]">{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return (
      <>
        <span>{indent}</span>
        <span className="text-[#f5c26b]">{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  if (trimmed === "true" || trimmed === "false") {
    return (
      <>
        <span>{indent}</span>
        <span className={trimmed === "true" ? "text-[#1ED760]" : "text-white/55"}>{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  if (trimmed === "null") {
    return (
      <>
        <span>{indent}</span>
        <span className="text-white/45">{trimmed}</span>
        <span className="text-white/40">{trailingComma}</span>
      </>
    );
  }
  return <span className="text-white/50">{value}</span>;
}

const EVENT_BADGE_STYLES: Record<TelemetryEventType, { dot: string; text: string; tag: string }> = {
  track_start: { dot: "bg-white/60", text: "text-white/80", tag: "PLAY" },
  early_skip: { dot: "bg-amber-400", text: "text-amber-300", tag: "EARLY SKIP" },
  skip: { dot: "bg-white/45", text: "text-white/65", tag: "SKIP" },
  rapid_skip_drift: { dot: "bg-orange-400", text: "text-orange-300", tag: "DRIFT" },
  track_liked: { dot: "bg-[#1ED760]", text: "text-[#1ED760]", tag: "LIKED" },
  track_unliked: { dot: "bg-white/40", text: "text-white/60", tag: "UNLIKE" },
  vibe_nudge: { dot: "bg-sky-400", text: "text-sky-300", tag: "NUDGE" },
  recalibration_applied: { dot: "bg-[#1ED760]", text: "text-[#1ED760]", tag: "ADAPTED" },
  recalibration_undone: { dot: "bg-white/55", text: "text-white/75", tag: "REVERT" },
  crisis_gate_triggered: { dot: "bg-amber-400", text: "text-amber-300", tag: "SAFETY" },
  session_saved: { dot: "bg-[#1ED760]", text: "text-[#1ED760]", tag: "SAVED" },
  session_completed: { dot: "bg-emerald-300", text: "text-emerald-200", tag: "COMPLETE" },
};

function formatClockTime(timestamp: number): string {
  try {
    const d = new Date(timestamp);
    return d.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "--:--:--";
  }
}

export function PmInspector({
  collapsed,
  onToggleCollapse,
  inputText,
  session,
  familiarity,
  crisis,
  isRecalibrated,
  telemetryEvents,
  earlySkipCount,
  privacy,
  tier,
  freeSessionsRemaining,
  weeklySessionLimit,
  pace,
  overlay,
  onSimulateRapidSkips,
  onTestCrisisGuardrail,
  onToggleTier,
  onJumpToSummary,
  onTogglePace,
  onResetPrototype,
}: PmInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("intent");
  const [copied, setCopied] = useState(false);

  const intentPayload = useMemo(
    () => buildLlmIntentJson(inputText, session, familiarity, crisis, isRecalibrated),
    [inputText, session, familiarity, crisis, isRecalibrated],
  );

  const jsonLines = useMemo(
    () => JSON.stringify(intentPayload, null, 2).split("\n"),
    [intentPayload],
  );

  const handleCopyJson = async () => {
    const text = JSON.stringify(intentPayload, null, 2);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  if (collapsed) {
    return (
      <div className="hidden lg:flex fixed top-5 right-5 z-30">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-2 rounded-full bg-[#181818] hover:bg-[#242424] border border-white/12 px-3.5 py-2 text-[12px] font-semibold text-white/90 shadow-lg transition-colors cursor-pointer"
          aria-label="Open AI-PM Inspector"
        >
          <span className="h-2 w-2 rounded-full bg-[#1ED760]" />
          <span>AI-PM View</span>
          <PanelIcon className="w-3.5 h-3.5 text-[#B3B3B3]" />
        </button>
      </div>
    );
  }

  const cappedSkips = Math.min(2, earlySkipCount);
  const driftTriggered = isRecalibrated || earlySkipCount >= 2;
  const reversedEvents = [...telemetryEvents].reverse();

  return (
    <aside
      aria-label="AI-PM Inspector"
      className="hidden lg:flex flex-col w-[372px] xl:w-[412px] h-[min(872px,calc(100dvh-32px))] rounded-2xl bg-[#181818] border border-white/[0.08] overflow-hidden shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
    >
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/[0.07] bg-[#141414]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <SparkMiniIcon className="w-3 h-3 text-[#1ED760] shrink-0" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B3B3B3]">
                Under the hood
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <h2 className="text-[15px] font-bold tracking-[-0.02em] text-white">
                AI-PM Inspector
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                  tier === "premium"
                    ? "bg-[#1ED760]/15 text-[#1ED760]"
                    : "bg-white/[0.09] text-white/80"
                }`}
              >
                {tier === "premium"
                  ? "Premium"
                  : `Free · ${freeSessionsRemaining}/${weeklySessionLimit}`}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-1 rounded-full bg-[#242424] hover:bg-[#282828] border border-white/[0.08] px-2.5 py-1.5 text-[11px] font-medium text-[#B3B3B3] hover:text-white transition-colors cursor-pointer"
            title="Collapse for phone-only view"
            aria-label="Collapse AI-PM Inspector"
          >
            <PanelIcon className="w-3.5 h-3.5" />
            <span>Hide</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 mt-3 p-1 rounded-lg bg-[#121212]">
          {[
            { id: "intent" as const, label: "Intent JSON" },
            {
              id: "telemetry" as const,
              label: "Telemetry",
              count: telemetryEvents.length,
            },
            { id: "actions" as const, label: "Demo Actions" },
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md py-1.5 px-2 text-[11.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  active
                    ? "bg-[#282828] text-white"
                    : "text-[#B3B3B3] hover:text-white"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-px text-[9.5px] tabular-nums ${
                      active ? "bg-[#1ED760]/20 text-[#1ED760]" : "bg-white/10 text-white/70"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto pm-scrollbar p-4">
        {activeTab === "intent" && (
          <div className="flex flex-col gap-3">
            {/* Compact key readouts */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-[#121212] px-2.5 py-2 border border-white/[0.05]">
                <div className="text-[9.5px] uppercase tracking-[0.08em] text-[#B3B3B3]">
                  Safety gate
                </div>
                <div
                  className={`mt-0.5 text-[11.5px] font-bold truncate ${
                    crisis.triggered ? "text-amber-300" : "text-[#1ED760]"
                  }`}
                >
                  {crisis.triggered ? "Triggered" : "Clear"}
                </div>
              </div>
              <div className="rounded-lg bg-[#121212] px-2.5 py-2 border border-white/[0.05]">
                <div className="text-[9.5px] uppercase tracking-[0.08em] text-[#B3B3B3]">
                  Duration
                </div>
                <div className="mt-0.5 text-[11.5px] font-bold text-white tabular-nums">
                  {intentPayload.duration_min} min
                </div>
              </div>
              <div className="rounded-lg bg-[#121212] px-2.5 py-2 border border-white/[0.05]">
                <div className="text-[9.5px] uppercase tracking-[0.08em] text-[#B3B3B3]">
                  BPM range
                </div>
                <div className="mt-0.5 text-[11.5px] font-bold text-white tabular-nums">
                  {intentPayload.bpm_range[0]}–{intentPayload.bpm_range[1]}
                </div>
              </div>
            </div>

            {/* Code header */}
            <div className="rounded-xl bg-[#0e0e0e] border border-white/[0.07] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06] bg-[#141414]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 rounded-full bg-[#1ED760]" />
                  <span className="text-[11px] font-mono text-[#B3B3B3] truncate">
                    intent_parser.json · {intentPayload.familiarity_mode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="flex items-center gap-1 rounded-md bg-[#242424] hover:bg-[#282828] px-2 py-1 text-[10.5px] font-semibold text-white/85 transition-colors cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <CheckIcon className="w-3 h-3 text-[#1ED760]" />
                      <span className="text-[#1ED760]">Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="w-3 h-3 text-[#B3B3B3]" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
              </div>
              <pre
                className="p-3 text-[11px] overflow-x-auto pm-scrollbar"
                style={{
                  fontFamily:
                    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                }}
              >
                {jsonLines.map((line, i) => renderHighlightedLine(line, i))}
              </pre>
            </div>

            <p className="text-[11px] text-[#B3B3B3] leading-relaxed">
              Updates live as you type a prompt, switch duration/familiarity pills, trigger the crisis safety guardrail, or recalibrate mid-session.
            </p>
          </div>
        )}

        {activeTab === "telemetry" && (
          <div className="flex flex-col gap-3.5">
            {/* Sensing & Drift Trigger Meter */}
            <div className="rounded-xl bg-[#121212] p-3.5 border border-white/[0.06]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/85">
                  Drift Trigger Meter
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                    privacy.behavioralSensing
                      ? "bg-[#1ED760]/15 text-[#1ED760]"
                      : "bg-white/[0.08] text-[#B3B3B3]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      privacy.behavioralSensing ? "bg-[#1ED760]" : "bg-[#B3B3B3]"
                    }`}
                  />
                  Behavioral sensing: {privacy.behavioralSensing ? "ON" : "OFF"}
                </span>
              </div>

              <div className="flex items-baseline justify-between mt-3">
                <span className="text-[12px] text-[#B3B3B3]">Early skips in window</span>
                <span className="text-[13px] font-bold text-white tabular-nums">
                  {cappedSkips} / 2
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 mt-2">
                {[0, 1].map(slot => {
                  const filled = driftTriggered || earlySkipCount > slot;
                  const tone = driftTriggered
                    ? "bg-[#1ED760]"
                    : filled
                      ? "bg-amber-400"
                      : "bg-white/[0.09]";
                  return (
                    <div key={slot} className="h-2 rounded-full overflow-hidden bg-white/[0.06]">
                      <div className={`h-full w-full transition-colors duration-300 ${tone}`} />
                    </div>
                  );
                })}
              </div>

              <p className="mt-2.5 text-[11px] text-[#B3B3B3] leading-snug">
                {!privacy.behavioralSensing
                  ? "Paused via Profile → Privacy. Passive skip drift will not recalibrate playback."
                  : isRecalibrated
                    ? "Recalibration active on Phases 3–4. Use Undo inside Player or Reset to re-test."
                    : "Two skips before 25% of a track (or 45s) silently swap Phases 3–4 to calmer zero-lyric substitutes."}
              </p>
            </div>

            {/* Event feed */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#B3B3B3]">
                  Passive event stream
                </span>
                <span className="text-[10.5px] text-white/40 tabular-nums">
                  {reversedEvents.length} events
                </span>
              </div>

              {reversedEvents.length === 0 ? (
                <div className="rounded-xl bg-[#121212] border border-white/[0.05] px-3.5 py-6 text-center">
                  <p className="text-[12px] text-[#B3B3B3]">
                    No behavioral events logged yet. Play a track, skip early, like a song, or run a Demo Action.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {reversedEvents.map(evt => {
                    const style = EVENT_BADGE_STYLES[evt.type] ?? EVENT_BADGE_STYLES.track_start;
                    return (
                      <div
                        key={evt.id}
                        className="rounded-lg bg-[#121212] border border-white/[0.05] px-3 py-2 flex items-start gap-2.5 animate-fade-up"
                      >
                        <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${style.dot}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[9.5px] font-bold tracking-[0.08em] ${style.text}`}>
                              {style.tag}
                            </span>
                            <span className="text-[9.5px] font-mono text-white/35 tabular-nums shrink-0">
                              {formatClockTime(evt.timestamp)}
                            </span>
                          </div>
                          <div className="text-[12px] font-semibold text-white/95 truncate mt-0.5">
                            {evt.label}
                          </div>
                          <div className="text-[11px] text-[#B3B3B3] leading-snug mt-0.5">
                            {evt.detail}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "actions" && (
          <div className="flex flex-col gap-2.5">
            <p className="text-[11.5px] text-[#B3B3B3] leading-relaxed mb-0.5">
              One-click recruiter shortcuts to inspect key product decisions without waiting for full playback timers.
            </p>

            <button
              type="button"
              onClick={onSimulateRapidSkips}
              className="w-full text-left rounded-xl bg-[#242424] hover:bg-[#282828] border border-white/[0.07] p-3 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#1ED760]/15 text-[#1ED760] grid place-items-center shrink-0">
                    <SkipIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[13px] font-bold text-white">Simulate 2 rapid skips</span>
                </div>
                <span className="text-[10px] font-semibold text-[#1ED760]">LIVE</span>
              </div>
              <p className="text-[11px] text-[#B3B3B3] mt-1.5 pl-9 leading-snug">
                Opens Player and fires 2 early skips to trigger silent in-place recalibration.
              </p>
            </button>

            <button
              type="button"
              onClick={onTestCrisisGuardrail}
              className="w-full text-left rounded-xl bg-[#242424] hover:bg-[#282828] border border-white/[0.07] p-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-300 grid place-items-center shrink-0">
                  <ShieldIcon className="w-3.5 h-3.5" />
                </span>
                <span className="text-[13px] font-bold text-white">Test crisis safety guardrail</span>
              </div>
              <p className="text-[11px] text-[#B3B3B3] mt-1.5 pl-9 leading-snug">
                Pre-fills Input with a distress prompt to show the non-clinical helpline gate.
              </p>
            </button>

            <button
              type="button"
              onClick={onToggleTier}
              className="w-full text-left rounded-xl bg-[#242424] hover:bg-[#282828] border border-white/[0.07] p-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white/10 text-white grid place-items-center shrink-0">
                    <BoltIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[13px] font-bold text-white">Toggle Free / Premium tier</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    tier === "premium"
                      ? "bg-[#1ED760]/20 text-[#1ED760]"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {tier === "premium" ? "Premium" : `Free (${freeSessionsRemaining} left)`}
                </span>
              </div>
              <p className="text-[11px] text-[#B3B3B3] mt-1.5 pl-9 leading-snug">
                Demonstrates the {weeklySessionLimit} free sessions/week conversion wedge & upsell sheet.
              </p>
            </button>

            <button
              type="button"
              onClick={onJumpToSummary}
              className="w-full text-left rounded-xl bg-[#242424] hover:bg-[#282828] border border-white/[0.07] p-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-300 grid place-items-center shrink-0">
                  <ChartIcon className="w-3.5 h-3.5" />
                </span>
                <span className="text-[13px] font-bold text-white">Jump to Summary</span>
              </div>
              <p className="text-[11px] text-[#B3B3B3] mt-1.5 pl-9 leading-snug">
                Inspect dynamic session KPIs, reflection copy, and Save-to-Library persistence.
              </p>
            </button>

            {/* Fast demo pace switch */}
            <button
              type="button"
              role="switch"
              aria-checked={pace === "demo"}
              onClick={onTogglePace}
              className="w-full text-left rounded-xl bg-[#121212] hover:bg-[#1f1f1f] border border-white/[0.07] p-3 transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-white">Fast demo pace (12×)</div>
                <div className="text-[11px] text-[#B3B3B3] mt-0.5 leading-snug">
                  {pace === "demo"
                    ? "Active — 12 sec/sec for rapid phase review"
                    : "Normal — real 1 sec/sec playback clock"}
                </div>
              </div>
              <span
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${
                  pace === "demo" ? "bg-[#1ED760]" : "bg-white/20"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    pace === "demo" ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>

            <div className="pt-2 mt-1 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={onResetPrototype}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#121212] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/30 py-2.5 text-[12px] font-semibold text-[#B3B3B3] hover:text-red-300 transition-colors cursor-pointer"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>Reset prototype &amp; clear saved state</span>
              </button>
            </div>

            <div className="rounded-lg bg-[#121212] px-3 py-2 border border-white/[0.04] flex items-center justify-between text-[10.5px] text-[#B3B3B3]">
              <span>Active surface</span>
              <span className="font-mono text-white/80">{overlay === "none" ? "spotify_tab" : overlay}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer status strip */}
      <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#141414] flex items-center justify-between text-[10.5px] text-[#B3B3B3]">
        <span className="truncate">{session.sessionName}</span>
        <span className="font-mono shrink-0 ml-2 text-white/55">
          {pace === "demo" ? "12×" : "1×"} · {isRecalibrated ? "adapted" : "baseline"}
        </span>
      </div>
    </aside>
  );
}
