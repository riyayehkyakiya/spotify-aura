import {
  DEEP_FOCUS_RECOVERY_ARC,
  EMOTIONAL_DECOMPRESSION_ARC,
  MIDNIGHT_RECOVERY_SESSION,
} from "./session";
import type { PersistedAuraState, SessionConfig } from "./types";

export const STORAGE_KEY = "aura_spotify_state_v2";

export const DEFAULT_PERSISTED_STATE: PersistedAuraState = {
  savedSessions: [
    {
      id: "saved-focus-1",
      sessionName: "Deep Focus Recovery Arc",
      intent: "Sustained focus",
      createdAtLabel: "Yesterday · 3:15 PM",
      durationMin: 45,
      primaryMetricLabel: "FOCUS TIME",
      primaryMetricValue: "41m",
      effectivenessPct: 89,
      adaptationsCount: 2,
      outcome: "Low-lyric ambient shift held attention through the final sprint.",
      arcPath: DEEP_FOCUS_RECOVERY_ARC.arcPath,
      recalibratedArcPath: DEEP_FOCUS_RECOVERY_ARC.recalibratedArcPath,
      wasRecalibrated: true,
      orbGlow: DEEP_FOCUS_RECOVERY_ARC.orbGlow,
      promptText: "Exhausted from meetings but need to focus for 45 minutes.",
    },
    {
      id: "saved-night-2",
      sessionName: "Midnight Recovery Session",
      intent: "Night calm",
      createdAtLabel: "2 days ago · 11:40 PM",
      durationMin: 40,
      primaryMetricLabel: "CALM DEPTH",
      primaryMetricValue: "38m",
      effectivenessPct: 92,
      adaptationsCount: 1,
      outcome: "Beatless strings under 65 BPM eased nighttime restlessness.",
      arcPath: MIDNIGHT_RECOVERY_SESSION.arcPath,
      recalibratedArcPath: MIDNIGHT_RECOVERY_SESSION.recalibratedArcPath,
      wasRecalibrated: true,
      orbGlow: MIDNIGHT_RECOVERY_SESSION.orbGlow,
      promptText: "I feel anxious and need to wind down before sleep.",
    },
    {
      id: "saved-decomp-3",
      sessionName: "Emotional Decompression Arc",
      intent: "Emotional decompression",
      createdAtLabel: "4 days ago · 7:10 PM",
      durationMin: 50,
      primaryMetricLabel: "DECOMPRESSION",
      primaryMetricValue: "47m",
      effectivenessPct: 84,
      adaptationsCount: 0,
      outcome: "Gentle grounding lifted emotional weight without harsh peaks.",
      arcPath: EMOTIONAL_DECOMPRESSION_ARC.arcPath,
      wasRecalibrated: false,
      orbGlow: EMOTIONAL_DECOMPRESSION_ARC.orbGlow,
      promptText: "Burned out after a long week — help me decompress slowly.",
    },
  ],
  learnedInsights: [
    {
      id: "insight-vocals",
      label: "Vocals break your focus after 15 min",
      detail: "Instrumental tracks correlate with 31% fewer mid-block skips.",
      confidence: "High · 11 sessions",
    },
    {
      id: "insight-bpm",
      label: "Late-night arcs settle fastest below 72 BPM",
      detail: "Beatless transitions cut restlessness skip bursts after 10 PM.",
      confidence: "High · 8 sessions",
    },
    {
      id: "insight-indie",
      label: "Warm indie closers raise session completion by 24%",
      detail: "Gentle acoustic releases outperform abrupt silence at sign-off.",
      confidence: "Medium · 6 sessions",
    },
  ],
  likedTrackIds: ["track-awake", "track-kerala", "track-holocene", "track-pink-white"],
  privacy: {
    behavioralSensing: true,
    saveEmotionalHistory: true,
  },
  tier: "premium",
  freeSessionsRemaining: 1,
  weeklySessionLimit: 2,
};

function cloneDefaults(): PersistedAuraState {
  return {
    savedSessions: DEFAULT_PERSISTED_STATE.savedSessions.map(s => ({ ...s })),
    learnedInsights: DEFAULT_PERSISTED_STATE.learnedInsights.map(i => ({ ...i })),
    likedTrackIds: [...DEFAULT_PERSISTED_STATE.likedTrackIds],
    privacy: { ...DEFAULT_PERSISTED_STATE.privacy },
    tier: DEFAULT_PERSISTED_STATE.tier,
    freeSessionsRemaining: DEFAULT_PERSISTED_STATE.freeSessionsRemaining,
    weeklySessionLimit: DEFAULT_PERSISTED_STATE.weeklySessionLimit,
  };
}

/** SSR-safe localStorage reader with graceful fallback to seeded defaults. */
export function loadAuraState(): PersistedAuraState {
  if (typeof window === "undefined") {
    return cloneDefaults();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    const parsed = JSON.parse(raw) as Partial<PersistedAuraState> | null;
    if (!parsed || typeof parsed !== "object") return cloneDefaults();

    return {
      savedSessions: Array.isArray(parsed.savedSessions)
        ? parsed.savedSessions
        : cloneDefaults().savedSessions,
      learnedInsights: Array.isArray(parsed.learnedInsights)
        ? parsed.learnedInsights
        : cloneDefaults().learnedInsights,
      likedTrackIds: Array.isArray(parsed.likedTrackIds)
        ? parsed.likedTrackIds
        : cloneDefaults().likedTrackIds,
      privacy: {
        behavioralSensing:
          typeof parsed.privacy?.behavioralSensing === "boolean"
            ? parsed.privacy.behavioralSensing
            : DEFAULT_PERSISTED_STATE.privacy.behavioralSensing,
        saveEmotionalHistory:
          typeof parsed.privacy?.saveEmotionalHistory === "boolean"
            ? parsed.privacy.saveEmotionalHistory
            : DEFAULT_PERSISTED_STATE.privacy.saveEmotionalHistory,
      },
      tier: parsed.tier === "free" ? "free" : "premium",
      freeSessionsRemaining:
        typeof parsed.freeSessionsRemaining === "number"
          ? Math.max(0, Math.min(10, Math.round(parsed.freeSessionsRemaining)))
          : DEFAULT_PERSISTED_STATE.freeSessionsRemaining,
      weeklySessionLimit:
        typeof parsed.weeklySessionLimit === "number"
          ? Math.max(1, Math.round(parsed.weeklySessionLimit))
          : DEFAULT_PERSISTED_STATE.weeklySessionLimit,
    };
  } catch {
    return cloneDefaults();
  }
}

/** SSR-safe localStorage writer. */
export function saveAuraState(state: PersistedAuraState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private-browsing failures.
  }
}

/**
 * Clears saved emotional sessions and learned insights while preserving
 * Liked Songs, privacy settings, and tier state.
 */
export function clearEmotionalHistory(state: PersistedAuraState): PersistedAuraState {
  const next: PersistedAuraState = {
    ...state,
    savedSessions: [],
    learnedInsights: [],
  };
  saveAuraState(next);
  return next;
}

export interface DynamicSummaryInput {
  session: SessionConfig;
  durationMin?: number;
  elapsedTotalSec?: number;
  adaptationsCount?: number;
  isRecalibrated?: boolean;
  earlySkips?: number;
  likesCount?: number;
  completedPhases?: number;
}

export interface DynamicSummaryResult {
  durationMin: number;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  effectivenessPct: number;
  adaptationsCount: number;
  metrics: [
    { l: string; v: string; t: string },
    { l: string; v: string; t: string },
    { l: string; v: string; t: string },
  ];
}

function parseMinutes(label: string, fallback: number): number {
  const m = label.match(/\b(\d+)\s*(?:m|min)/i);
  if (m) {
    const val = Number(m[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return fallback;
}

/**
 * Computes context-accurate summary card metrics based on the actual session
 * archetype, duration, recalibration state, and telemetry signals.
 */
export function computeDynamicSummaryMetrics(input: DynamicSummaryInput): DynamicSummaryResult {
  const {
    session,
    durationMin: explicitDuration,
    adaptationsCount = 0,
    isRecalibrated = false,
    earlySkips = 0,
    likesCount = 0,
    completedPhases = 4,
  } = input;

  const durationMin = Math.max(
    15,
    Math.round(explicitDuration ?? parseMinutes(session.duration, session.defaultDurationMin)),
  );
  const completionRatio = Math.max(0.4, Math.min(1, completedPhases / 4));
  const sustainedMin = Math.max(
    6,
    Math.round(durationMin * completionRatio * (isRecalibrated ? 0.91 : 0.94)),
  );

  const rawEff =
    82 +
    (isRecalibrated ? 7 : 2) +
    Math.min(6, likesCount * 3) -
    Math.min(12, Math.max(0, earlySkips - (isRecalibrated ? 2 : 0)) * 3) +
    Math.round((completionRatio - 0.5) * 8);
  const effectivenessPct = Math.max(64, Math.min(97, rawEff));

  const primaryLabel = session.primaryMetricLabel || "SESSION TIME";
  const primaryValue = `${sustainedMin}m`;

  const subtitleByLabel: Record<string, string> = {
    "FOCUS TIME": "sustained attention",
    "CALM DEPTH": "low-arousal rest",
    DECOMPRESSION: "unhurried release",
    REFLECTION: "quiet stillness",
    "PEAK SUSTAINED": "steady output",
    "WARMTH HELD": "cozy continuity",
    "LIFT TIME": "bright momentum",
    "BREATH SPACE": "zero-lyric calm",
  };

  return {
    durationMin,
    primaryMetricLabel: primaryLabel,
    primaryMetricValue: primaryValue,
    effectivenessPct,
    adaptationsCount,
    metrics: [
      {
        l: primaryLabel,
        v: primaryValue,
        t: subtitleByLabel[primaryLabel] ?? "target state held",
      },
      {
        l: "EFFECTIVENESS",
        v: `${effectivenessPct}%`,
        t: isRecalibrated ? "after recalibration" : "vs your baseline",
      },
      {
        l: "ADAPTATIONS",
        v: String(adaptationsCount),
        t: adaptationsCount === 0 ? "steady arc held" : adaptationsCount === 1 ? "soft shift" : "felt seamless",
      },
    ],
  };
}
