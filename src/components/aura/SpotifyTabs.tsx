import { useEffect, useMemo, useRef, useState } from "react";
import {
  AddCircleIcon,
  CheckCircleIcon,
  ChevronRight,
  CloseIcon,
  CrownIcon,
  HomeFilledIcon,
  HomeIcon,
  LibraryFilledIcon,
  LibraryIcon,
  ListMusicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  SearchFilledIcon,
  SearchIcon,
  ShieldIcon,
  SparkIcon,
  SparklesFilledIcon,
  TrashIcon,
  UsersIcon,
} from "./icons";
import {
  BROWSE_CATEGORIES,
  HOME_MOOD_PRESETS,
  SPOTIFY_PLAYLISTS,
  detectSearchEmotionalIntent,
  getEffectivePhaseTrack,
  getPhase,
} from "./session";
import {
  AuraSessionThumb,
  CoverArt,
  LikedSongsArt,
  MiniArcPreview,
} from "./SpotifyArt";
import type {
  AppTab,
  LearnedInsight,
  NormalTrack,
  PlaybackState,
  PrivacySettings,
  SavedAuraSession,
  SpotifyPlaylist,
  UserTier,
} from "./types";

/* -------------------------------------------------------------------------- */
/*                               Shared Helpers                               */
/* -------------------------------------------------------------------------- */

export type HomeFilter = "All" | "Music" | "Podcasts" | "Aura";
export type LibraryFilter = "All" | "Aura Sessions" | "Playlists" | "Liked";

const HOME_FILTERS: HomeFilter[] = ["All", "Music", "Podcasts", "Aura"];
const LIBRARY_FILTERS: LibraryFilter[] = [
  "All",
  "Aura Sessions",
  "Playlists",
  "Liked",
];

const QUICK_ACCESS_IDS = [
  "liked-songs",
  "discover-weekly",
  "daily-mix-1",
  "chill-hits",
  "lofi-beats",
  "focus-flow",
];

const MADE_FOR_YOU_IDS = [
  "discover-weekly",
  "daily-mix-1",
  "daily-mix-2",
  "daily-mix-3",
  "on-repeat",
  "release-radar",
];

const RECENTLY_PLAYED_IDS = [
  "chill-hits",
  "lofi-beats",
  "focus-flow",
  "late-night-tapes",
  "ambient-works-ii",
  "slow-mornings",
  "night-drive",
];

const MOOD_SEARCH_HINTS = ["anxious", "focus", "burned out", "sleep"];

const INTENT_PLAYLIST_IDS: Record<string, string[]> = {
  "Midnight Recovery Session": [
    "daily-mix-3",
    "ambient-works-ii",
    "late-night-tapes",
    "lofi-beats",
  ],
  "Deep Focus Recovery Arc": [
    "focus-flow",
    "lofi-beats",
    "daily-mix-1",
    "ambient-works-ii",
  ],
  "Emotional Decompression Arc": [
    "chill-hits",
    "ambient-works-ii",
    "slow-mornings",
    "daily-mix-2",
  ],
  "Soft Reflection Session": [
    "daily-mix-2",
    "late-night-tapes",
    "slow-mornings",
    "chill-hits",
  ],
  "High Energy Reset": [
    "night-drive",
    "on-repeat",
    "release-radar",
    "discover-weekly",
  ],
  "Velvet Warmth Session": [
    "chill-hits",
    "slow-mornings",
    "daily-mix-2",
    "lofi-beats",
  ],
};

function formatCompactDate(label: string): string {
  return label
    .replace(/\bYesterday\b/i, "Yest")
    .replace(/\bdays ago\b/i, "d ago")
    .replace(/\bToday\b/i, "Today");
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getAllUniqueTracks(): Array<{ track: NormalTrack; playlist: SpotifyPlaylist }> {
  const seen = new Set<string>();
  const list: Array<{ track: NormalTrack; playlist: SpotifyPlaylist }> = [];
  for (const playlist of SPOTIFY_PLAYLISTS) {
    for (const track of playlist.tracks) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        list.push({ track, playlist });
      }
    }
  }
  return list;
}

function PlayingBars({ active = true }: { active?: boolean }) {
  const heights = [0.55, 0.95, 0.72, 0.48];
  return (
    <span
      className="inline-flex items-end gap-[2px] h-[12px] shrink-0"
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[2.2px] rounded-full bg-[#1ED760] origin-bottom ${
            active ? "animate-wave" : ""
          }`}
          style={{
            height: `${Math.round(h * 12)}px`,
            animationDelay: active ? `${i * 180}ms` : undefined,
            animationDuration: active ? `${0.85 + i * 0.14}s` : undefined,
          }}
        />
      ))}
    </span>
  );
}

function AuraWaveBadge() {
  const bars = [
    { h: 6, delay: "0ms" },
    { h: 12, delay: "140ms" },
    { h: 16, delay: "260ms" },
    { h: 10, delay: "390ms" },
    { h: 7, delay: "520ms" },
  ];
  return (
    <span
      className="inline-flex items-center gap-[2.5px] h-4 shrink-0"
      aria-hidden="true"
    >
      {bars.map((b, idx) => (
        <span
          key={idx}
          className="w-[2.5px] rounded-full bg-[#1ED760]/85 animate-wave"
          style={{
            height: `${b.h}px`,
            animationDelay: b.delay,
            animationDuration: "1.15s",
          }}
        />
      ))}
    </span>
  );
}

function AvatarButton({
  onClick,
  ariaLabel = "Open profile and Aura privacy settings",
}: {
  onClick: () => void;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="h-8 w-8 rounded-full bg-[#E89878] text-[#121212] text-[13px] font-bold flex items-center justify-center shrink-0 active:scale-95 transition-transform hover:brightness-105 cursor-pointer"
    >
      R
    </button>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[28px] w-[48px] shrink-0 rounded-full transition-colors duration-200 cursor-pointer ${
        checked ? "bg-[#1ED760]" : "bg-[#3E3E3E]"
      }`}
    >
      <span
        className={`absolute top-[3px] left-[3px] h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-[20px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function InsightsCard({
  insights,
  compact = false,
}: {
  insights: LearnedInsight[];
  compact?: boolean;
}) {
  if (!insights.length) return null;
  return (
    <div className="rounded-[12px] bg-[#181818] border border-white/[0.06] p-4">
      <div className="flex items-center gap-2 mb-3">
        <SparkIcon className="w-4 h-4 text-[#1ED760]" />
        <h3 className="text-[14px] font-bold text-white tracking-tight">
          What Aura Learned
        </h3>
      </div>
      <div className={compact ? "space-y-2.5" : "space-y-3"}>
        {insights.map((insight) => (
          <div
            key={insight.id}
            className="flex flex-col gap-0.5 pb-2.5 last:pb-0 border-b border-white/[0.06] last:border-b-0"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-semibold text-white leading-snug">
                {insight.label}
              </p>
              <span className="shrink-0 rounded-full bg-[#242424] px-2 py-0.5 text-[10px] font-medium text-[#B3B3B3]">
                {insight.confidence}
              </span>
            </div>
            <p className="text-[12px] text-[#B3B3B3] leading-relaxed">
              {insight.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuraSessionHistoryRow({
  saved,
  onReplay,
}: {
  saved: SavedAuraSession;
  onReplay: (saved: SavedAuraSession) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onReplay(saved)}
      className="w-full text-left rounded-[12px] bg-[#181818] hover:bg-[#222222] active:scale-[0.99] transition-all border border-white/[0.06] p-3.5 cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <MiniArcPreview
          arcPath={saved.arcPath}
          recalibratedArcPath={
            saved.wasRecalibrated ? saved.recalibratedArcPath : undefined
          }
          glow={saved.orbGlow}
          className="w-[74px] h-[46px] shrink-0 border border-white/[0.05]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13.5px] font-bold text-white truncate">
              {saved.sessionName}
            </p>
            <span className="text-[11px] font-semibold text-[#1ED760] shrink-0 tabular-nums">
              {saved.effectivenessPct}%
            </span>
          </div>
          <p className="text-[11px] text-[#B3B3B3] mt-0.5 truncate">
            {saved.createdAtLabel} · {saved.durationMin}m
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="rounded-full bg-[#242424] px-2 py-0.5 text-[10px] font-medium text-white/90 tabular-nums">
              {saved.primaryMetricLabel}: {saved.primaryMetricValue}
            </span>
            <span className="rounded-full bg-[#242424] px-2 py-0.5 text-[10px] font-medium text-[#B3B3B3] tabular-nums">
              {saved.adaptationsCount === 0
                ? "Steady arc"
                : `${saved.adaptationsCount} adapted`}
            </span>
            {saved.wasRecalibrated && (
              <span className="rounded-full bg-[#1ED760]/15 px-2 py-0.5 text-[10px] font-semibold text-[#1ED760]">
                Recalibrated
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/[0.05]">
        <p className="text-[11.5px] text-[#B3B3B3] line-clamp-1">
          {saved.outcome}
        </p>
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-white/90 shrink-0">
          Replay
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 HomeScreen                                 */
/* -------------------------------------------------------------------------- */

export interface HomeScreenProps {
  activeFilter?: HomeFilter;
  onFilterChange?: (filter: HomeFilter) => void;
  savedSessions: SavedAuraSession[];
  learnedInsights: LearnedInsight[];
  privacy: PrivacySettings;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
  activeTrackId?: string | null;
  activePlaylistId?: string | null;
  isPlaying?: boolean;
  onPlayPlaylist: (playlist: SpotifyPlaylist, track?: NormalTrack) => void;
  onStartAura: (presetPrompt?: string) => void;
  onReplayAuraSession: (saved: SavedAuraSession) => void;
  onOpenProfile: () => void;
  onOpenUpsell: () => void;
  onOpenLibrary?: () => void;
}

export function HomeScreen({
  activeFilter: controlledFilter,
  onFilterChange,
  savedSessions,
  learnedInsights,
  privacy,
  tier,
  freeSessionsRemaining,
  weeklySessionLimit,
  activeTrackId,
  activePlaylistId,
  isPlaying = false,
  onPlayPlaylist,
  onStartAura,
  onReplayAuraSession,
  onOpenProfile,
  onOpenUpsell,
  onOpenLibrary,
}: HomeScreenProps) {
  const [internalFilter, setInternalFilter] = useState<HomeFilter>("All");
  const filter = controlledFilter ?? internalFilter;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [filter]);

  const setFilter = (next: HomeFilter) => {
    setInternalFilter(next);
    onFilterChange?.(next);
  };

  const playlistMap = useMemo(() => {
    const map = new Map<string, SpotifyPlaylist>();
    for (const p of SPOTIFY_PLAYLISTS) map.set(p.id, p);
    return map;
  }, []);

  const podcasts = useMemo(
    () => SPOTIFY_PLAYLISTS.filter((p) => p.category === "podcast"),
    [],
  );

  const quickAccess = useMemo(() => {
    if (filter === "Podcasts") return podcasts;
    return QUICK_ACCESS_IDS.map((id) => playlistMap.get(id)).filter(
      (p): p is SpotifyPlaylist => Boolean(p),
    );
  }, [filter, playlistMap, podcasts]);

  const madeForYou = useMemo(
    () =>
      MADE_FOR_YOU_IDS.map((id) => playlistMap.get(id)).filter(
        (p): p is SpotifyPlaylist => Boolean(p),
      ),
    [playlistMap],
  );

  const recentlyPlayed = useMemo(() => {
    if (filter === "Podcasts") return podcasts;
    return RECENTLY_PLAYED_IDS.map((id) => playlistMap.get(id)).filter(
      (p): p is SpotifyPlaylist => Boolean(p),
    );
  }, [filter, playlistMap, podcasts]);

  const topInsight =
    privacy.saveEmotionalHistory && learnedInsights.length > 0
      ? learnedInsights[0]
      : null;

  const showHistory =
    privacy.saveEmotionalHistory && savedSessions.length > 0;

  const presetEntries = Object.entries(HOME_MOOD_PRESETS);

  const renderAuraCard = (expanded: boolean) => (
    <section
      aria-label="Aura adaptive listening"
      className={`rounded-[14px] overflow-hidden border border-white/[0.08] ${
        expanded ? "p-4" : "p-3.5"
      }`}
      style={{
        background:
          "linear-gradient(155deg, #172721 0%, #151c19 52%, #181818 100%)",
      }}
    >
      {/* Top eyebrow + tier badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <SparklesFilledIcon className="w-4 h-4 text-[#1ED760] shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1ED760]">
            Aura
          </span>
          <AuraWaveBadge />
        </div>

        {tier === "free" ? (
          <button
            type="button"
            onClick={onOpenUpsell}
            className="rounded-full bg-[#242424] hover:bg-[#2F2F2F] px-2.5 py-1 text-[10.5px] font-semibold text-white/90 transition-colors shrink-0 cursor-pointer tabular-nums"
          >
            {freeSessionsRemaining} of {weeklySessionLimit} free sessions left
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenUpsell}
            className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] px-2.5 py-1 text-[10.5px] font-semibold text-white transition-colors shrink-0 cursor-pointer"
          >
            <SparkIcon className="w-3 h-3 text-[#1ED760]" />
            Premium
          </button>
        )}
      </div>

      {/* Headline + returning user memory line */}
      <h2
        className={`font-bold text-white tracking-tight mt-2.5 leading-tight ${
          expanded ? "text-[22px]" : "text-[17px]"
        }`}
      >
        {expanded
          ? "Shape a session for how you actually feel."
          : "Need a soundtrack that adapts with you?"}
      </h2>

      <p className="text-[12.5px] text-[#B3B3B3] mt-1.5 leading-relaxed">
        {!privacy.saveEmotionalHistory
          ? "Private mode · Emotional sessions aren’t saved to history."
          : topInsight
            ? `Aura learned: ${topInsight.label}`
            : showHistory
              ? `Last session: ${savedSessions[0].sessionName} (${savedSessions[0].effectivenessPct}% effective).`
              : "Describe your state in plain words. Aura builds a 4-phase listening arc."}
      </p>

      {/* Preset chips */}
      <div className="flex flex-wrap gap-1.5 mt-3">
        {presetEntries.map(([label, promptText]) => (
          <button
            key={label}
            type="button"
            onClick={() => onStartAura(promptText)}
            className="rounded-full bg-[#242424]/90 hover:bg-[#303030] border border-white/[0.06] px-2.5 py-1.5 text-[11.5px] font-medium text-white/90 active:scale-[0.97] transition-all cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onStartAura()}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1ED760] hover:bg-[#25e668] text-[#000000] px-4 py-2 text-[13px] font-bold active:scale-[0.97] transition-all cursor-pointer"
        >
          Start a session
          <span aria-hidden="true">→</span>
        </button>

        {expanded && onOpenLibrary ? (
          <button
            type="button"
            onClick={onOpenLibrary}
            className="text-[12px] font-semibold text-[#B3B3B3] hover:text-white transition-colors cursor-pointer"
          >
            View Library
          </button>
        ) : (
          showHistory && (
            <span className="text-[11px] text-[#B3B3B3] tabular-nums">
              {savedSessions.length} saved arc{savedSessions.length === 1 ? "" : "s"}
            </span>
          )
        )}
      </div>
    </section>
  );

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-0 h-full overflow-y-auto no-scrollbar bg-[#121212] text-white"
    >
      {/* Sticky filter header */}
      <header className="sticky top-0 z-10 flex items-center gap-2 px-4 pt-3 pb-2.5 bg-[#121212]/95 backdrop-blur-md">
        <AvatarButton onClick={onOpenProfile} />
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label="Home feed filters"
        >
          {HOME_FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1ED760] text-[#000000] font-semibold"
                    : "bg-[#282828] text-white hover:bg-[#333333]"
                }`}
              >
                {item === "Aura" ? "✦ Aura" : item}
              </button>
            );
          })}
        </div>
      </header>

      <div className="px-4 pt-2 pb-6 space-y-6">
        {filter === "Aura" ? (
          <>
            {renderAuraCard(true)}

            <section aria-label="Your Aura History" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold tracking-tight text-white">
                  Your Aura History
                </h2>
                {showHistory && onOpenLibrary && (
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="text-[12px] font-semibold text-[#B3B3B3] hover:text-white cursor-pointer"
                  >
                    Show all
                  </button>
                )}
              </div>

              {showHistory ? (
                <div className="space-y-2.5">
                  {savedSessions.map((saved) => (
                    <AuraSessionHistoryRow
                      key={saved.id}
                      saved={saved}
                      onReplay={onReplayAuraSession}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[12px] bg-[#181818] border border-white/[0.06] p-4">
                  <p className="text-[13px] font-semibold text-white">
                    {privacy.saveEmotionalHistory
                      ? "No saved sessions yet"
                      : "History saving is paused"}
                  </p>
                  <p className="text-[12px] text-[#B3B3B3] mt-1">
                    {privacy.saveEmotionalHistory
                      ? "Complete an Aura arc to track effectiveness and patterns here."
                      : "Turn on Save Emotional Session History in Profile → Aura Privacy to keep past arcs."}
                  </p>
                  {!privacy.saveEmotionalHistory && (
                    <button
                      type="button"
                      onClick={onOpenProfile}
                      className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#1ED760] hover:underline cursor-pointer"
                    >
                      Manage Aura Privacy →
                    </button>
                  )}
                </div>
              )}
            </section>

            {privacy.saveEmotionalHistory && learnedInsights.length > 0 && (
              <InsightsCard insights={learnedInsights} />
            )}
          </>
        ) : (
          <>
            {/* Quick-access 2×3 grid */}
            <section aria-label="Quick access playlists">
              <div className="grid grid-cols-2 gap-2">
                {quickAccess.map((playlist) => {
                  const isActive = activePlaylistId === playlist.id;
                  return (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => onPlayPlaylist(playlist)}
                      className={`group flex items-center gap-2.5 rounded-[6px] overflow-hidden pr-2.5 text-left transition-colors active:scale-[0.98] cursor-pointer ${
                        isActive
                          ? "bg-[#2C2C2C]"
                          : "bg-[#242424]/85 hover:bg-[#2F2F2F]"
                      }`}
                    >
                      {playlist.isLikedSongs ? (
                        <LikedSongsArt size={52} rounded="rounded-none" />
                      ) : (
                        <CoverArt
                          style={playlist.coverStyle}
                          title={playlist.title}
                          size={52}
                          rounded="rounded-none"
                        />
                      )}
                      <span
                        className={`flex-1 min-w-0 text-[12px] font-bold leading-tight line-clamp-2 ${
                          isActive ? "text-[#1ED760]" : "text-white"
                        }`}
                      >
                        {playlist.title}
                      </span>
                      {isActive && <PlayingBars active={isPlaying} />}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Aura Home Card (prominent on All, compact on Music) */}
            {filter === "All" && renderAuraCard(false)}

            {filter === "Music" && (
              <button
                type="button"
                onClick={() => setFilter("Aura")}
                className="w-full flex items-center justify-between gap-3 rounded-[12px] bg-[#181818] hover:bg-[#222222] border border-white/[0.06] px-3.5 py-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AuraSessionThumb glow="#1ED760" size={38} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-white truncate">
                      Try an adaptive Aura arc
                    </p>
                    <p className="text-[11.5px] text-[#B3B3B3] truncate">
                      {topInsight
                        ? topInsight.label
                        : "4-phase sessions shaped to your energy"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#B3B3B3] shrink-0" />
              </button>
            )}

            {/* Podcast Episodes List when Podcasts filter active */}
            {filter === "Podcasts" && (
              <section aria-label="Podcast episodes" className="space-y-3">
                <h2 className="text-[18px] font-bold tracking-tight text-white">
                  Episodes for Focus & Calm
                </h2>
                <div className="space-y-2.5">
                  {podcasts.flatMap((show) =>
                    show.tracks.map((ep) => {
                      const active = activeTrackId === ep.id;
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => onPlayPlaylist(show, ep)}
                          className="w-full flex items-center gap-3 rounded-[10px] bg-[#181818] hover:bg-[#222222] p-2.5 text-left transition-colors cursor-pointer"
                        >
                          <CoverArt
                            style={ep.coverStyle}
                            title={ep.title}
                            size={54}
                            rounded="rounded-[6px]"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[13.5px] font-semibold truncate ${
                                active ? "text-[#1ED760]" : "text-white"
                              }`}
                            >
                              {ep.title}
                            </p>
                            <p className="text-[11.5px] text-[#B3B3B3] truncate mt-0.5">
                              {show.title} · {ep.album} ·{" "}
                              {formatDuration(ep.durationSec)}
                            </p>
                          </div>
                          {active ? (
                            <PlayingBars active={isPlaying} />
                          ) : (
                            <span className="h-8 w-8 rounded-full bg-white/[0.08] flex items-center justify-center shrink-0">
                              <PlayIcon className="w-3.5 h-3.5 text-white ml-0.5" />
                            </span>
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>
              </section>
            )}

            {/* Made For You carousel */}
            {filter !== "Podcasts" && (
              <section aria-label="Made For You" className="space-y-3">
                <h2 className="text-[19px] font-bold tracking-tight text-white">
                  Made For You
                </h2>
                <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                  {madeForYou.map((playlist) => {
                    const active = activePlaylistId === playlist.id;
                    return (
                      <button
                        key={playlist.id}
                        type="button"
                        onClick={() => onPlayPlaylist(playlist)}
                        className="w-[136px] shrink-0 text-left group active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <CoverArt
                          style={playlist.coverStyle}
                          title={playlist.title}
                          size={136}
                          rounded="rounded-[6px]"
                        />
                        <p
                          className={`mt-2 text-[12.5px] font-semibold truncate ${
                            active ? "text-[#1ED760]" : "text-white"
                          }`}
                        >
                          {playlist.title}
                        </p>
                        <p className="text-[11px] text-[#B3B3B3] line-clamp-2 leading-snug mt-0.5">
                          {playlist.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Recently Played carousel */}
            <section aria-label="Recently Played" className="space-y-3">
              <h2 className="text-[19px] font-bold tracking-tight text-white">
                {filter === "Podcasts" ? "Your Shows" : "Recently Played"}
              </h2>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                {recentlyPlayed.map((playlist) => {
                  const active = activePlaylistId === playlist.id;
                  return (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => onPlayPlaylist(playlist)}
                      className="w-[122px] shrink-0 text-left group active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      <CoverArt
                        style={playlist.coverStyle}
                        title={playlist.title}
                        size={122}
                        rounded="rounded-[6px]"
                      />
                      <p
                        className={`mt-2 text-[12.5px] font-semibold truncate ${
                          active ? "text-[#1ED760]" : "text-white"
                        }`}
                      >
                        {playlist.title}
                      </p>
                      <p className="text-[11px] text-[#B3B3B3] truncate mt-0.5">
                        {playlist.category === "podcast" ? "Podcast" : "Playlist"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Your Aura History carousel */}
            {filter === "All" && showHistory && (
              <section aria-label="Your Aura History" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[19px] font-bold tracking-tight text-white">
                    Your Aura History
                  </h2>
                  {onOpenLibrary && (
                    <button
                      type="button"
                      onClick={onOpenLibrary}
                      className="text-[12px] font-semibold text-[#B3B3B3] hover:text-white cursor-pointer"
                    >
                      See all
                    </button>
                  )}
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                  {savedSessions.map((saved) => (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() => onReplayAuraSession(saved)}
                      className="w-[232px] shrink-0 text-left rounded-[12px] bg-[#181818] hover:bg-[#222222] border border-white/[0.06] p-3 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <MiniArcPreview
                        arcPath={saved.arcPath}
                        recalibratedArcPath={
                          saved.wasRecalibrated
                            ? saved.recalibratedArcPath
                            : undefined
                        }
                        glow={saved.orbGlow}
                        className="w-full h-[48px] mb-2.5"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-bold text-white truncate">
                          {saved.sessionName}
                        </p>
                        <span className="text-[11px] font-semibold text-[#1ED760] shrink-0 tabular-nums">
                          {saved.effectivenessPct}%
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-white/80 mt-1 tabular-nums whitespace-nowrap">
                        {saved.primaryMetricLabel}: {saved.primaryMetricValue}
                      </p>
                      <p className="text-[10.5px] text-[#B3B3B3] mt-0.5 whitespace-nowrap">
                        {formatCompactDate(saved.createdAtLabel)}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10.5px] font-medium text-white/80">
                          {saved.wasRecalibrated ? "Recalibrated" : "Steady arc"}
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#1ED760]">
                          Replay →
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                SearchScreen                                */
/* -------------------------------------------------------------------------- */

export interface SearchScreenProps {
  query?: string;
  onQueryChange?: (q: string) => void;
  activeTrackId?: string | null;
  isPlaying?: boolean;
  onPlayPlaylist: (playlist: SpotifyPlaylist, track?: NormalTrack) => void;
  onLaunchAuraFromSearch: (promptText: string) => void;
}

export function SearchScreen({
  query: controlledQuery,
  onQueryChange,
  activeTrackId,
  isPlaying = false,
  onPlayPlaylist,
  onLaunchAuraFromSearch,
}: SearchScreenProps) {
  const [internalQuery, setInternalQuery] = useState("");
  const query = controlledQuery ?? internalQuery;
  const scrollRef = useRef<HTMLDivElement>(null);

  const updateQuery = (next: string) => {
    setInternalQuery(next);
    onQueryChange?.(next);
  };

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [Boolean(trimmed)]);

  const intentMatch = useMemo(
    () => detectSearchEmotionalIntent(trimmed),
    [trimmed],
  );

  const matchingPlaylists = useMemo(() => {
    if (!normalized) return [];
    const direct = SPOTIFY_PLAYLISTS.filter(
      (p) =>
        p.title.toLowerCase().includes(normalized) ||
        p.subtitle.toLowerCase().includes(normalized) ||
        p.category.toLowerCase().includes(normalized) ||
        p.tracks.some(
          (t) =>
            t.title.toLowerCase().includes(normalized) ||
            t.artist.toLowerCase().includes(normalized) ||
            t.album.toLowerCase().includes(normalized),
        ),
    );
    if (!intentMatch.matched) return direct;

    const seen = new Set(direct.map((p) => p.id));
    const recIds = INTENT_PLAYLIST_IDS[intentMatch.suggestedSessionName] ?? [
      "chill-hits",
      "ambient-works-ii",
      "lofi-beats",
    ];
    const recs = recIds
      .map((id) => SPOTIFY_PLAYLISTS.find((p) => p.id === id))
      .filter((p): p is SpotifyPlaylist => Boolean(p) && !seen.has(p!.id));
    return [...direct, ...recs];
  }, [normalized, intentMatch.matched, intentMatch.suggestedSessionName]);

  const matchingTracks = useMemo(() => {
    if (!normalized) return [];
    const unique = getAllUniqueTracks();
    return unique
      .filter(
        ({ track, playlist }) =>
          track.title.toLowerCase().includes(normalized) ||
          track.artist.toLowerCase().includes(normalized) ||
          track.album.toLowerCase().includes(normalized) ||
          playlist.title.toLowerCase().includes(normalized),
      )
      .slice(0, 8);
  }, [normalized]);

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-0 h-full overflow-y-auto no-scrollbar bg-[#121212] text-white"
    >
      <div className="sticky top-0 z-10 bg-[#121212]/95 backdrop-blur-md px-4 pt-4 pb-3 space-y-3">
        <h1 className="text-[24px] font-bold tracking-tight text-white">
          Search
        </h1>

        <div className="relative flex items-center">
          <SearchIcon className="w-[18px] h-[18px] text-[#121212] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => updateQuery(e.target.value)}
            placeholder="What do you want to listen to?"
            aria-label="Search songs, playlists, podcasts, or moods"
            className="w-full h-[44px] rounded-[8px] bg-white text-[#121212] placeholder:text-[#535353] text-[14px] font-medium pl-10 pr-10 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => updateQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 h-7 w-7 rounded-full flex items-center justify-center text-[#121212]/70 hover:text-[#121212] cursor-pointer"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="px-4 pt-1 pb-6 space-y-5">
        {!trimmed ? (
          <>
            {/* Quick mood try chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[11px] font-semibold text-[#B3B3B3] shrink-0 mr-1">
                Try a mood:
              </span>
              {MOOD_SEARCH_HINTS.map((hint) => (
                <button
                  key={hint}
                  type="button"
                  onClick={() => updateQuery(hint)}
                  className="shrink-0 rounded-full bg-[#242424] hover:bg-[#303030] px-2.5 py-1 text-[11.5px] font-medium text-white/90 transition-colors cursor-pointer"
                >
                  {hint}
                </button>
              ))}
            </div>

            <section aria-label="Browse all categories" className="space-y-3">
              <h2 className="text-[16px] font-bold text-white tracking-tight">
                Browse all
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {BROWSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => updateQuery(cat.query)}
                    className="relative h-[92px] rounded-[8px] overflow-hidden p-3 text-left active:scale-[0.98] transition-transform cursor-pointer"
                    style={{ backgroundColor: cat.color }}
                  >
                    <span className="relative z-10 text-[15px] font-bold text-white leading-tight block pr-8">
                      {cat.title}
                    </span>
                    {/* Decorative rotated mini-card */}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-2 -right-2.5 h-[56px] w-[56px] rounded-[6px] rotate-[22deg] shadow-md flex items-center justify-center"
                      style={{
                        background: `linear-gradient(145deg, ${cat.accent} 0%, ${cat.color} 100%)`,
                        opacity: 0.9,
                      }}
                    >
                      <span className="h-5 w-5 rounded-full border-2 border-white/50" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Intent-Aware Aura Interception Banner */}
            {intentMatch.matched && (
              <section
                aria-label="Aura mood suggestion"
                className="rounded-[12px] p-4 border border-white/[0.08]"
                style={{
                  background:
                    "linear-gradient(145deg, #172721 0%, #161d1a 55%, #181818 100%)",
                }}
              >
                <div className="flex items-center gap-1.5">
                  <SparklesFilledIcon className="w-3.5 h-3.5 text-[#1ED760]" />
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#1ED760]">
                    Aura Intent Match
                  </span>
                </div>
                <p className="text-[15px] font-bold text-white mt-1.5 leading-snug">
                  Sounds like a mood, not a genre — Start an Aura session:{" "}
                  <span className="text-[#1ED760]">
                    {intentMatch.suggestedSessionName}
                  </span>
                </p>
                <p className="text-[12px] text-[#B3B3B3] mt-1">
                  {intentMatch.headline}
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchAuraFromSearch(intentMatch.promptText)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1ED760] hover:bg-[#25e668] text-[#000000] px-4 py-2 text-[12.5px] font-bold active:scale-[0.97] transition-all cursor-pointer"
                >
                  Open in Aura
                  <span aria-hidden="true">→</span>
                </button>
              </section>
            )}

            {/* Matching playlists */}
            {matchingPlaylists.length > 0 && (
              <section aria-label="Matching playlists" className="space-y-2.5">
                <h2 className="text-[15px] font-bold text-white">
                  {intentMatch.matched ? "Playlists for this mood" : "Playlists"}
                </h2>
                <div className="space-y-2">
                  {matchingPlaylists.map((playlist) => (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => onPlayPlaylist(playlist)}
                      className="w-full flex items-center gap-3 rounded-[8px] hover:bg-[#1E1E1E] p-1.5 -mx-1.5 text-left transition-colors cursor-pointer"
                    >
                      {playlist.isLikedSongs ? (
                        <LikedSongsArt size={50} />
                      ) : (
                        <CoverArt
                          style={playlist.coverStyle}
                          title={playlist.title}
                          size={50}
                          rounded="rounded-[4px]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-white truncate">
                          {playlist.title}
                        </p>
                        <p className="text-[12px] text-[#B3B3B3] truncate mt-0.5">
                          {playlist.category === "podcast" ? "Podcast" : "Playlist"} ·{" "}
                          {playlist.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Matching tracks */}
            {matchingTracks.length > 0 && (
              <section aria-label="Matching tracks" className="space-y-2.5">
                <h2 className="text-[15px] font-bold text-white">Songs & Episodes</h2>
                <div className="space-y-2">
                  {matchingTracks.map(({ track, playlist }) => {
                    const active = activeTrackId === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => onPlayPlaylist(playlist, track)}
                        className="w-full flex items-center gap-3 rounded-[8px] hover:bg-[#1E1E1E] p-1.5 -mx-1.5 text-left transition-colors cursor-pointer"
                      >
                        <CoverArt
                          style={track.coverStyle}
                          title={track.title}
                          size={46}
                          rounded="rounded-[4px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13.5px] font-semibold truncate ${
                              active ? "text-[#1ED760]" : "text-white"
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-[11.5px] text-[#B3B3B3] truncate mt-0.5">
                            {track.artist} · {formatDuration(track.durationSec)}
                          </p>
                        </div>
                        {active && <PlayingBars active={isPlaying} />}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {!intentMatch.matched && !matchingPlaylists.length && !matchingTracks.length && (
              <div className="rounded-[12px] bg-[#181818] border border-white/[0.06] p-5 text-center">
                <p className="text-[14px] font-semibold text-white">
                  No direct track match for “{trimmed}”
                </p>
                <p className="text-[12px] text-[#B3B3B3] mt-1">
                  Try describing how you feel and let Aura build a custom 4-phase arc.
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchAuraFromSearch(trimmed)}
                  className="mt-3.5 max-w-full inline-flex items-center gap-1.5 rounded-full bg-[#242424] hover:bg-[#303030] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors cursor-pointer"
                >
                  <SparkIcon className="w-3.5 h-3.5 text-[#1ED760] shrink-0" />
                  <span className="truncate">Ask Aura about “{trimmed}”</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               LibraryScreen                                */
/* -------------------------------------------------------------------------- */

export interface LibraryScreenProps {
  activeFilter?: LibraryFilter;
  onFilterChange?: (filter: LibraryFilter) => void;
  savedSessions: SavedAuraSession[];
  learnedInsights: LearnedInsight[];
  likedTrackIds: string[];
  privacy: PrivacySettings;
  activeTrackId?: string | null;
  activePlaylistId?: string | null;
  isPlaying?: boolean;
  onPlayPlaylist: (playlist: SpotifyPlaylist, track?: NormalTrack) => void;
  onReplayAuraSession: (saved: SavedAuraSession) => void;
  onStartAura: () => void;
  onOpenProfile: () => void;
}

export function LibraryScreen({
  activeFilter: controlledFilter,
  onFilterChange,
  savedSessions,
  learnedInsights,
  likedTrackIds,
  privacy,
  activeTrackId,
  activePlaylistId,
  isPlaying = false,
  onPlayPlaylist,
  onReplayAuraSession,
  onStartAura,
  onOpenProfile,
}: LibraryScreenProps) {
  const [internalFilter, setInternalFilter] = useState<LibraryFilter>("All");
  const filter = controlledFilter ?? internalFilter;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [filter]);

  const setFilter = (next: LibraryFilter) => {
    setInternalFilter(next);
    onFilterChange?.(next);
  };

  const likedPlaylist = useMemo(
    () => SPOTIFY_PLAYLISTS.find((p) => p.isLikedSongs) ?? SPOTIFY_PLAYLISTS[0],
    [],
  );

  const regularPlaylists = useMemo(
    () => SPOTIFY_PLAYLISTS.filter((p) => !p.isLikedSongs),
    [],
  );

  const likedTracks = useMemo(() => {
    const idSet = new Set(likedTrackIds);
    return getAllUniqueTracks().filter(({ track }) => idSet.has(track.id));
  }, [likedTrackIds]);

  const showLikedRow =
    filter === "All" || filter === "Playlists" || filter === "Liked";
  const showAuraSection = filter === "All" || filter === "Aura Sessions";
  const showPlaylists = filter === "All" || filter === "Playlists";

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-0 h-full overflow-y-auto no-scrollbar bg-[#121212] text-white"
    >
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#121212]/95 backdrop-blur-md px-4 pt-3 pb-2.5 space-y-3 border-b border-white/[0.04]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AvatarButton onClick={onOpenProfile} />
            <h1 className="text-[22px] font-bold tracking-tight text-white">
              Your Library
            </h1>
          </div>
          <button
            type="button"
            onClick={onStartAura}
            aria-label="Start new Aura session"
            className="h-9 w-9 rounded-full hover:bg-[#242424] flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <PlusIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Filter chips */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Library filters"
        >
          {LIBRARY_FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1ED760] text-[#000000] font-semibold"
                    : "bg-[#282828] text-white hover:bg-[#333333]"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </header>

      <div className="px-4 pt-3 pb-6 space-y-5">
        {/* Liked Songs pinned row */}
        {showLikedRow && (
          <section aria-label="Liked Songs" className="space-y-3">
            <button
              type="button"
              onClick={() => onPlayPlaylist(likedPlaylist)}
              className="w-full flex items-center gap-3 rounded-[8px] hover:bg-[#1C1C1C] p-1 -mx-1 text-left transition-colors cursor-pointer"
            >
              <LikedSongsArt size={56} rounded="rounded-[4px]" />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[15px] font-semibold truncate ${
                    activePlaylistId === likedPlaylist.id
                      ? "text-[#1ED760]"
                      : "text-white"
                  }`}
                >
                  Liked Songs
                </p>
                <p className="text-[12px] text-[#B3B3B3] mt-0.5 tabular-nums">
                  Playlist · {likedTrackIds.length}{" "}
                  {likedTrackIds.length === 1 ? "song" : "songs"}
                </p>
              </div>
              {activePlaylistId === likedPlaylist.id && (
                <PlayingBars active={isPlaying} />
              )}
            </button>

            {/* Expanded liked tracks when Liked filter selected */}
            {filter === "Liked" && (
              <div className="space-y-2 pt-1">
                {likedTracks.length > 0 ? (
                  likedTracks.map(({ track, playlist }) => {
                    const active = activeTrackId === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => onPlayPlaylist(playlist, track)}
                        className="w-full flex items-center gap-3 rounded-[8px] bg-[#181818] hover:bg-[#222222] p-2 text-left transition-colors cursor-pointer"
                      >
                        <CoverArt
                          style={track.coverStyle}
                          title={track.title}
                          size={44}
                          rounded="rounded-[4px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13.5px] font-semibold truncate ${
                              active ? "text-[#1ED760]" : "text-white"
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-[11.5px] text-[#B3B3B3] truncate">
                            {track.artist} · {formatDuration(track.durationSec)}
                          </p>
                        </div>
                        <CheckCircleIcon className="w-[18px] h-[18px] text-[#1ED760] shrink-0" />
                      </button>
                    );
                  })
                ) : (
                  <p className="text-[12.5px] text-[#B3B3B3] py-2">
                    Tap the + button in the MiniPlayer to save tracks here.
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Emotional Session History */}
        {showAuraSection && (
          <section aria-label="Emotional Session History" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <SparklesFilledIcon className="w-3.5 h-3.5 text-[#1ED760]" />
                <h2 className="text-[16px] font-bold text-white tracking-tight">
                  Emotional Session History
                </h2>
              </div>
              {privacy.saveEmotionalHistory && savedSessions.length > 0 && (
                <span className="text-[11px] text-[#B3B3B3] tabular-nums">
                  {savedSessions.length} saved
                </span>
              )}
            </div>

            {!privacy.saveEmotionalHistory ? (
              <div className="rounded-[12px] bg-[#181818] border border-white/[0.06] p-4">
                <p className="text-[13px] font-semibold text-white">
                  Emotional history is paused
                </p>
                <p className="text-[12px] text-[#B3B3B3] mt-1 leading-relaxed">
                  You turned off Save Emotional Session History. Aura won’t store completed arcs or insights until you re-enable it.
                </p>
              </div>
            ) : savedSessions.length === 0 ? (
              <div className="rounded-[12px] bg-[#181818] border border-white/[0.06] p-4">
                <p className="text-[13px] font-semibold text-white">
                  No saved Aura sessions yet
                </p>
                <p className="text-[12px] text-[#B3B3B3] mt-1 leading-relaxed">
                  Your history is clear. Start a new adaptive arc to track outcomes here.
                </p>
                <button
                  type="button"
                  onClick={onStartAura}
                  className="mt-3 rounded-full bg-[#1ED760] text-[#000000] px-3.5 py-1.5 text-[12px] font-bold cursor-pointer"
                >
                  Start an Aura session
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {savedSessions.map((saved) => (
                  <AuraSessionHistoryRow
                    key={saved.id}
                    saved={saved}
                    onReplay={onReplayAuraSession}
                  />
                ))}
              </div>
            )}

            {/* What Aura Learned */}
            {privacy.saveEmotionalHistory && learnedInsights.length > 0 && (
              <InsightsCard insights={learnedInsights} compact />
            )}

            {/* Privacy footer link */}
            <button
              type="button"
              onClick={onOpenProfile}
              className="w-full flex items-center justify-between rounded-[10px] bg-[#181818] hover:bg-[#222222] border border-white/[0.06] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white/90">
                <ShieldIcon className="w-4 h-4 text-[#1ED760]" />
                Manage Aura Privacy
              </span>
              <span className="text-[12px] text-[#B3B3B3]">→</span>
            </button>
          </section>
        )}

        {/* Standard Spotify playlists */}
        {showPlaylists && (
          <section aria-label="Your playlists" className="space-y-2.5">
            {filter === "All" && (
              <h2 className="text-[16px] font-bold text-white tracking-tight">
                Playlists & Shows
              </h2>
            )}
            <div className="space-y-2">
              {regularPlaylists.map((playlist) => {
                const active = activePlaylistId === playlist.id;
                return (
                  <button
                    key={playlist.id}
                    type="button"
                    onClick={() => onPlayPlaylist(playlist)}
                    className="w-full flex items-center gap-3 rounded-[8px] hover:bg-[#1C1C1C] p-1 -mx-1 text-left transition-colors cursor-pointer"
                  >
                    <CoverArt
                      style={playlist.coverStyle}
                      title={playlist.title}
                      size={54}
                      rounded="rounded-[4px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[14.5px] font-semibold truncate ${
                          active ? "text-[#1ED760]" : "text-white"
                        }`}
                      >
                        {playlist.title}
                      </p>
                      <p className="text-[12px] text-[#B3B3B3] truncate mt-0.5">
                        {playlist.category === "podcast"
                          ? "Podcast"
                          : playlist.category === "mix"
                            ? "Made for Riya"
                            : "Playlist"}{" "}
                        · {playlist.tracks.length}{" "}
                        {playlist.category === "podcast" ? "episodes" : "tracks"}
                      </p>
                    </div>
                    {active && <PlayingBars active={isPlaying} />}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 MiniPlayer                                 */
/* -------------------------------------------------------------------------- */

export interface MiniPlayerProps {
  playback: PlaybackState;
  isLiked: boolean;
  onToggleLike: () => void;
  onTogglePlay: () => void;
  onTap: () => void;
}

export function MiniPlayer({
  playback,
  isLiked,
  onToggleLike,
  onTogglePlay,
  onTap,
}: MiniPlayerProps) {
  if (playback.mode === "none") return null;

  let title = "";
  let subtitle = "";
  let durationSec = 1;
  let accentColor = "#1ED760";
  let isAura = false;
  let trackCoverStyle = SPOTIFY_PLAYLISTS[0].coverStyle;
  let auraGlow = "#1ED760";

  if (playback.mode === "aura" && playback.session) {
    isAura = true;
    const phase = getPhase(playback.session, playback.phaseIndex);
    const effective = getEffectivePhaseTrack(
      phase,
      playback.isRecalibrated,
      playback.phaseIndex,
    );
    title = effective.trackName;
    subtitle = `Aura Session · Phase ${playback.phaseIndex + 1} (${phase.name})`;
    durationSec = Math.max(1, effective.durationSec);
    auraGlow = playback.isRecalibrated
      ? playback.session.recalibratedOrbGlow
      : playback.session.orbGlow;
    accentColor = "#1ED760";
  } else if (playback.mode === "track" && playback.track) {
    title = playback.track.title;
    subtitle = playback.playlistTitle
      ? `${playback.track.artist} · ${playback.playlistTitle}`
      : playback.track.artist;
    durationSec = Math.max(1, playback.track.durationSec);
    trackCoverStyle = playback.track.coverStyle;
  } else {
    return null;
  }

  const progress = Math.max(
    0,
    Math.min(100, (playback.elapsedSec / durationSec) * 100),
  );

  return (
    <div className="px-2 pb-1.5 relative z-20 shrink-0">
      <div
        role="button"
        tabIndex={0}
        onClick={onTap}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onTap();
          }
        }}
        aria-label={`Now playing: ${title}. Tap to expand player.`}
        className="relative overflow-hidden rounded-[8px] px-2.5 py-2 flex items-center gap-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)] cursor-pointer active:scale-[0.99] transition-transform"
        style={{
          background: isAura
            ? `linear-gradient(90deg, ${auraGlow}38 0%, #242424 58%, #222222 100%)`
            : "#242424",
        }}
      >
        {isAura ? (
          <AuraSessionThumb glow={auraGlow} size={42} rounded="rounded-[6px]" />
        ) : (
          <CoverArt
            style={trackCoverStyle}
            title={title}
            size={42}
            rounded="rounded-[4px]"
          />
        )}

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-white truncate leading-tight">
            {title}
          </p>
          <p
            className={`text-[11px] truncate mt-0.5 leading-tight ${
              isAura ? "text-[#1ED760]" : "text-[#B3B3B3]"
            }`}
          >
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike();
          }}
          aria-label={isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
          className="h-9 w-9 flex items-center justify-center rounded-full hover:bg-white/[0.08] shrink-0 transition-colors cursor-pointer"
        >
          {isLiked ? (
            <CheckCircleIcon className="w-[21px] h-[21px] text-[#1ED760]" />
          ) : (
            <AddCircleIcon className="w-[21px] h-[21px] text-[#B3B3B3] hover:text-white" />
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          aria-label={playback.isPlaying ? "Pause playback" : "Resume playback"}
          className="h-9 w-9 flex items-center justify-center rounded-full hover:bg-white/[0.08] text-white shrink-0 transition-colors cursor-pointer"
        >
          {playback.isPlaying ? (
            <PauseIcon className="w-[20px] h-[20px]" />
          ) : (
            <PlayIcon className="w-[20px] h-[20px] ml-0.5" />
          )}
        </button>

        {/* Bottom hairline progress bar */}
        <div className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-150"
            style={{
              width: `${progress}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   TabBar                                   */
/* -------------------------------------------------------------------------- */

export interface TabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenCreate: () => void;
  createActive?: boolean;
}

export function TabBar({
  activeTab,
  onSelectTab,
  onOpenCreate,
  createActive = false,
}: TabBarProps) {
  const navBtnClass = (active: boolean) =>
    `flex-1 flex flex-col items-center justify-center gap-1 py-1.5 transition-colors cursor-pointer ${
      active ? "text-white" : "text-[#B3B3B3] hover:text-white/90"
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="shrink-0 relative z-20 flex items-center px-2 pt-1.5 pb-4 sm:pb-6 bg-gradient-to-t from-black via-[#121212]/95 to-[#121212]/80 backdrop-blur-md border-t border-white/[0.04]"
    >
      <button
        type="button"
        onClick={() => onSelectTab("home")}
        aria-current={activeTab === "home" && !createActive ? "page" : undefined}
        className={navBtnClass(activeTab === "home" && !createActive)}
      >
        {activeTab === "home" && !createActive ? (
          <HomeFilledIcon className="w-[23px] h-[23px]" />
        ) : (
          <HomeIcon className="w-[23px] h-[23px]" />
        )}
        <span className="text-[10.5px] font-medium leading-none">Home</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("search")}
        aria-current={activeTab === "search" && !createActive ? "page" : undefined}
        className={navBtnClass(activeTab === "search" && !createActive)}
      >
        {activeTab === "search" && !createActive ? (
          <SearchFilledIcon className="w-[23px] h-[23px]" />
        ) : (
          <SearchIcon className="w-[23px] h-[23px]" />
        )}
        <span className="text-[10.5px] font-medium leading-none">Search</span>
      </button>

      <button
        type="button"
        onClick={onOpenCreate}
        aria-label="Create playlist, blend, or Aura session"
        aria-expanded={createActive}
        className={navBtnClass(createActive)}
      >
        <PlusIcon className="w-[24px] h-[24px]" />
        <span className="text-[10.5px] font-medium leading-none">Create</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("library")}
        aria-current={activeTab === "library" && !createActive ? "page" : undefined}
        className={navBtnClass(activeTab === "library" && !createActive)}
      >
        {activeTab === "library" && !createActive ? (
          <LibraryFilledIcon className="w-[23px] h-[23px]" />
        ) : (
          <LibraryIcon className="w-[23px] h-[23px]" />
        )}
        <span className="text-[10.5px] font-medium leading-none">
          Your Library
        </span>
      </button>
    </nav>
  );
}

/* -------------------------------------------------------------------------- */
/*                                CreateSheet                                 */
/* -------------------------------------------------------------------------- */

export interface CreateSheetProps {
  open: boolean;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
  onClose: () => void;
  onStartAura: () => void;
  onOpenUpsell: () => void;
  onCreatePlaylist?: () => void;
  onCreateBlend?: () => void;
}

export function CreateSheet({
  open,
  tier,
  freeSessionsRemaining,
  weeklySessionLimit,
  onClose,
  onStartAura,
  onOpenUpsell,
  onCreatePlaylist,
  onCreateBlend,
}: CreateSheetProps) {
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const isFreeOut = tier === "free" && freeSessionsRemaining <= 0;

  const handleAuraTap = () => {
    setNotice(null);
    if (isFreeOut) {
      onOpenUpsell();
      return;
    }
    onStartAura();
  };

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Create options"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close create sheet"
        onClick={() => {
          setNotice(null);
          onClose();
        }}
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative z-10 rounded-t-[20px] bg-[#1F1F1F] border-t border-white/[0.08] px-4 pt-3 pb-7 animate-slide-up">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-[16px] font-bold text-white">Create</h2>
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              onClose();
            }}
            aria-label="Close"
            className="h-8 w-8 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#B3B3B3] cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {/* Highlighted Aura Session */}
          <button
            type="button"
            onClick={handleAuraTap}
            className="w-full flex items-center gap-3.5 rounded-[12px] p-3 text-left transition-all active:scale-[0.99] border border-[#1ED760]/30 hover:border-[#1ED760]/55 cursor-pointer"
            style={{
              background:
                "linear-gradient(135deg, rgba(30,215,96,0.14) 0%, rgba(24,24,24,0.95) 100%)",
            }}
          >
            <div className="h-11 w-11 rounded-full bg-[#1ED760] text-[#000000] flex items-center justify-center shrink-0">
              <SparklesFilledIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[15px] font-bold text-white">Aura Session</p>
                {tier === "free" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                      isFreeOut
                        ? "bg-white/10 text-[#FCD34D]"
                        : "bg-[#282828] text-white/90"
                    }`}
                  >
                    {isFreeOut
                      ? "Upgrade"
                      : `${freeSessionsRemaining}/${weeklySessionLimit} left`}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5">
                4-phase adaptive listening arc
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#1ED760] shrink-0" />
          </button>

          {/* Playlist */}
          <button
            type="button"
            onClick={() => {
              if (onCreatePlaylist) {
                onCreatePlaylist();
              } else {
                setNotice("Playlist builder is outside this prototype — try Aura Session above.");
              }
            }}
            className="w-full flex items-center gap-3.5 rounded-[12px] p-3 text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-[#2B2B2B] text-white flex items-center justify-center shrink-0">
              <ListMusicIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold text-white">Playlist</p>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5">
                Build a playlist with songs or episodes
              </p>
            </div>
          </button>

          {/* Blend */}
          <button
            type="button"
            onClick={() => {
              if (onCreateBlend) {
                onCreateBlend();
              } else {
                setNotice("Blend is outside this prototype — try Aura Session above.");
              }
            }}
            className="w-full flex items-center gap-3.5 rounded-[12px] p-3 text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-[#2B2B2B] text-white flex items-center justify-center shrink-0">
              <UsersIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold text-white">Blend</p>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5">
                Combine tastes in a shared playlist
              </p>
            </div>
          </button>
        </div>

        {notice && (
          <p className="mt-3 rounded-[8px] bg-[#282828] px-3 py-2 text-[11.5px] text-[#B3B3B3]">
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            ProfilePrivacyDrawer                            */
/* -------------------------------------------------------------------------- */

export interface ProfilePrivacyDrawerProps {
  open: boolean;
  privacy: PrivacySettings;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
  savedSessionsCount: number;
  learnedInsightsCount: number;
  onClose: () => void;
  onToggleBehavioralSensing: (next: boolean) => void;
  onToggleSaveHistory: (next: boolean) => void;
  onChangeTier: (tier: UserTier) => void;
  onClearHistory: () => void;
  onOpenUpsell?: () => void;
}

export function ProfilePrivacyDrawer({
  open,
  privacy,
  tier,
  freeSessionsRemaining,
  weeklySessionLimit,
  savedSessionsCount,
  learnedInsightsCount,
  onClose,
  onToggleBehavioralSensing,
  onToggleSaveHistory,
  onChangeTier,
  onClearHistory,
  onOpenUpsell,
}: ProfilePrivacyDrawerProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearedFeedback, setClearedFeedback] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setConfirmingClear(false);
    setClearedFeedback(false);
    onClose();
  };

  const handleConfirmClear = () => {
    onClearHistory();
    setConfirmingClear(false);
    setClearedFeedback(true);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Profile and Aura Privacy"
    >
      <button
        type="button"
        aria-label="Close profile drawer"
        onClick={handleClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative z-10 max-h-[86%] overflow-y-auto no-scrollbar rounded-t-[22px] bg-[#181818] border-t border-white/[0.08] px-5 pt-3 pb-8 animate-slide-up">
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        {/* Profile Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 rounded-full bg-[#E89878] text-[#121212] text-[18px] font-bold flex items-center justify-center shrink-0">
              R
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[18px] font-bold text-white truncate">
                  Riya
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    tier === "premium"
                      ? "bg-[#1ED760]/15 text-[#1ED760]"
                      : "bg-[#2C2C2C] text-[#B3B3B3]"
                  }`}
                >
                  {tier === "premium" ? "Premium" : "Free"}
                </span>
              </div>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5">
                Aura Prototype Controls
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close profile and privacy drawer"
            className="h-9 w-9 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#B3B3B3] shrink-0 cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Tier Preview Switcher */}
        <section aria-label="Subscription tier preview" className="py-4 border-b border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold text-white uppercase tracking-[0.06em]">
              Plan Preview
            </h3>
            {onOpenUpsell && (
              <button
                type="button"
                onClick={onOpenUpsell}
                className="text-[11.5px] font-semibold text-[#1ED760] hover:underline cursor-pointer"
              >
                Compare plans
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#242424]">
            <button
              type="button"
              onClick={() => onChangeTier("premium")}
              className={`rounded-full py-2 text-[12.5px] font-bold transition-colors cursor-pointer ${
                tier === "premium"
                  ? "bg-[#1ED760] text-[#000000]"
                  : "text-[#B3B3B3] hover:text-white"
              }`}
            >
              ✦ Premium
            </button>
            <button
              type="button"
              onClick={() => onChangeTier("free")}
              className={`rounded-full py-2 text-[12.5px] font-bold transition-colors cursor-pointer ${
                tier === "free"
                  ? "bg-white text-[#000000]"
                  : "text-[#B3B3B3] hover:text-white"
              }`}
            >
              Free
            </button>
          </div>

          <p className="text-[12px] text-[#B3B3B3] leading-relaxed">
            {tier === "premium"
              ? "Premium unlocks unlimited Aura sessions, live silent behavioral recalibration, and compounding Emotional Session History."
              : `Free preview: ${freeSessionsRemaining} of ${weeklySessionLimit} basic Aura arcs remaining this week. Live mid-session recalibration and compounding history require Premium.`}
          </p>
        </section>

        {/* Aura Privacy Controls */}
        <section aria-label="Aura Privacy Controls" className="pt-4 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldIcon className="w-4 h-4 text-[#1ED760]" />
            <h3 className="text-[13px] font-bold text-white uppercase tracking-[0.06em]">
              Aura Privacy Controls
            </h3>
          </div>

          {/* Behavioral sensing */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-white">
                Behavioral sensing
              </p>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5 leading-relaxed">
                Uses skips & dwell only — zero mic, zero biometrics.
              </p>
            </div>
            <ToggleSwitch
              checked={privacy.behavioralSensing}
              onChange={onToggleBehavioralSensing}
              label="Toggle behavioral sensing"
            />
          </div>

          {/* Save Emotional Session History */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-white">
                Save Emotional Session History
              </p>
              <p className="text-[12px] text-[#B3B3B3] mt-0.5 leading-relaxed">
                Keep completed arcs and learned insights on this device to personalize future sessions.
              </p>
            </div>
            <ToggleSwitch
              checked={privacy.saveEmotionalHistory}
              onChange={onToggleSaveHistory}
              label="Toggle save emotional session history"
            />
          </div>

          {/* Clear emotional history (inline confirmation, no window.confirm) */}
          <div className="pt-2 border-t border-white/[0.08]">
            {!confirmingClear ? (
              <button
                type="button"
                disabled={savedSessionsCount === 0 && learnedInsightsCount === 0}
                onClick={() => {
                  setClearedFeedback(false);
                  setConfirmingClear(true);
                }}
                className="w-full flex items-center justify-between gap-2 rounded-[10px] bg-[#242424] hover:bg-[#2F2F2F] disabled:opacity-50 disabled:hover:bg-[#242424] px-3.5 py-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-white">
                  <TrashIcon className="w-4 h-4 text-[#F87171]" />
                  Clear emotional history
                </span>
                <span className="text-[11px] text-[#B3B3B3] tabular-nums">
                  {savedSessionsCount} · {learnedInsightsCount} insights
                </span>
              </button>
            ) : (
              <div className="rounded-[10px] bg-[#261919] border border-[#F87171]/30 p-3 space-y-2.5">
                <p className="text-[12.5px] font-semibold text-white">
                  Delete {savedSessionsCount} saved session
                  {savedSessionsCount === 1 ? "" : "s"} and {learnedInsightsCount}{" "}
                  learned insight{learnedInsightsCount === 1 ? "" : "s"}?
                </p>
                <p className="text-[11.5px] text-[#B3B3B3]">
                  Your Liked Songs and playlists will stay intact.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmClear}
                    className="flex-1 rounded-full bg-[#E15252] hover:bg-[#ef5f5f] text-white py-2 text-[12px] font-bold cursor-pointer"
                  >
                    Clear now
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(false)}
                    className="flex-1 rounded-full bg-[#333333] hover:bg-[#404040] text-white py-2 text-[12px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {clearedFeedback && (
              <p className="mt-2 text-[12px] font-medium text-[#1ED760]">
                Emotional history cleared. Liked Songs preserved.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             PremiumUpsellSheet                             */
/* -------------------------------------------------------------------------- */

export interface PremiumUpsellSheetProps {
  open: boolean;
  tier: UserTier;
  freeSessionsRemaining: number;
  weeklySessionLimit: number;
  onClose: () => void;
  onSwitchToPremium: () => void;
}

const PLAN_ROWS = [
  { label: "Aura adaptive arcs", free: "2 / week", premium: "Unlimited" },
  { label: "Live silent recalibration", free: "Paused", premium: "Included" },
  {
    label: "Emotional Session History",
    free: "Basic",
    premium: "Compounding",
  },
];

export function PremiumUpsellSheet({
  open,
  tier,
  freeSessionsRemaining,
  weeklySessionLimit,
  onClose,
  onSwitchToPremium,
}: PremiumUpsellSheetProps) {
  if (!open) return null;

  const isFreeOut = tier === "free" && freeSessionsRemaining <= 0;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Spotify Premium with Aura"
    >
      <button
        type="button"
        aria-label="Dismiss Premium sheet"
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        className="relative z-10 rounded-t-[24px] border-t border-white/[0.1] px-5 pt-3 pb-8 animate-slide-up"
        style={{
          background:
            "linear-gradient(180deg, #1b2822 0%, #161616 42%, #121212 100%)",
        }}
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-9 w-9 rounded-full bg-[#1ED760]/15 text-[#1ED760] flex items-center justify-center shrink-0">
              <CrownIcon className="w-[18px] h-[18px]" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1ED760]">
                Spotify Premium · Aura
              </p>
              <h2 className="text-[20px] font-bold text-white leading-tight mt-0.5">
                {tier === "premium"
                  ? "Aura Premium is active"
                  : "Keep your listening adaptive"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#B3B3B3] shrink-0 cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[12.5px] text-[#B3B3B3] mt-3 leading-relaxed">
          {isFreeOut
            ? `You’ve used all ${weeklySessionLimit} free Aura arcs this week. Switch preview to Premium to launch immediately with live recalibration.`
            : tier === "free"
              ? `${freeSessionsRemaining} of ${weeklySessionLimit} free basic arcs remaining this week. Upgrade to unlock live behavioral recalibration and compounding history.`
              : "You have full prototype access to unlimited arcs, silent skip/dwell recalibration, and Emotional Session History."}
        </p>

        {/* Comparison Table */}
        <div className="mt-4 rounded-[12px] bg-[#181818] border border-white/[0.07] overflow-hidden">
          <div className="grid grid-cols-[1.5fr_0.85fr_0.95fr] px-3.5 py-2.5 text-[10.5px] font-bold uppercase tracking-wider text-[#B3B3B3] border-b border-white/[0.06]">
            <span>Feature</span>
            <span className="text-center">Free</span>
            <span className="text-right text-[#1ED760]">Premium</span>
          </div>
          {PLAN_ROWS.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[1.5fr_0.85fr_0.95fr] items-center px-3.5 py-3 border-b border-white/[0.05] last:border-b-0"
            >
              <span className="text-[12.5px] font-medium text-white pr-2">
                {row.label}
              </span>
              <span className="text-[11.5px] text-[#B3B3B3] text-center tabular-nums">
                {row.free}
              </span>
              <span className="text-[12px] font-bold text-[#1ED760] text-right">
                {row.premium}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2.5">
          {tier === "free" ? (
            <button
              type="button"
              onClick={onSwitchToPremium}
              className="w-full rounded-full bg-[#1ED760] hover:bg-[#25e668] text-[#000000] py-3 text-[14px] font-bold active:scale-[0.99] transition-all cursor-pointer"
            >
              Switch preview to Premium
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[#1ED760] hover:bg-[#25e668] text-[#000000] py-3 text-[14px] font-bold active:scale-[0.99] transition-all cursor-pointer"
            >
              Continue with Premium
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full py-2 text-[12.5px] font-semibold text-[#B3B3B3] hover:text-white transition-colors cursor-pointer"
          >
            {tier === "free" ? "Not now" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
