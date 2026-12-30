export type AppTab = "home" | "search" | "library";

export type ActiveOverlay =
  | "none"
  | "input"
  | "composing"
  | "player"
  | "summary"
  | "create"
  | "profile"
  | "upsell";

export type LyricalDensity = "none" | "low" | "medium" | "high";

export type UserTier = "premium" | "free";

export type FamiliarityMode = "familiar" | "balanced" | "discovery";

export type PlaybackPace = "normal" | "demo";

export type PhaseKey = "settle" | "activate" | "flow" | "release";

export type Point = { x: number; y: number };

export interface PhaseOrbColors {
  primary: string;
  glow: string;
}

export type CoverMotif =
  | "rings"
  | "waves"
  | "horizon"
  | "grid"
  | "prism"
  | "vinyl"
  | "heart"
  | "orbit"
  | "bars"
  | "moon"
  | "mic";

export interface CoverStyle {
  /** CSS background gradient string — zero external image URLs. */
  background: string;
  accent: string;
  secondary: string;
  motif: CoverMotif;
  badge?: string;
  titleOverlay?: string;
  subtitleOverlay?: string;
  iconColor?: string;
}

export interface PhaseTrack {
  trackName: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  /** Normalized 0..1 intensity */
  energy: number;
  /** Normalized 0..1 emotional brightness */
  valence: number;
  /** Normalized 0..1 instrumental share */
  instrumentalness: number;
  lyricalDensity: LyricalDensity;
  lyricalReason: string;
  orchestrationCopy: string;
  orbOpacity: number;
  coverStyle: CoverStyle;
}

export interface PhaseConfig extends PhaseTrack {
  name: string;
  goal: string;
  altTrack: PhaseTrack;
}

export interface SessionConfig {
  id: string;
  sessionName: string;
  orbGlow: string;
  recalibratedOrbGlow: string;
  arcPath: string;
  recalibratedArcPath: string;
  subtitle: string;
  defaultDurationMin: number;
  duration: string;
  primaryMetricLabel: string;
  phases: [PhaseConfig, PhaseConfig, PhaseConfig, PhaseConfig];
  sessionIncludes: [string, string, string, string];
  orbGlowOpacity: number;
  composingOrchestration: string;
  intent: string;
  energyLabel: string;
  inputNarration: string;
  composingStatements: string[];
  adaptHeadline: string;
  adaptNarration: string;
  adaptBody: string;
  adaptInsights: string[];
  adaptActions: string[];
  reflection: string;
  recalibratedReflection: string;
  summaryLine: string;
  atmosphere: {
    input: string;
    composing: string;
    player: string;
    adapt: string;
    summary: string;
  };
}

/** @deprecated Use SessionConfig */
export type SessionProfile = SessionConfig;

export interface NormalTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  coverStyle: CoverStyle;
  isPodcast?: boolean;
  bpm?: number;
  energy?: number;
  valence?: number;
}

export interface SpotifyPlaylist {
  id: string;
  title: string;
  subtitle: string;
  category: "music" | "podcast" | "mix";
  coverStyle: CoverStyle;
  isLikedSongs?: boolean;
  tracks: NormalTrack[];
}

export interface BrowseCategory {
  id: string;
  title: string;
  color: string;
  accent: string;
  query: string;
}

export interface PlaybackState {
  mode: "none" | "aura" | "track";
  session: SessionConfig | null;
  track: NormalTrack | null;
  playlistTitle: string | null;
  phaseIndex: number;
  elapsedSec: number;
  isPlaying: boolean;
  isRecalibrated: boolean;
}

export type TelemetryEventType =
  | "track_start"
  | "early_skip"
  | "skip"
  | "rapid_skip_drift"
  | "track_liked"
  | "track_unliked"
  | "vibe_nudge"
  | "recalibration_applied"
  | "recalibration_undone"
  | "crisis_gate_triggered"
  | "session_saved"
  | "session_completed";

export interface TelemetryEvent {
  id: string;
  timestamp: number;
  type: TelemetryEventType;
  label: string;
  detail: string;
  phaseIndex?: number;
}

export interface RecalibrationRecord {
  reason: string;
  triggerType: "rapid_skips" | "nudge" | "manual";
  narration: string;
  insights: string[];
  actions: string[];
  appliedAtPhase: number;
  timestamp: number;
}

export interface SavedAuraSession {
  id: string;
  sessionName: string;
  intent: string;
  createdAtLabel: string;
  durationMin: number;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  effectivenessPct: number;
  adaptationsCount: number;
  outcome: string;
  arcPath: string;
  recalibratedArcPath?: string;
  wasRecalibrated: boolean;
  orbGlow: string;
  promptText: string;
}

export interface LearnedInsight {
  id: string;
  label: string;
  detail: string;
  confidence: string;
}

export interface PrivacySettings {
  behavioralSensing: boolean;
  saveEmotionalHistory: boolean;
}

export interface PersistedAuraState {
  savedSessions: SavedAuraSession[];
  learnedInsights: LearnedInsight[];
  likedTrackIds: string[];
  privacy: PrivacySettings;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
}

export interface CrisisHelpline {
  name: string;
  contact: string;
  region: string;
}

export interface CrisisCheckResult {
  triggered: boolean;
  level: "none" | "support";
  headline: string;
  body: string;
  helplines: CrisisHelpline[];
  groundingPrompt: string;
}

export interface LlmIntentJson {
  detected_emotion: string;
  confidence: number;
  safety_gate: "clear" | "support_triggered";
  session_archetype: string;
  target_state: string;
  duration_min: number;
  energy_trajectory: string;
  familiarity_mode: FamiliarityMode;
  lyrical_budget: {
    settle: LyricalDensity;
    activate: LyricalDensity;
    flow: LyricalDensity;
    release: LyricalDensity;
  };
  bpm_range: [number, number];
  recalibrated: boolean;
  phase_plan: Array<{
    phase: string;
    goal: string;
    track: string;
    artist: string;
    bpm: number;
    instrumentalness: number;
    lyrical_density: LyricalDensity;
  }>;
  orchestration_rationale: string;
  raw_prompt: string;
}

export interface SearchIntentMatch {
  matched: boolean;
  promptText: string;
  headline: string;
  suggestedSessionName: string;
}

export interface FlowContext {
  activeTab: AppTab;
  overlay: ActiveOverlay;
  playback: PlaybackState;
  familiarity: FamiliarityMode;
  pace: PlaybackPace;
  muted: boolean;
  privacy: PrivacySettings;
  tier: UserTier;
}
