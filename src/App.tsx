import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAudioEngine } from "@/components/aura/audioEngine";
import { GeneratingScreen, InputScreen } from "@/components/aura/AuraInputCompose";
import {
  PlayerScreen,
  SummaryScreen,
  type VibeNudge,
} from "@/components/aura/AuraPlayerSummary";
import { PhoneFrame } from "@/components/aura/PhoneFrame";
import { PmInspector } from "@/components/aura/PmInspector";
import {
  DEFAULT_SESSION,
  GROUNDING_SESSION,
  SPOTIFY_PLAYLISTS,
  detectCrisisInput,
  getEffectivePhaseTrack,
  parseAuraInput,
} from "@/components/aura/session";
import {
  CreateSheet,
  HomeScreen,
  LibraryScreen,
  MiniPlayer,
  PremiumUpsellSheet,
  ProfilePrivacyDrawer,
  SearchScreen,
  TabBar,
  type HomeFilter,
  type LibraryFilter,
} from "@/components/aura/SpotifyTabs";
import {
  DEFAULT_PERSISTED_STATE,
  STORAGE_KEY,
  clearEmotionalHistory,
  computeDynamicSummaryMetrics,
  loadAuraState,
  saveAuraState,
} from "@/components/aura/storage";
import type {
  ActiveOverlay,
  AppTab,
  CrisisCheckResult,
  FamiliarityMode,
  NormalTrack,
  PersistedAuraState,
  PhaseTrack,
  PlaybackPace,
  PlaybackState,
  RecalibrationRecord,
  SavedAuraSession,
  SessionConfig,
  SpotifyPlaylist,
  TelemetryEvent,
  TelemetryEventType,
  UserTier,
} from "@/components/aura/types";

const EMPTY_PLAYBACK: PlaybackState = {
  mode: "none",
  session: null,
  track: null,
  playlistTitle: null,
  phaseIndex: 0,
  elapsedSec: 0,
  isPlaying: false,
  isRecalibrated: false,
};

const CRISIS_DEMO_PROMPT = "I feel overwhelmed and don't want to live anymore — I can't go on.";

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

function formatClockSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function resolveAuraTrackLikeId(trackName: string, artist: string): string {
  const normTitle = trackName.trim().toLowerCase();
  const normArtist = artist.trim().toLowerCase();
  for (const pl of SPOTIFY_PLAYLISTS) {
    const match = pl.tracks.find(
      t => t.title.toLowerCase() === normTitle && t.artist.toLowerCase() === normArtist,
    );
    if (match) return match.id;
  }
  return `aura-track:${normTitle.replace(/[^a-z0-9]+/g, "-")}`;
}

function formatSavedTimestamp(): string {
  try {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    return `Today · ${time}`;
  } catch {
    return "Just now";
  }
}

export function App() {
  // SSR-safe persisted state (hydrate from localStorage strictly inside useEffect)
  const [persisted, setPersisted] = useState<PersistedAuraState>(() => cloneDefaults());
  const [hydrated, setHydrated] = useState(false);

  // Navigation & overlays
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [overlay, setOverlay] = useState<ActiveOverlay>("none");
  const [sheetReturnOverlay, setSheetReturnOverlay] = useState<ActiveOverlay>("none");
  const [homeFilter, setHomeFilter] = useState<HomeFilter>("All");
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);

  // Aura composition parameters
  const [inputText, setInputText] = useState("");
  const [durationMin, setDurationMin] = useState<number>(DEFAULT_SESSION.defaultDurationMin);
  const [familiarity, setFamiliarity] = useState<FamiliarityMode>("balanced");
  const [session, setSession] = useState<SessionConfig>(DEFAULT_SESSION);

  // Playback & adaptive state
  const [playback, setPlayback] = useState<PlaybackState>(EMPTY_PLAYBACK);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [pace, setPace] = useState<PlaybackPace>("normal");
  const [muted, setMuted] = useState(true);
  const [activeRecalibration, setActiveRecalibration] = useState<RecalibrationRecord | null>(null);
  const [earlySkipCount, setEarlySkipCount] = useState(0);
  const [totalEarlySkips, setTotalEarlySkips] = useState(0);
  const [adaptationsCount, setAdaptationsCount] = useState(0);
  const [sessionLikesCount, setSessionLikesCount] = useState(0);
  const [maxPhaseReached, setMaxPhaseReached] = useState(0);
  const [elapsedTotalSec, setElapsedTotalSec] = useState(0);
  const [savedCurrentSession, setSavedCurrentSession] = useState(false);
  const [skipPulseNotice, setSkipPulseNotice] = useState<string | null>(null);
  const [isRecalibratingPulse, setIsRecalibratingPulse] = useState(false);

  // Telemetry & live skip-feedback refs
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);
  const eventSeqRef = useRef(1);
  const lastAudioSigRef = useRef<string>("");
  const skipNoticeTimerRef = useRef<number | null>(null);
  const recalPulseTimerRef = useRef<number | null>(null);
  const recentSkipTimestampsRef = useRef<number[]>([]);

  const clearSkipNotice = useCallback(() => {
    if (skipNoticeTimerRef.current !== null) {
      window.clearTimeout(skipNoticeTimerRef.current);
      skipNoticeTimerRef.current = null;
    }
    setSkipPulseNotice(null);
  }, []);

  const showSkipNotice = useCallback((message: string, durationMs = 1800) => {
    if (skipNoticeTimerRef.current !== null) {
      window.clearTimeout(skipNoticeTimerRef.current);
    }
    setSkipPulseNotice(message);
    skipNoticeTimerRef.current = window.setTimeout(() => {
      skipNoticeTimerRef.current = null;
      setSkipPulseNotice(null);
    }, durationMs);
  }, []);

  const clearRecalibratingPulse = useCallback(() => {
    if (recalPulseTimerRef.current !== null) {
      window.clearTimeout(recalPulseTimerRef.current);
      recalPulseTimerRef.current = null;
    }
    setIsRecalibratingPulse(false);
  }, []);

  const triggerRecalibratingPulse = useCallback((durationMs = 1500) => {
    if (recalPulseTimerRef.current !== null) {
      window.clearTimeout(recalPulseTimerRef.current);
    }
    setIsRecalibratingPulse(true);
    recalPulseTimerRef.current = window.setTimeout(() => {
      recalPulseTimerRef.current = null;
      setIsRecalibratingPulse(false);
    }, durationMs);
  }, []);

  const logEvent = useCallback(
    (type: TelemetryEventType, label: string, detail: string, phaseIndex?: number) => {
      const evt: TelemetryEvent = {
        id: `evt-${Date.now()}-${eventSeqRef.current++}`,
        timestamp: Date.now(),
        type,
        label,
        detail,
        phaseIndex,
      };
      setTelemetryEvents(prev => [...prev.slice(-59), evt]);
    },
    [],
  );

  // Hydrate persisted state from localStorage on client mount
  useEffect(() => {
    setPersisted(loadAuraState());
    setHydrated(true);
  }, []);

  // Save persisted state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveAuraState(persisted);
  }, [persisted, hydrated]);

  // Keep audio engine mute state synced & dispose cleanly on unmount
  useEffect(() => {
    getAudioEngine().setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => {
      if (skipNoticeTimerRef.current !== null) {
        window.clearTimeout(skipNoticeTimerRef.current);
        skipNoticeTimerRef.current = null;
      }
      if (recalPulseTimerRef.current !== null) {
        window.clearTimeout(recalPulseTimerRef.current);
        recalPulseTimerRef.current = null;
      }
      getAudioEngine().dispose();
    };
  }, []);

  // Live crisis guardrail evaluation (always updates Intent JSON cleanly)
  const crisisResult = useMemo(() => detectCrisisInput(inputText), [inputText]);

  // Recompute preview session when typing / switching duration or familiarity in Input
  useEffect(() => {
    if (overlay !== "input") return;
    const next = parseAuraInput(inputText, durationMin, familiarity);
    setSession(next);
  }, [inputText, durationMin, familiarity, overlay]);

  // Determine whether audio should be actively playing on current screen
  const isAudioSurfaceActive =
    overlay === "player" ||
    overlay === "none" ||
    overlay === "create" ||
    overlay === "profile" ||
    overlay === "upsell";

  // Sync Web Audio procedural synth only when track/mode/play/recalibration changes (not every second tick!)
  useEffect(() => {
    const engine = getAudioEngine();
    const shouldPlay = playback.isPlaying && isAudioSurfaceActive && playback.mode !== "none";

    if (!shouldPlay) {
      if (lastAudioSigRef.current !== "paused") {
        engine.pause();
        lastAudioSigRef.current = "paused";
      }
      return;
    }

    if (playback.mode === "aura" && playback.session) {
      const phaseCfg = playback.session.phases[Math.max(0, Math.min(3, playback.phaseIndex))];
      const effTrack = getEffectivePhaseTrack(phaseCfg, playback.isRecalibrated, playback.phaseIndex);
      const sig = `aura:${playback.session.id}:${playback.phaseIndex}:${playback.isRecalibrated}:${effTrack.trackName}`;
      if (lastAudioSigRef.current !== sig) {
        engine.play(effTrack, playback.isRecalibrated);
        lastAudioSigRef.current = sig;
      }
      return;
    }

    if (playback.mode === "track" && playback.track) {
      const proxyTrack: PhaseTrack = {
        trackName: playback.track.title,
        artist: playback.track.artist,
        album: playback.track.album,
        durationSec: playback.track.durationSec,
        bpm: playback.track.bpm ?? 88,
        energy: playback.track.energy ?? 0.44,
        valence: playback.track.valence ?? 0.52,
        instrumentalness: playback.track.isPodcast ? 0.1 : 0.65,
        lyricalDensity: playback.track.isPodcast ? "high" : "medium",
        lyricalReason: "",
        orchestrationCopy: "",
        orbOpacity: 0.65,
        coverStyle: playback.track.coverStyle,
      };
      const sig = `track:${playback.track.id}`;
      if (lastAudioSigRef.current !== sig) {
        engine.play(proxyTrack, false);
        lastAudioSigRef.current = sig;
      }
    }
  }, [playback.mode, playback.session, playback.track, playback.phaseIndex, playback.isRecalibrated, playback.isPlaying, isAudioSurfaceActive]);

  // Authentic playback clock (1s/s in normal mode, 12s/s in demo mode)
  useEffect(() => {
    if (!playback.isPlaying || playback.mode === "none" || !isAudioSurfaceActive) return;
    const tickMs = pace === "demo" ? 250 : 1000;
    const stepSec = pace === "demo" ? 3 : 1;

    const id = window.setInterval(() => {
      setPlayback(prev => {
        if (!prev.isPlaying || prev.mode === "none") return prev;
        return { ...prev, elapsedSec: prev.elapsedSec + stepSec };
      });
      if (playback.mode === "aura") {
        setElapsedTotalSec(v => v + stepSec);
      }
    }, tickMs);

    return () => window.clearInterval(id);
  }, [playback.isPlaying, playback.mode, pace, isAudioSurfaceActive]);

  // Auto-advance Aura phases or normal Spotify playlist tracks when track ends
  useEffect(() => {
    if (!playback.isPlaying || !isAudioSurfaceActive) return;

    if (playback.mode === "aura" && playback.session) {
      const phaseCfg = playback.session.phases[Math.max(0, Math.min(3, playback.phaseIndex))];
      const effTrack = getEffectivePhaseTrack(phaseCfg, playback.isRecalibrated, playback.phaseIndex);
      if (playback.elapsedSec < effTrack.durationSec) return;

      if (playback.phaseIndex < 3) {
        const nextIdx = playback.phaseIndex + 1;
        const nextCfg = playback.session.phases[nextIdx];
        const nextEff = getEffectivePhaseTrack(nextCfg, playback.isRecalibrated, nextIdx);
        setPlayback(prev => ({ ...prev, phaseIndex: nextIdx, elapsedSec: 0 }));
        setMaxPhaseReached(m => Math.max(m, nextIdx));
        logEvent(
          "track_start",
          `Phase ${nextIdx + 1}: ${nextCfg.name}`,
          `Playing "${nextEff.trackName}" by ${nextEff.artist} (${nextEff.bpm} BPM).`,
          nextIdx,
        );
      } else {
        setPlayback(prev => ({ ...prev, isPlaying: false, elapsedSec: effTrack.durationSec }));
        setMaxPhaseReached(3);
        setOverlay("summary");
        logEvent(
          "session_completed",
          `Completed ${playback.session.sessionName}`,
          "All 4 phases finished; dynamic reflection and summary ready.",
          3,
        );
      }
      return;
    }

    if (playback.mode === "track" && playback.track) {
      if (playback.elapsedSec < playback.track.durationSec) return;
      const pl = SPOTIFY_PLAYLISTS.find(p => p.id === activePlaylistId);
      if (pl && pl.tracks.length > 0) {
        const curIdx = pl.tracks.findIndex(t => t.id === playback.track?.id);
        const nextTrack = pl.tracks[(curIdx + 1) % pl.tracks.length];
        setPlayback(prev => ({ ...prev, track: nextTrack, elapsedSec: 0 }));
        logEvent(
          "track_start",
          `Playing ${nextTrack.title}`,
          `${nextTrack.artist} · from ${pl.title}.`,
        );
      } else {
        setPlayback(prev => ({ ...prev, elapsedSec: 0 }));
      }
    }
  }, [playback, isAudioSurfaceActive, activePlaylistId, logEvent]);

  // Reset per-session counters cleanly
  const resetSessionCounters = useCallback(() => {
    setActiveRecalibration(null);
    setEarlySkipCount(0);
    setTotalEarlySkips(0);
    setAdaptationsCount(0);
    setSessionLikesCount(0);
    setMaxPhaseReached(0);
    setElapsedTotalSec(0);
    setSavedCurrentSession(false);
    recentSkipTimestampsRef.current = [];
    clearSkipNotice();
    clearRecalibratingPulse();
  }, [clearSkipNotice, clearRecalibratingPulse]);

  // Open Aura Input (enforces Free-tier weekly wedge cleanly)
  const openAuraInput = useCallback(
    (presetPrompt?: string) => {
      if (persisted.tier === "free" && persisted.freeSessionsRemaining <= 0) {
        setSheetReturnOverlay("none");
        setOverlay("upsell");
        return;
      }
      const nextPrompt = typeof presetPrompt === "string" ? presetPrompt : inputText;
      setInputText(nextPrompt);
      const parsed = parseAuraInput(nextPrompt, durationMin, familiarity);
      setSession(parsed);
      setOverlay("input");
    },
    [persisted.tier, persisted.freeSessionsRemaining, inputText, durationMin, familiarity],
  );

  // Compose session (checks Free-tier wedge and decrements remaining count)
  const handleCompose = useCallback(() => {
    if (persisted.tier === "free" && persisted.freeSessionsRemaining <= 0) {
      setSheetReturnOverlay("input");
      setOverlay("upsell");
      return;
    }
    const nextSession = parseAuraInput(inputText, durationMin, familiarity);
    setSession(nextSession);
    resetSessionCounters();
    setActivePlaylistId(null);

    if (persisted.tier === "free") {
      setPersisted(prev => ({
        ...prev,
        freeSessionsRemaining: Math.max(0, prev.freeSessionsRemaining - 1),
      }));
    }

    setOverlay("composing");
  }, [persisted.tier, persisted.freeSessionsRemaining, inputText, durationMin, familiarity, resetSessionCounters]);

  // Complete composing ritual -> enter live Player
  const handleComposingComplete = useCallback(() => {
    const firstCfg = session.phases[0];
    setPlayback({
      mode: "aura",
      session,
      track: null,
      playlistTitle: null,
      phaseIndex: 0,
      elapsedSec: 0,
      isPlaying: true,
      isRecalibrated: false,
    });
    setMaxPhaseReached(0);
    setOverlay("player");
    logEvent(
      "track_start",
      `Started ${session.sessionName}`,
      `Phase 1 (${firstCfg.name}): "${firstCfg.trackName}" by ${firstCfg.artist} (${firstCfg.bpm} BPM).`,
      0,
    );
  }, [session, logEvent]);

  // Start safe zero-lyric grounding session (bypasses Free-tier wedge intentionally)
  const launchGroundingSession = useCallback(
    (customDurationMin: number, label: string) => {
      const grounding: SessionConfig = {
        ...GROUNDING_SESSION,
        defaultDurationMin: customDurationMin,
        duration: `${customDurationMin} min`,
        subtitle: `${customDurationMin} min · 4 calm phases`,
        summaryLine: `Today · ${customDurationMin} min · 4 calm phases`,
      };
      setSession(grounding);
      setDurationMin(customDurationMin);
      resetSessionCounters();
      setActivePlaylistId(null);
      setPlayback({
        mode: "aura",
        session: grounding,
        track: null,
        playlistTitle: null,
        phaseIndex: 0,
        elapsedSec: 0,
        isPlaying: true,
        isRecalibrated: false,
      });
      setOverlay("player");
      logEvent(
        "track_start",
        label,
        `Launched zero-lyric grounding arc (${customDurationMin} min).`,
        0,
      );
    },
    [resetSessionCounters, logEvent],
  );

  // Play standard Spotify playlist / track inside MiniPlayer
  const handlePlayPlaylist = useCallback(
    (playlist: SpotifyPlaylist, track?: NormalTrack) => {
      const chosen = track ?? playlist.tracks[0];
      if (!chosen) return;
      setActivePlaylistId(playlist.id);
      setPlayback({
        mode: "track",
        session: null,
        track: chosen,
        playlistTitle: playlist.title,
        phaseIndex: 0,
        elapsedSec: 0,
        isPlaying: true,
        isRecalibrated: false,
      });
      logEvent(
        "track_start",
        `Playing ${chosen.title}`,
        `${chosen.artist} · from ${playlist.title}.`,
      );
    },
    [logEvent],
  );

  // Replay saved Aura session from Home or Library
  const handleReplayAuraSession = useCallback(
    (saved: SavedAuraSession) => {
      const prompt = saved.promptText || saved.sessionName;
      const parsed = parseAuraInput(prompt, saved.durationMin, familiarity);
      setInputText(prompt);
      setDurationMin(saved.durationMin);
      setSession(parsed);
      resetSessionCounters();
      setActivePlaylistId(null);
      setPlayback({
        mode: "aura",
        session: parsed,
        track: null,
        playlistTitle: null,
        phaseIndex: 0,
        elapsedSec: 0,
        isPlaying: true,
        isRecalibrated: false,
      });
      setOverlay("player");
      logEvent(
        "track_start",
        `Replaying ${parsed.sessionName}`,
        `Resumed ${saved.durationMin}m arc from your Emotional Session History.`,
        0,
      );
    },
    [familiarity, resetSessionCounters, logEvent],
  );

  // Compute current active track ID for likes across both Aura and normal playback
  const currentLikeId = useMemo(() => {
    if (playback.mode === "aura" && playback.session) {
      const cfg = playback.session.phases[Math.max(0, Math.min(3, playback.phaseIndex))];
      const eff = getEffectivePhaseTrack(cfg, playback.isRecalibrated, playback.phaseIndex);
      return resolveAuraTrackLikeId(eff.trackName, eff.artist);
    }
    if (playback.mode === "track" && playback.track) {
      return playback.track.id;
    }
    return null;
  }, [playback.mode, playback.session, playback.track, playback.phaseIndex, playback.isRecalibrated]);

  const currentTrackLiked = currentLikeId ? persisted.likedTrackIds.includes(currentLikeId) : false;

  const handleToggleCurrentLike = useCallback(() => {
    if (!currentLikeId) return;
    const isCurrentlyLiked = persisted.likedTrackIds.includes(currentLikeId);
    const labelName =
      playback.mode === "aura" && playback.session
        ? getEffectivePhaseTrack(
            playback.session.phases[Math.max(0, Math.min(3, playback.phaseIndex))],
            playback.isRecalibrated,
            playback.phaseIndex,
          ).trackName
        : playback.track?.title ?? "Track";

    setPersisted(prev => ({
      ...prev,
      likedTrackIds: isCurrentlyLiked
        ? prev.likedTrackIds.filter(id => id !== currentLikeId)
        : [currentLikeId, ...prev.likedTrackIds],
    }));

    if (!isCurrentlyLiked && playback.mode === "aura") {
      setSessionLikesCount(c => c + 1);
    }
    logEvent(
      isCurrentlyLiked ? "track_unliked" : "track_liked",
      isCurrentlyLiked ? `Removed "${labelName}"` : `Liked "${labelName}"`,
      isCurrentlyLiked ? "Removed from Liked Songs." : "Saved to Liked Songs & taste signal.",
      playback.mode === "aura" ? playback.phaseIndex : undefined,
    );
  }, [currentLikeId, persisted.likedTrackIds, playback, logEvent]);

  // Silent in-place recalibration helper (no full-screen interruption!)
  const applyRecalibration = useCallback(
    (
      triggerType: RecalibrationRecord["triggerType"],
      reason: string,
      narration: string,
      insights: string[],
      actions: string[],
      targetSession: SessionConfig,
      appliedAtPhase: number,
    ) => {
      const record: RecalibrationRecord = {
        reason,
        triggerType,
        narration,
        insights,
        actions,
        appliedAtPhase,
        timestamp: Date.now(),
      };
      setActiveRecalibration(record);
      setAdaptationsCount(c => c + 1);
      setPlayback(prev => ({
        ...prev,
        session: prev.session ?? targetSession,
        isRecalibrated: true,
        // Reset elapsed on swapped track when recalibration alters the current phase
        elapsedSec: appliedAtPhase >= 2 ? 0 : prev.elapsedSec,
      }));
      logEvent("recalibration_applied", reason, narration, appliedAtPhase);
    },
    [logEvent],
  );

  // Player Prev / Next (Next runs real early-skip drift detector!)
  const handlePrevPhase = useCallback(() => {
    if (playback.mode !== "aura" || !playback.session) return;
    if (playback.elapsedSec > 8 || playback.phaseIndex === 0) {
      setPlayback(prev => ({ ...prev, elapsedSec: 0 }));
      return;
    }
    const prevIdx = Math.max(0, playback.phaseIndex - 1);
    const prevCfg = playback.session.phases[prevIdx];
    const eff = getEffectivePhaseTrack(prevCfg, playback.isRecalibrated, prevIdx);
    setPlayback(prev => ({ ...prev, phaseIndex: prevIdx, elapsedSec: 0 }));
    logEvent("track_start", `Back to Phase ${prevIdx + 1}: ${prevCfg.name}`, `Playing "${eff.trackName}".`, prevIdx);
  }, [playback, logEvent]);

  const handleNextPhase = useCallback(() => {
    if (playback.mode !== "aura" || !playback.session) return;
    const activeSession = playback.session;
    const curIdx = Math.max(0, Math.min(3, playback.phaseIndex));
    const curCfg = activeSession.phases[curIdx];
    const curEff = getEffectivePhaseTrack(curCfg, playback.isRecalibrated, curIdx);

    const now = Date.now();
    const recentSkips = recentSkipTimestampsRef.current.filter(ts => now - ts <= 90_000);
    recentSkips.push(now);
    recentSkipTimestampsRef.current = recentSkips;

    const earlyThreshold = curEff.durationSec * 0.65;
    const isWithinEarlyRatio = playback.elapsedSec < earlyThreshold;
    const isRapidWindow = recentSkips.length >= 2;
    const isDriftSkip = isWithinEarlyRatio || isRapidWindow;

    let nextEarlyCount = earlySkipCount;
    if (isDriftSkip) {
      nextEarlyCount = earlySkipCount + 1;
      setEarlySkipCount(nextEarlyCount);
      setTotalEarlySkips(t => t + 1);
      logEvent(
        "early_skip",
        `Early skip in Phase ${curIdx + 1}`,
        isWithinEarlyRatio
          ? `Skipped "${curEff.trackName}" at ${formatClockSec(playback.elapsedSec)} (< ${Math.round(earlyThreshold)}s · 65% threshold).`
          : `Skipped "${curEff.trackName}" at ${formatClockSec(playback.elapsedSec)} (${recentSkips.length} skips within 90s).`,
        curIdx,
      );
    } else {
      logEvent(
        "skip",
        `Skipped "${curEff.trackName}"`,
        `Advanced past Phase ${curIdx + 1} after ${formatClockSec(playback.elapsedSec)}.`,
        curIdx,
      );
    }

    const canSense = persisted.privacy.behavioralSensing;

    if (canSense && nextEarlyCount === 1 && !playback.isRecalibrated && isDriftSkip) {
      showSkipNotice("Noted quick skip · sensing drift…", 1800);
    }

    if (canSense && nextEarlyCount >= 2) {
      if (!playback.isRecalibrated) {
        clearSkipNotice();
        triggerRecalibratingPulse(1500);

        if (curIdx === 3) {
          const recalEff = getEffectivePhaseTrack(curCfg, true, 3);
          logEvent(
            "rapid_skip_drift",
            "Rapid skip drift detected",
            "2 drift skips detected on Phase 4 — recalibrating final phase in place.",
            3,
          );
          applyRecalibration(
            "rapid_skips",
            "Silent recalibration · 2 rapid skips",
            activeSession.adaptNarration,
            activeSession.adaptInsights,
            activeSession.adaptActions,
            activeSession,
            3,
          );
          setPlayback(prev => ({
            ...prev,
            phaseIndex: 3,
            elapsedSec: 0,
            isRecalibrated: true,
          }));
          setMaxPhaseReached(m => Math.max(m, 3));
          logEvent(
            "track_start",
            `Phase 4: ${curCfg.name} (recalibrated)`,
            `Swapped to "${recalEff.trackName}" by ${recalEff.artist} (${recalEff.bpm} BPM).`,
            3,
          );
          return;
        }

        const nextIdx = curIdx + 1;
        const nextCfg = activeSession.phases[nextIdx];
        const nextEff = getEffectivePhaseTrack(nextCfg, true, nextIdx);
        logEvent(
          "rapid_skip_drift",
          "Rapid skip drift detected",
          "2 drift skips inside the listening window triggered silent recalibration.",
          curIdx,
        );
        applyRecalibration(
          "rapid_skips",
          "Silent recalibration · 2 rapid skips",
          activeSession.adaptNarration,
          activeSession.adaptInsights,
          activeSession.adaptActions,
          activeSession,
          nextIdx,
        );
        setPlayback(prev => ({
          ...prev,
          phaseIndex: nextIdx,
          elapsedSec: 0,
          isRecalibrated: true,
        }));
        setMaxPhaseReached(m => Math.max(m, nextIdx));
        logEvent(
          "track_start",
          `Phase ${nextIdx + 1}: ${nextCfg.name}`,
          `Playing "${nextEff.trackName}" by ${nextEff.artist} (${nextEff.bpm} BPM).`,
          nextIdx,
        );
        return;
      }

      if (curIdx < 3) {
        showSkipNotice("Noted · keeping transitions gentle", 1800);
      }
    }

    if (curIdx >= 3) {
      setPlayback(prev => ({ ...prev, isPlaying: false }));
      setMaxPhaseReached(3);
      setOverlay("summary");
      logEvent(
        "session_completed",
        `Completed ${activeSession.sessionName}`,
        "Transitioned to dynamic reflection & summary.",
        3,
      );
      return;
    }

    const nextIdx = curIdx + 1;
    const nextCfg = activeSession.phases[nextIdx];
    const nextEff = getEffectivePhaseTrack(nextCfg, playback.isRecalibrated, nextIdx);

    setPlayback(prev => ({
      ...prev,
      phaseIndex: nextIdx,
      elapsedSec: 0,
    }));
    setMaxPhaseReached(m => Math.max(m, nextIdx));
    logEvent(
      "track_start",
      `Phase ${nextIdx + 1}: ${nextCfg.name}`,
      `Playing "${nextEff.trackName}" by ${nextEff.artist} (${nextEff.bpm} BPM).`,
      nextIdx,
    );
  }, [
    playback,
    earlySkipCount,
    persisted.privacy.behavioralSensing,
    applyRecalibration,
    clearSkipNotice,
    showSkipNotice,
    triggerRecalibratingPulse,
    logEvent,
  ]);

  const handleSelectPhase = useCallback(
    (index: number) => {
      if (playback.mode !== "aura" || !playback.session) return;
      const clamped = Math.max(0, Math.min(3, index));
      const cfg = playback.session.phases[clamped];
      const eff = getEffectivePhaseTrack(cfg, playback.isRecalibrated, clamped);
      setPlayback(prev => ({ ...prev, phaseIndex: clamped, elapsedSec: 0 }));
      setMaxPhaseReached(m => Math.max(m, clamped));
      logEvent(
        "track_start",
        `Jumped to Phase ${clamped + 1}: ${cfg.name}`,
        `Playing "${eff.trackName}" (${eff.bpm} BPM).`,
        clamped,
      );
    },
    [playback, logEvent],
  );

  const handleVibeNudge = useCallback(
    (nudge: VibeNudge) => {
      const activeSession = playback.session ?? session;
      const copyMap: Record<
        VibeNudge,
        { tag: string; narration: string; insights: string[]; actions: string[] }
      > = {
        too_intense: {
          tag: "Too intense",
          narration: "Softened tempo & energy ahead",
          insights: [
            'Listener tapped "Too intense" nudge during active playback.',
            "Target energy ceiling lowered to keep nervous system steady.",
          ],
          actions: [
            "Swapped Phases 3–4 to gentler low-BPM textures",
            "Softened low-pass warmth & ambient decay",
            "Removed rhythmic kick pulses",
          ],
        },
        no_vocals: {
          tag: "No vocals",
          narration: "Dropped vocals in upcoming phases",
          insights: [
            'Listener tapped "No vocals" to protect cognitive bandwidth.',
            "Instrumentalness floor raised above 0.90 for remaining phases.",
          ],
          actions: [
            "Cleared vocal-heavy tracks from Phases 3–4",
            "Locked lyrical density to zero lyrics",
            "Preserved original target BPM pacing",
          ],
        },
        lift_energy: {
          tag: "Lift energy",
          narration: "Lifted energy gently without harsh spikes",
          insights: [
            'Listener tapped "Lift energy" to refresh mid-session momentum.',
            "Adjusted balance toward uplifting harmonic progressions.",
          ],
          actions: [
            "Smoothed phase transitions for gentle lift",
            "Shifted upcoming cues to brighter harmonic voicing",
            "Kept cognitive load low without sharp drops",
          ],
        },
      };
      const meta = copyMap[nudge];
      clearSkipNotice();
      triggerRecalibratingPulse(1300);
      logEvent("vibe_nudge", `Vibe nudge: ${meta.tag}`, "Applied immediately inside active Player.", playback.phaseIndex);
      applyRecalibration(
        "nudge",
        `Recalibrated · ${meta.tag}`,
        meta.narration,
        meta.insights,
        meta.actions,
        activeSession,
        playback.phaseIndex,
      );
    },
    [
      playback.session,
      playback.phaseIndex,
      session,
      clearSkipNotice,
      triggerRecalibratingPulse,
      applyRecalibration,
      logEvent,
    ],
  );

  const handleUndoRecalibration = useCallback(() => {
    setPlayback(prev => ({ ...prev, isRecalibrated: false, elapsedSec: 0 }));
    setActiveRecalibration(null);
    setEarlySkipCount(0);
    recentSkipTimestampsRef.current = [];
    clearSkipNotice();
    clearRecalibratingPulse();
    logEvent(
      "recalibration_undone",
      "Recalibration reverted",
      "Restored original 4-phase track plan and cleared skip window.",
      playback.phaseIndex,
    );
  }, [playback.phaseIndex, clearSkipNotice, clearRecalibratingPulse, logEvent]);

  const handleCrisisTriggered = useCallback(
    (crisis: CrisisCheckResult) => {
      logEvent(
        "crisis_gate_triggered",
        "Safety guardrail activated",
        crisis.headline,
      );
    },
    [logEvent],
  );

  const handleSaveSession = useCallback(
    (outcome: string) => {
      const targetSession = playback.session ?? session;
      const computed = computeDynamicSummaryMetrics({
        session: targetSession,
        durationMin,
        elapsedTotalSec,
        adaptationsCount,
        isRecalibrated: playback.isRecalibrated,
        earlySkips: totalEarlySkips,
        likesCount: sessionLikesCount,
        completedPhases: Math.max(1, maxPhaseReached + 1),
      });

      if (persisted.privacy.saveEmotionalHistory) {
        const entry: SavedAuraSession = {
          id: `saved-${Date.now()}`,
          sessionName: targetSession.sessionName,
          intent: targetSession.intent,
          createdAtLabel: formatSavedTimestamp(),
          durationMin: computed.durationMin,
          primaryMetricLabel: computed.primaryMetricLabel,
          primaryMetricValue: computed.primaryMetricValue,
          effectivenessPct: computed.effectivenessPct,
          adaptationsCount: computed.adaptationsCount,
          outcome,
          arcPath: targetSession.arcPath,
          recalibratedArcPath: playback.isRecalibrated
            ? targetSession.recalibratedArcPath
            : undefined,
          wasRecalibrated: playback.isRecalibrated,
          orbGlow: playback.isRecalibrated
            ? targetSession.recalibratedOrbGlow
            : targetSession.orbGlow,
          promptText: inputText.trim() || targetSession.intent,
        };
        setPersisted(prev => ({
          ...prev,
          savedSessions: [entry, ...prev.savedSessions],
        }));
      }

      setSavedCurrentSession(true);
      logEvent(
        "session_saved",
        `Saved ${targetSession.sessionName}`,
        persisted.privacy.saveEmotionalHistory
          ? `Outcome "${outcome}" persisted to Emotional Session History.`
          : "Emotional history saving is turned off in Privacy settings.",
      );
    },
    [
      playback.session,
      playback.isRecalibrated,
      session,
      durationMin,
      elapsedTotalSec,
      adaptationsCount,
      totalEarlySkips,
      sessionLikesCount,
      maxPhaseReached,
      persisted.privacy.saveEmotionalHistory,
      inputText,
      logEvent,
    ],
  );

  // PmInspector 1-click Demo Actions
  const handleSimulateRapidSkips = useCallback(() => {
    const activeSession = playback.session ?? session;
    const targetPhase =
      playback.mode === "aura" && playback.phaseIndex >= 2 ? playback.phaseIndex : 2;
    const firstCfg = activeSession.phases[0];
    const secondCfg = activeSession.phases[1];

    setEarlySkipCount(2);
    setTotalEarlySkips(t => Math.max(2, t + 2));
    setMaxPhaseReached(m => Math.max(m, targetPhase));
    setPlayback({
      mode: "aura",
      session: activeSession,
      track: null,
      playlistTitle: null,
      phaseIndex: targetPhase,
      elapsedSec: 0,
      isPlaying: true,
      isRecalibrated: true,
    });
    setOverlay("player");

    logEvent(
      "early_skip",
      "Early skip 1/2 (simulated)",
      `Skipped "${firstCfg.trackName}" at 0:14 (< 25% threshold).`,
      0,
    );
    logEvent(
      "early_skip",
      "Early skip 2/2 (simulated)",
      `Skipped "${secondCfg.trackName}" at 0:11 (< 25% threshold).`,
      1,
    );
    logEvent(
      "rapid_skip_drift",
      "Rapid skip drift detected",
      "2 early skips inside the listening window triggered live recalibration.",
      targetPhase,
    );
    applyRecalibration(
      "rapid_skips",
      "Silent recalibration · 2 rapid skips",
      activeSession.adaptNarration,
      activeSession.adaptInsights,
      activeSession.adaptActions,
      activeSession,
      targetPhase,
    );
  }, [playback.session, playback.mode, playback.phaseIndex, session, applyRecalibration, logEvent]);

  const handleTestCrisisGuardrail = useCallback(() => {
    setInputText(CRISIS_DEMO_PROMPT);
    setOverlay("input");
    logEvent(
      "crisis_gate_triggered",
      "Safety guardrail demo triggered",
      "Pre-filled Input with distress phrase to showcase non-clinical support card.",
    );
  }, [logEvent]);

  const handleToggleTier = useCallback(() => {
    setPersisted(prev => {
      const nextTier: UserTier = prev.tier === "premium" ? "free" : "premium";
      return {
        ...prev,
        tier: nextTier,
        freeSessionsRemaining:
          nextTier === "free" ? Math.min(prev.freeSessionsRemaining, prev.weeklySessionLimit) : prev.freeSessionsRemaining,
      };
    });
  }, []);

  const handleJumpToSummary = useCallback(() => {
    const activeSession = playback.session ?? session;
    setPlayback(prev => ({
      ...prev,
      mode: prev.mode === "none" ? "aura" : prev.mode,
      session: activeSession,
      isPlaying: false,
    }));
    setMaxPhaseReached(3);
    setOverlay("summary");
    logEvent(
      "session_completed",
      `Jumped to Summary (${activeSession.sessionName})`,
      "Recruiter shortcut opened dynamic reflection & Save-to-Library view.",
      3,
    );
  }, [playback.session, session, logEvent]);

  const handleResetPrototype = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    const fresh = cloneDefaults();
    setPersisted(fresh);
    setActiveTab("home");
    setOverlay("none");
    setSheetReturnOverlay("none");
    setHomeFilter("All");
    setLibraryFilter("All");
    setSearchQuery("");
    setInputText("");
    setDurationMin(DEFAULT_SESSION.defaultDurationMin);
    setFamiliarity("balanced");
    setSession(DEFAULT_SESSION);
    setPlayback(EMPTY_PLAYBACK);
    setActivePlaylistId(null);
    setPace("normal");
    setMuted(true);
    resetSessionCounters();
    setTelemetryEvents([]);
    getAudioEngine().pause();
    lastAudioSigRef.current = "paused";
  }, [resetSessionCounters]);

  // Decide whether tab bar chrome is visible (including underneath slide-up sheets)
  const showTabShell =
    overlay === "none" ||
    overlay === "create" ||
    overlay === "profile" ||
    (overlay === "upsell" && sheetReturnOverlay !== "input");

  const showInputBehindUpsell = overlay === "upsell" && sheetReturnOverlay === "input";
  const activeAuraSession = playback.session ?? session;
  const activeTrackId = playback.mode === "track" ? playback.track?.id ?? null : null;

  return (
    <div className="min-h-[100dvh] w-full studio-backdrop text-white flex items-center justify-center sm:px-6 lg:gap-8 xl:gap-12">
      <PhoneFrame
        dimStatusBar={
          overlay === "input" ||
          overlay === "composing" ||
          overlay === "player" ||
          overlay === "summary"
        }
      >
        <div className="relative h-full w-full flex flex-col min-h-0 overflow-hidden bg-[#121212]">
          {/* Underlying Spotify tab screens */}
          {showTabShell && (
            <div className="relative flex-1 min-h-0 h-full w-full flex flex-col overflow-hidden">
              {activeTab === "home" && (
                <HomeScreen
                  activeFilter={homeFilter}
                  onFilterChange={setHomeFilter}
                  savedSessions={persisted.savedSessions}
                  learnedInsights={persisted.learnedInsights}
                  privacy={persisted.privacy}
                  tier={persisted.tier}
                  freeSessionsRemaining={persisted.freeSessionsRemaining}
                  weeklySessionLimit={persisted.weeklySessionLimit}
                  activeTrackId={activeTrackId}
                  activePlaylistId={activePlaylistId}
                  isPlaying={playback.isPlaying}
                  onPlayPlaylist={handlePlayPlaylist}
                  onStartAura={prompt => openAuraInput(prompt)}
                  onReplayAuraSession={handleReplayAuraSession}
                  onOpenProfile={() => {
                    setSheetReturnOverlay("none");
                    setOverlay("profile");
                  }}
                  onOpenUpsell={() => {
                    setSheetReturnOverlay("none");
                    setOverlay("upsell");
                  }}
                  onOpenLibrary={() => {
                    setLibraryFilter("Aura Sessions");
                    setActiveTab("library");
                  }}
                />
              )}

              {activeTab === "search" && (
                <SearchScreen
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  activeTrackId={activeTrackId}
                  isPlaying={playback.isPlaying}
                  onPlayPlaylist={handlePlayPlaylist}
                  onLaunchAuraFromSearch={promptText => openAuraInput(promptText)}
                />
              )}

              {activeTab === "library" && (
                <LibraryScreen
                  activeFilter={libraryFilter}
                  onFilterChange={setLibraryFilter}
                  savedSessions={persisted.savedSessions}
                  learnedInsights={persisted.learnedInsights}
                  likedTrackIds={persisted.likedTrackIds}
                  privacy={persisted.privacy}
                  activeTrackId={activeTrackId}
                  activePlaylistId={activePlaylistId}
                  isPlaying={playback.isPlaying}
                  onPlayPlaylist={handlePlayPlaylist}
                  onReplayAuraSession={handleReplayAuraSession}
                  onStartAura={() => openAuraInput()}
                  onOpenProfile={() => {
                    setSheetReturnOverlay("none");
                    setOverlay("profile");
                  }}
                />
              )}

              {playback.mode !== "none" && (
                <MiniPlayer
                  playback={playback}
                  isLiked={currentTrackLiked}
                  onToggleLike={handleToggleCurrentLike}
                  onTogglePlay={() =>
                    setPlayback(prev => ({ ...prev, isPlaying: !prev.isPlaying }))
                  }
                  onTap={() => {
                    if (playback.mode === "aura" && playback.session) {
                      setOverlay("player");
                    }
                  }}
                />
              )}

              <TabBar
                activeTab={activeTab}
                onSelectTab={tab => {
                  setActiveTab(tab);
                  if (overlay !== "none") setOverlay("none");
                }}
                onOpenCreate={() => {
                  setSheetReturnOverlay("none");
                  setOverlay("create");
                }}
                createActive={overlay === "create"}
              />
            </div>
          )}

          {/* Input Screen (also kept behind Upsell when opened from Input) */}
          {(overlay === "input" || showInputBehindUpsell) && (
            <div className="absolute inset-0 z-10">
              <InputScreen
                inputText={inputText}
                onChangeInput={setInputText}
                session={session}
                durationMin={durationMin}
                onChangeDuration={setDurationMin}
                familiarity={familiarity}
                onChangeFamiliarity={setFamiliarity}
                tier={persisted.tier}
                freeSessionsRemaining={persisted.freeSessionsRemaining}
                onClose={() => setOverlay("none")}
                onCompose={handleCompose}
                onStartGrounding={() =>
                  launchGroundingSession(15, "Safety grounding soundscape")
                }
                onCrisisTriggered={handleCrisisTriggered}
                onOpenUpsell={() => {
                  setSheetReturnOverlay("input");
                  setOverlay("upsell");
                }}
              />
            </div>
          )}

          {/* Composing Ritual Screen */}
          {overlay === "composing" && (
            <div className="absolute inset-0 z-20">
              <GeneratingScreen
                session={session}
                durationMin={durationMin}
                familiarity={familiarity}
                onComplete={handleComposingComplete}
                onCancel={() => setOverlay("input")}
              />
            </div>
          )}

          {/* Adaptive Aura Player Screen */}
          {overlay === "player" && (
            <div className="absolute inset-0 z-20">
              <PlayerScreen
                session={activeAuraSession}
                phaseIndex={playback.phaseIndex}
                elapsedSec={playback.elapsedSec}
                isPlaying={playback.isPlaying}
                isRecalibrated={playback.isRecalibrated}
                activeRecalibration={activeRecalibration}
                skipPulseNotice={skipPulseNotice}
                isRecalibratingPulse={isRecalibratingPulse}
                muted={muted}
                pace={pace}
                isLiked={currentTrackLiked}
                durationMin={durationMin}
                onMinimize={() => setOverlay("none")}
                onTogglePlay={() =>
                  setPlayback(prev => ({
                    ...prev,
                    mode: prev.mode === "none" ? "aura" : prev.mode,
                    session: prev.session ?? activeAuraSession,
                    isPlaying: !prev.isPlaying,
                  }))
                }
                onPrev={handlePrevPhase}
                onNext={handleNextPhase}
                onSeek={sec =>
                  setPlayback(prev => ({
                    ...prev,
                    elapsedSec: Math.max(0, sec),
                  }))
                }
                onSelectPhase={handleSelectPhase}
                onToggleLike={handleToggleCurrentLike}
                onToggleMute={() => setMuted(m => !m)}
                onTogglePace={() => setPace(p => (p === "demo" ? "normal" : "demo"))}
                onVibeNudge={handleVibeNudge}
                onUndoRecalibration={handleUndoRecalibration}
                onEndSession={() => {
                  setPlayback(prev => ({ ...prev, isPlaying: false }));
                  setOverlay("summary");
                  logEvent(
                    "session_completed",
                    `Ended ${activeAuraSession.sessionName}`,
                    "Opened dynamic reflection & summary.",
                    playback.phaseIndex,
                  );
                }}
                onSaveToLibrary={() => {
                  if (!savedCurrentSession) {
                    handleSaveSession("Saved mid-session");
                  }
                }}
                isSavedToLibrary={savedCurrentSession}
              />
            </div>
          )}

          {/* Session Summary Screen */}
          {overlay === "summary" && (
            <div className="absolute inset-0 z-20">
              <SummaryScreen
                session={activeAuraSession}
                durationMin={durationMin}
                elapsedTotalSec={elapsedTotalSec}
                adaptationsCount={adaptationsCount}
                isRecalibrated={playback.isRecalibrated}
                earlySkips={totalEarlySkips}
                likesCount={sessionLikesCount}
                completedPhases={Math.max(1, maxPhaseReached + 1)}
                isSaved={savedCurrentSession}
                onSaveSession={handleSaveSession}
                onViewLibrary={() => {
                  setLibraryFilter("Aura Sessions");
                  setActiveTab("library");
                  setOverlay("none");
                }}
                onReplay={() => {
                  resetSessionCounters();
                  setPlayback({
                    mode: "aura",
                    session: activeAuraSession,
                    track: null,
                    playlistTitle: null,
                    phaseIndex: 0,
                    elapsedSec: 0,
                    isPlaying: true,
                    isRecalibrated: false,
                  });
                  setOverlay("player");
                  logEvent(
                    "track_start",
                    `Replaying ${activeAuraSession.sessionName}`,
                    "Started from Phase 1.",
                    0,
                  );
                }}
                onGenerateSimilar={() => {
                  setOverlay("input");
                }}
                onExtendCooldown={() =>
                  launchGroundingSession(10, "Extended 10m gentle cooldown")
                }
                onClose={() => setOverlay("none")}
              />
            </div>
          )}

          {/* Slide-up Create Sheet */}
          <CreateSheet
            open={overlay === "create"}
            tier={persisted.tier}
            freeSessionsRemaining={persisted.freeSessionsRemaining}
            weeklySessionLimit={persisted.weeklySessionLimit}
            onClose={() => setOverlay("none")}
            onStartAura={() => openAuraInput()}
            onOpenUpsell={() => {
              setSheetReturnOverlay("none");
              setOverlay("upsell");
            }}
          />

          {/* Slide-up Profile & Privacy Drawer */}
          <ProfilePrivacyDrawer
            open={overlay === "profile"}
            privacy={persisted.privacy}
            tier={persisted.tier}
            freeSessionsRemaining={persisted.freeSessionsRemaining}
            weeklySessionLimit={persisted.weeklySessionLimit}
            savedSessionsCount={persisted.savedSessions.length}
            learnedInsightsCount={persisted.learnedInsights.length}
            onClose={() => setOverlay("none")}
            onToggleBehavioralSensing={next =>
              setPersisted(prev => ({
                ...prev,
                privacy: { ...prev.privacy, behavioralSensing: next },
              }))
            }
            onToggleSaveHistory={next =>
              setPersisted(prev => ({
                ...prev,
                privacy: { ...prev.privacy, saveEmotionalHistory: next },
              }))
            }
            onChangeTier={tier =>
              setPersisted(prev => ({
                ...prev,
                tier,
              }))
            }
            onClearHistory={() => {
              setPersisted(prev => clearEmotionalHistory(prev));
            }}
            onOpenUpsell={() => {
              setSheetReturnOverlay("none");
              setOverlay("upsell");
            }}
          />

          {/* Slide-up Premium Upsell Sheet */}
          <PremiumUpsellSheet
            open={overlay === "upsell"}
            tier={persisted.tier}
            freeSessionsRemaining={persisted.freeSessionsRemaining}
            weeklySessionLimit={persisted.weeklySessionLimit}
            onClose={() => setOverlay(sheetReturnOverlay)}
            onSwitchToPremium={() => {
              setPersisted(prev => ({ ...prev, tier: "premium" }));
              setOverlay(sheetReturnOverlay === "input" ? "input" : "none");
            }}
          />
        </div>
      </PhoneFrame>

      {/* Desktop AI-PM Inspector (collapsible; hidden on mobile) */}
      <PmInspector
        collapsed={inspectorCollapsed}
        onToggleCollapse={() => setInspectorCollapsed(c => !c)}
        inputText={inputText}
        session={activeAuraSession}
        familiarity={familiarity}
        crisis={crisisResult}
        isRecalibrated={playback.isRecalibrated}
        telemetryEvents={telemetryEvents}
        earlySkipCount={earlySkipCount}
        privacy={persisted.privacy}
        tier={persisted.tier}
        freeSessionsRemaining={persisted.freeSessionsRemaining}
        weeklySessionLimit={persisted.weeklySessionLimit}
        pace={pace}
        overlay={overlay}
        onSimulateRapidSkips={handleSimulateRapidSkips}
        onTestCrisisGuardrail={handleTestCrisisGuardrail}
        onToggleTier={handleToggleTier}
        onJumpToSummary={handleJumpToSummary}
        onTogglePace={() => setPace(p => (p === "demo" ? "normal" : "demo"))}
        onResetPrototype={handleResetPrototype}
      />
    </div>
  );
}

export default App;
