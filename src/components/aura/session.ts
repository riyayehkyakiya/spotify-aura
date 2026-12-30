import type {
  BrowseCategory,
  CoverMotif,
  CoverStyle,
  CrisisCheckResult,
  CrisisHelpline,
  FamiliarityMode,
  LlmIntentJson,
  LyricalDensity,
  NormalTrack,
  PhaseConfig,
  PhaseKey,
  PhaseOrbColors,
  PhaseTrack,
  Point,
  SearchIntentMatch,
  SessionConfig,
  SpotifyPlaylist,
} from "./types";

export type {
  PhaseKey,
  LyricalDensity,
  Point,
  PhaseOrbColors,
  PhaseConfig,
  PhaseTrack,
  SessionConfig,
};
export type { SessionProfile } from "./types";

export const PHASE_KEYS: PhaseKey[] = ["settle", "activate", "flow", "release"];
export const ARC_VIEWBOX = "0 0 400 84";
export const ARC_PATH = "M 10,72 C 50,70 78,20 130,20 S 208,52 260,46 S 332,60 390,56";
export const ARC_DOT_ANIMATION_MS = 1200;

type BezierSegment = { p0: Point; p1: Point; p2: Point; p3: Point };

function cover(
  from: string,
  to: string,
  accent: string,
  secondary: string,
  motif: CoverMotif,
  opts?: Pick<CoverStyle, "badge" | "titleOverlay" | "subtitleOverlay" | "iconColor">,
): CoverStyle {
  return {
    background: `linear-gradient(145deg, ${from} 0%, ${to} 100%)`,
    accent,
    secondary,
    motif,
    ...opts,
  };
}

function track(
  trackName: string,
  artist: string,
  album: string,
  durationSec: number,
  bpm: number,
  energy: number,
  valence: number,
  instrumentalness: number,
  lyricalDensity: LyricalDensity,
  lyricalReason: string,
  orchestrationCopy: string,
  orbOpacity: number,
  coverStyle: CoverStyle,
): PhaseTrack {
  return {
    trackName,
    artist,
    album,
    durationSec,
    bpm,
    energy,
    valence,
    instrumentalness,
    lyricalDensity,
    lyricalReason,
    orchestrationCopy,
    orbOpacity,
    coverStyle,
  };
}

function phase(
  name: string,
  goal: string,
  primary: PhaseTrack,
  altTrack: PhaseTrack,
): PhaseConfig {
  return {
    name,
    goal,
    ...primary,
    altTrack,
  };
}

function baseAtmosphere(accent = 220): SessionConfig["atmosphere"] {
  return {
    input: `radial-gradient(110% 55% at 50% 0%, oklch(0.18 0.045 ${accent} / 0.48) 0%, oklch(0.09 0.02 ${accent}) 48%, oklch(0.05 0 0) 100%)`,
    composing: `radial-gradient(70% 45% at 50% 30%, oklch(0.17 0.045 ${accent} / 0.38) 0%, oklch(0.07 0.02 ${accent}) 56%, oklch(0.03 0 0) 100%)`,
    player: `linear-gradient(180deg, oklch(0.17 0.045 ${accent} / 0.36) 0%, oklch(0.09 0.03 ${accent}) 50%, oklch(0.04 0.01 ${accent}) 100%)`,
    adapt: `linear-gradient(180deg, oklch(0.16 0.045 ${accent} / 0.32) 0%, oklch(0.08 0.02 ${accent}) 55%, oklch(0.03 0.01 ${accent}) 100%)`,
    summary: `linear-gradient(180deg, oklch(0.16 0.04 ${accent} / 0.3) 0%, oklch(0.09 0.02 ${accent}) 55%, oklch(0.03 0 ${accent}) 100%)`,
  };
}

export const DEEP_FOCUS_RECOVERY_ARC: SessionConfig = {
  id: "deep-focus-recovery",
  sessionName: "Deep Focus Recovery Arc",
  orbGlow: "#1a9e75",
  recalibratedOrbGlow: "#348d9e",
  arcPath: ARC_PATH,
  recalibratedArcPath: "M 10,68 C 58,66 96,42 145,42 S 220,52 272,50 S 340,56 390,54",
  subtitle: "45 min · 4 emotional phases",
  defaultDurationMin: 45,
  duration: "45 min",
  primaryMetricLabel: "FOCUS TIME",
  phases: [
    phase(
      "Settle",
      "Clear cognitive residue",
      track(
        "Reflection (Ambient Edit)",
        "Brian Eno",
        "Reflection",
        264,
        62,
        0.16,
        0.28,
        0.96,
        "none",
        "Pure ambient texture quiets inner chatter before attention narrows.",
        "Introducing low-density ambient texture to decompress cognitive load.",
        0.58,
        cover("#0f2b2e", "#173d36", "#1ed760", "#4ecdc4", "rings", { badge: "AMBIENT" }),
      ),
      track(
        "Music for Airports 1/1",
        "Brian Eno",
        "Ambient 1: Music for Airports",
        248,
        58,
        0.12,
        0.31,
        0.98,
        "none",
        "Zero-lyric tape loops remove semantic load completely.",
        "Swapping to softer zero-lyric tape loops to protect calm recovery.",
        0.52,
        cover("#102530", "#173642", "#56cfe1", "#1a9e75", "waves", { badge: "NO LYRICS" }),
      ),
    ),
    phase(
      "Activate",
      "Ease into rhythmic momentum",
      track(
        "Kerala",
        "Bonobo",
        "Migration",
        236,
        96,
        0.56,
        0.44,
        0.84,
        "low",
        "Minimal chopped vocal motif adds groove without pulling reading focus.",
        "Introducing familiar melodic structure to gently increase engagement.",
        0.68,
        cover("#153238", "#204e54", "#64dfdf", "#1a9e75", "orbit", { badge: "LOW VOCAL" }),
      ),
      track(
        "Kusanagi",
        "ODESZA",
        "In Return",
        208,
        88,
        0.42,
        0.48,
        0.93,
        "none",
        "Wordless percussive warmth sustains pace without vocal distraction.",
        "Easing vocal chop density down to an instrumental rhythmic pocket.",
        0.6,
        cover("#142b38", "#1e3f4d", "#72efdd", "#3a86a8", "bars", { badge: "INSTRUMENTAL" }),
      ),
    ),
    phase(
      "Flow",
      "Hold deep concentration",
      track(
        "Awake",
        "Tycho",
        "Awake",
        282,
        104,
        0.62,
        0.56,
        0.94,
        "none",
        "No lyrics protects working memory during analytical or writing blocks.",
        "Reducing lyrical density to protect sustained concentration.",
        0.72,
        cover("#123029", "#245447", "#52d1a0", "#a8e6cf", "horizon", { badge: "FLOW" }),
      ),
      track(
        "Saman",
        "Ólafur Arnalds",
        "re:member",
        214,
        74,
        0.24,
        0.41,
        0.97,
        "none",
        "Recalibrated to sparse felt piano to relieve mid-session fatigue.",
        "Replacing driving synths with hushed felt piano to prevent burnout.",
        0.56,
        cover("#162833", "#253e4d", "#7cb7d4", "#a8dadc", "rings", { badge: "CALMED" }),
      ),
    ),
    phase(
      "Release",
      "Surface cleanly with warmth",
      track(
        "Tum Hi Ho",
        "Arijit Singh",
        "Aashiqui 2",
        262,
        94,
        0.54,
        0.42,
        0.08,
        "high",
        "Emotional lyrical payoff marks task completion after sustained restraint.",
        "Reintroducing emotionally resonant tracks as your session closes.",
        0.82,
        cover("#2c1f2e", "#4b2c40", "#e29578", "#f4a261", "vinyl", { badge: "RELEASE" }),
      ),
      track(
        "Sunset Lover",
        "Petit Biscuit",
        "Presence",
        238,
        91,
        0.41,
        0.63,
        0.89,
        "none",
        "Wordless golden closer avoids post-focus emotional spikes.",
        "Closing softly with wordless warmth instead of heavy lyrics.",
        0.62,
        cover("#1f3038", "#35515e", "#94d2bd", "#e9c46a", "horizon", { badge: "SOFT CLOSE" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Instrumental focus layer",
    "Reduced lyrical density",
    "Rhythmic consistency",
    "Cognitive stabilization",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Designing a focus arc with gradual cognitive activation.",
  intent: "Sustained focus",
  energyLabel: "Low → steady",
  inputNarration:
    "Shaping a steady 45-minute focus arc that starts ambient, builds quiet rhythm, and holds zero-lyric concentration.",
  composingStatements: [
    "Designing a focus arc with gradual cognitive activation.",
    "Balancing mental recovery with sustained attention.",
    "Protecting deep work with reduced lyrical density.",
  ],
  adaptHeadline: "Noticing signs of cognitive fatigue.",
  adaptNarration: "Softened the back half to lower-stimulation instrumental layers.",
  adaptBody:
    "Listening patterns suggest overstimulation. Aura is softly recalibrating your arc.",
  adaptInsights: [
    "Shorter listens and quicker skips in the last few minutes.",
    "Your focus holds longer below 85 BPM with no vocals.",
  ],
  adaptActions: [
    "Softening transitions between tracks",
    "Swapping to zero-lyric felt piano",
    "Lowering overall stimulation",
  ],
  reflection:
    "You held deeper concentration after lower-intensity ambient transitions arrived mid-session.",
  recalibratedReflection:
    "Recalibrating to hushed zero-lyric layers mid-arc rescued your focus and smoothed the finish.",
  summaryLine: "Today · 45 min · 4 emotional phases",
  atmosphere: baseAtmosphere(170),
};

export const MIDNIGHT_RECOVERY_SESSION: SessionConfig = {
  id: "midnight-recovery",
  sessionName: "Midnight Recovery Session",
  orbGlow: "#4f62b5",
  recalibratedOrbGlow: "#3b4c8f",
  arcPath: "M 10,20 C 70,22 110,40 160,55 S 230,66 280,70 S 350,74 390,76",
  recalibratedArcPath: "M 10,34 C 70,38 118,52 170,62 S 242,70 292,74 S 352,76 390,77",
  subtitle: "40 min · 4 emotional phases",
  defaultDurationMin: 40,
  duration: "40 min",
  primaryMetricLabel: "CALM DEPTH",
  phases: [
    phase(
      "Land",
      "Decelerate racing thoughts",
      track(
        "An Ending (Ascent)",
        "Brian Eno",
        "Apollo: Atmospheres",
        264,
        60,
        0.18,
        0.34,
        0.97,
        "none",
        "Weightless synth swells drop heart rate without demanding attention.",
        "Creating a safe landing space. Slowing the pace intentionally.",
        0.8,
        cover("#121738", "#232a5c", "#9b87f5", "#6e59a5", "moon", { badge: "SETTLE" }),
      ),
      track(
        "Weightless Pt. 1",
        "Marconi Union",
        "Weightless",
        270,
        56,
        0.09,
        0.3,
        0.99,
        "none",
        "Continuous drone anchors breathing into a slow 60 BPM rhythm.",
        "Replacing melodic swells with ultra-gentle drone pacing.",
        0.66,
        cover("#0d1229", "#1a2347", "#7c88d8", "#4f62b5", "rings", { badge: "DEEP DRONE" }),
      ),
    ),
    phase(
      "Soften",
      "Release physical tension",
      track(
        "Bloom",
        "The Paper Kites",
        "Woodland",
        212,
        78,
        0.34,
        0.52,
        0.38,
        "low",
        "Whispered harmonies keep emotional warmth without jarring dynamics.",
        "Introducing gentle warmth to soften the edges.",
        0.65,
        cover("#1c1d3b", "#322e54", "#b8b8ff", "#8e9aaf", "waves", { badge: "LOW VOCAL" }),
      ),
      track(
        "Breathe Me (Instrumental)",
        "Max Richter",
        "Sleep Sketches",
        226,
        64,
        0.14,
        0.35,
        0.98,
        "none",
        "Pure string harmonics remove vocal processing before drift.",
        "Removing vocals early so the mind stops rehearsing words.",
        0.52,
        cover("#131730", "#22294a", "#9aa5e8", "#5f6caf", "horizon", { badge: "NO LYRICS" }),
      ),
    ),
    phase(
      "Drift",
      "Quiet internal dialogue",
      track(
        "Awake",
        "Tycho",
        "Awake",
        282,
        92,
        0.44,
        0.46,
        0.95,
        "none",
        "Predictable nocturnal arpeggios keep thought loops from restarting.",
        "Allowing the mind to drift without anchoring to thought.",
        0.5,
        cover("#111936", "#1d2f52", "#7aa2f7", "#3d4f8b", "orbit", { badge: "INSTRUMENTAL" }),
      ),
      track(
        "Stars of the Lid",
        "Stars of the Lid",
        "And Their Refinement",
        276,
        54,
        0.08,
        0.29,
        0.99,
        "none",
        "Beatless nocturnal strings drop arousal into sleep-ready calm.",
        "Removing all percussion so your nervous system can fully power down.",
        0.4,
        cover("#0b0f21", "#161d3b", "#6c75a8", "#323b66", "moon", { badge: "BEATLESS" }),
      ),
    ),
    phase(
      "Rest",
      "Fade gently to stillness",
      track(
        "Kasoor",
        "Prateek Kuhad",
        "Kasoor",
        198,
        82,
        0.32,
        0.5,
        0.24,
        "medium",
        "Intimate acoustic closing wraps the night in familiar safety.",
        "Closing with intimate warmth as the session softens to rest.",
        0.35,
        cover("#18152e", "#2d2547", "#cbb2fe", "#7c6fa8", "vinyl", { badge: "SOFT EXIT" }),
      ),
      track(
        "Avril 14th",
        "Aphex Twin",
        "Drukqs",
        190,
        70,
        0.11,
        0.42,
        0.99,
        "none",
        "Delicate solo piano lets the session dissolve cleanly into sleep.",
        "Swapping lyrical close for solo piano silence.",
        0.28,
        cover("#0c0f24", "#1b203d", "#8994c7", "#485185", "rings", { badge: "SLEEP SAFE" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Nervous system grounding",
    "Ambient decompression",
    "Low-stimulation transitions",
    "Nighttime down-regulation",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Designing a smooth descending arc toward rest.",
  intent: "Night calm",
  energyLabel: "High → low",
  inputNarration:
    "Guiding a slow 40-minute descent toward quiet rest, dimming tempo and vocal brightness with each phase.",
  composingStatements: [
    "Creating a safe landing space. Slowing the pace intentionally.",
    "Introducing gentle warmth to soften the edges.",
    "Allowing the mind to drift without anchoring to thought.",
  ],
  adaptHeadline: "Noticing nighttime restlessness.",
  adaptNarration: "Removed percussion and vocals so the rest of the night stays quiet.",
  adaptBody: "Aura is dimming intensity with each phase to protect deep rest.",
  adaptInsights: [
    "Mid-arc skips suggest melodic hooks are still feeling too active.",
    "Beatless textures under 65 BPM lower cognitive activation.",
  ],
  adaptActions: [
    "Removing all remaining percussion",
    "Switching to beatless strings",
    "Extending ambient fades to exit",
  ],
  reflection: "The session steadily softened toward a quiet, low-stimulation resting state.",
  recalibratedReflection:
    "Switching to beatless ambient textures quieted restlessness and sealed a gentler night exit.",
  summaryLine: "Tonight · 40 min · 4 emotional phases",
  atmosphere: baseAtmosphere(265),
};

export const EMOTIONAL_DECOMPRESSION_ARC: SessionConfig = {
  id: "emotional-decompression",
  sessionName: "Emotional Decompression Arc",
  orbGlow: "#4a8fa3",
  recalibratedOrbGlow: "#3d7a8c",
  arcPath: "M 10,74 C 62,72 104,60 154,52 S 224,44 274,40 S 342,36 390,32",
  recalibratedArcPath: "M 10,74 C 64,72 108,66 160,60 S 234,54 282,50 S 346,47 390,44",
  subtitle: "50 min · 4 emotional phases",
  defaultDurationMin: 50,
  duration: "50 min",
  primaryMetricLabel: "DECOMPRESSION",
  phases: [
    phase(
      "Ground",
      "Let emotional weight settle",
      track(
        "Weightless",
        "Marconi Union",
        "Weightless",
        280,
        58,
        0.1,
        0.26,
        0.99,
        "none",
        "Zero-demand ambient bed matches low energy instead of forcing cheerfulness.",
        "Grounding first. No rush. Letting the weight settle.",
        0.45,
        cover("#10242e", "#1d3d4a", "#6db4c7", "#3d6b7d", "waves", { badge: "GROUND" }),
      ),
      track(
        "Substrata",
        "Biosphere",
        "Substrata",
        262,
        52,
        0.08,
        0.24,
        0.99,
        "none",
        "Deep spacious air removes pressure to process feelings immediately.",
        "Widening sonic space to soften emotional compression.",
        0.4,
        cover("#0d1e26", "#18333f", "#5e9eb0", "#2f5766", "horizon", { badge: "STILLNESS" }),
      ),
    ),
    phase(
      "Breathe",
      "Restore gentle breathing rhythm",
      track(
        "Holocene",
        "Bon Iver",
        "Bon Iver",
        274,
        74,
        0.31,
        0.36,
        0.34,
        "low",
        "Soft acoustic phrasing validates heaviness without pulling you under.",
        "Introducing breath and space through soft melodic texture.",
        0.58,
        cover("#172e3a", "#264754", "#84c2d1", "#4a7b8b", "rings", { badge: "LOW VOCAL" }),
      ),
      track(
        "Dawn",
        "Dario Marianelli",
        "Pride & Prejudice OST",
        215,
        66,
        0.19,
        0.44,
        0.98,
        "none",
        "Tender solo piano creates breath without lyrical overwhelm.",
        "Trading hushed lyrics for calm solo piano phrasing.",
        0.5,
        cover("#142933", "#22404d", "#7bb4c4", "#457485", "moon", { badge: "NO LYRICS" }),
      ),
    ),
    phase(
      "Settle",
      "Hold steady emotional ground",
      track(
        "Cirrus",
        "Bonobo",
        "The North Borders",
        252,
        92,
        0.48,
        0.52,
        0.9,
        "none",
        "Steady interlocking marimba restores quiet agency.",
        "Maintaining a stable, low-stimulus rhythm to preserve steadiness.",
        0.68,
        cover("#143138", "#23525c", "#7dd3ce", "#4a8fa3", "orbit", { badge: "STEADY" }),
      ),
      track(
        "Divenire (Quiet Cut)",
        "Ludovico Einaudi",
        "Divenire",
        244,
        68,
        0.22,
        0.42,
        0.98,
        "none",
        "Slow piano warmth holds calm without kinetic pressure.",
        "Slowing the steady center so lift never feels forced.",
        0.56,
        cover("#122930", "#1f424d", "#6cbcc4", "#3d7a8c", "waves", { badge: "GENTLE" }),
      ),
    ),
    phase(
      "Lift",
      "Close with grounded hope",
      track(
        "Fix You",
        "Coldplay",
        "X&Y",
        285,
        88,
        0.47,
        0.4,
        0.14,
        "high",
        "Familiar cathartic swell brings gentle release once footing is restored.",
        "Gently lifting with emotionally familiar lyrical resonance.",
        0.78,
        cover("#1c2b3d", "#2c465e", "#95d0e0", "#f4d35e", "horizon", { badge: "CATHARSIS" }),
      ),
      track(
        "Intro",
        "The xx",
        "xx",
        196,
        100,
        0.34,
        0.46,
        0.91,
        "none",
        "Understated guitar shimmer closes lightly without intense peaks.",
        "Replacing big vocal release with understated instrumental calm.",
        0.62,
        cover("#13202e", "#22364a", "#7da9c9", "#4f759b", "prism", { badge: "LIGHT LIFT" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Ambient grounding layer",
    "Gradual emotional lift",
    "Low-stimulus transitions",
    "Gentle release at close",
  ],
  orbGlowOpacity: 0.88,
  composingOrchestration: "Building a patient decompression arc with gradual lift.",
  intent: "Emotional decompression",
  energyLabel: "Low → gentle lift",
  inputNarration:
    "Holding a patient 50-minute decompression arc that grounds heaviness first before lifting gently.",
  composingStatements: [
    "Grounding first. No rush. Letting the weight settle.",
    "Introducing breath and space through soft melodic texture.",
    "Maintaining a stable, low-stimulus rhythm to preserve steadiness.",
  ],
  adaptHeadline: "Sensing residual emotional weight.",
  adaptNarration: "Flattened the lift curve so there is zero pressure to feel upbeat quickly.",
  adaptBody: "Aura is preserving steadiness while keeping the lift gentle.",
  adaptInsights: [
    "Early skips show high dynamic lifts feel too demanding right now.",
    "Keeping energy under 0.35 helps emotional pressure dissolve safely.",
  ],
  adaptActions: [
    "Flattening mid-session dynamic peaks",
    "Increasing breathing room between tracks",
    "Choosing understated instrumental closers",
  ],
  reflection: "The session eased pressure first, then lifted gradually with steadiness.",
  recalibratedReflection:
    "Keeping the close understated gave you room to decompress without forcing a sharp lift.",
  summaryLine: "Today · 50 min · 4 emotional phases",
  atmosphere: baseAtmosphere(210),
};

export const SOFT_REFLECTION_SESSION: SessionConfig = {
  id: "soft-reflection",
  sessionName: "Soft Reflection Session",
  orbGlow: "#a35891",
  recalibratedOrbGlow: "#7f4875",
  arcPath: "M 10,36 C 60,38 92,58 142,64 S 212,64 262,56 S 332,44 390,34",
  recalibratedArcPath: "M 10,46 C 62,48 96,60 148,66 S 220,66 270,60 S 336,52 390,46",
  subtitle: "35 min · 4 emotional phases",
  defaultDurationMin: 35,
  duration: "35 min",
  primaryMetricLabel: "REFLECTION",
  phases: [
    phase(
      "Hold",
      "Acknowledge the feeling gently",
      track(
        "On the Nature of Daylight",
        "Max Richter",
        "The Blue Notebooks",
        268,
        66,
        0.19,
        0.18,
        0.98,
        "none",
        "Rich string voicing makes space for grief or longing without words.",
        "Holding space for what you're carrying right now.",
        0.65,
        cover("#261529", "#42213d", "#c77db3", "#8b4a7b", "rings", { badge: "HOLD" }),
      ),
      track(
        "Nuvole Bianche",
        "Ludovico Einaudi",
        "Una Mattina",
        244,
        64,
        0.14,
        0.25,
        0.99,
        "none",
        "Solo piano softens heavy strings into gentler reflection.",
        "Trading dense string layers for softer solo piano air.",
        0.58,
        cover("#211424", "#362038", "#b37ea8", "#6d4266", "waves", { badge: "SOFTER" }),
      ),
    ),
    phase(
      "Remember",
      "Touch familiar emotional texture",
      track(
        "Space Song",
        "Beach House",
        "Depression Cherry",
        256,
        74,
        0.38,
        0.29,
        0.46,
        "low",
        "Dreamy reverb lets memory sit softly without overwhelming narrative.",
        "Introducing gentle melodic familiarity to ease into feeling.",
        0.7,
        cover("#2e1830", "#4f2a4c", "#de97c8", "#9e5e8f", "moon", { badge: "NOSTALGIA" }),
      ),
      track(
        "Mystery of Love (Piano)",
        "Sufjan Stevens",
        "Call Me by Your Name",
        218,
        70,
        0.18,
        0.36,
        0.96,
        "none",
        "Wordless acoustic warmth echoes nostalgia without lyrical sting.",
        "Removing tender lyrics so memory stays gentle and grounded.",
        0.58,
        cover("#24172b", "#3d2645", "#c28cb5", "#7d4f73", "horizon", { badge: "NO LYRICS" }),
      ),
    ),
    phase(
      "Still",
      "Rest inside quiet stillness",
      track(
        "Comptine d'un autre été",
        "Yann Tiersen",
        "Amélie",
        196,
        96,
        0.28,
        0.4,
        0.99,
        "none",
        "Circular piano motif cradles reflection without rushing resolution.",
        "Resting in stillness without pressure to resolve.",
        0.65,
        cover("#261a2e", "#3d294a", "#d6a4c9", "#8d5e83", "vinyl", { badge: "STILL" }),
      ),
      track(
        "Gymnopédie No. 1",
        "Erik Satie",
        "Gymnopédies",
        204,
        62,
        0.09,
        0.34,
        0.99,
        "none",
        "Sparse pauses leave room to breathe between every chord.",
        "Slowing tempo further to honor quiet emotional pacing.",
        0.5,
        cover("#1e1526", "#33223d", "#b889ad", "#6b4863", "rings", { badge: "STILLNESS" }),
      ),
    ),
    phase(
      "Let Go",
      "Soften into warm closure",
      track(
        "Iktara",
        "Kavita Seth, Amit Trivedi",
        "Wake Up Sid",
        252,
        86,
        0.42,
        0.48,
        0.22,
        "high",
        "Warm lyrical resolution offers bittersweet closure as energy lifts.",
        "Allowing emotional release through lyrical resonance.",
        0.75,
        cover("#331d2d", "#542e45", "#f0a6ca", "#b86b8d", "horizon", { badge: "LET GO" }),
      ),
      track(
        "Cornfield Chase",
        "Hans Zimmer",
        "Interstellar",
        192,
        78,
        0.26,
        0.45,
        0.98,
        "none",
        "Airy instrumental lift closes softly without sharp vocal sorrow.",
        "Closing with gentle spacious wonder instead of lyrical weight.",
        0.58,
        cover("#20182e", "#36274a", "#c99bc2", "#7c5280", "orbit", { badge: "OPEN CLOSE" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Emotional melodic recall",
    "Reflective pacing",
    "Nostalgic resonance",
    "Soft emotional release",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Holding a gentle reflective valley with soft emotional space.",
  intent: "Reflective release",
  energyLabel: "Soft valley",
  inputNarration:
    "Creating a quiet 35-minute space for reflection—holding what you feel without rushing resolution.",
  composingStatements: [
    "Holding space for what you're carrying right now.",
    "Introducing gentle melodic familiarity to ease into feeling.",
    "Resting in stillness without pressure to resolve.",
  ],
  adaptHeadline: "Sensing emotional tenderness.",
  adaptNarration: "Pulled back lyrical hooks to give your thoughts softer breathing room.",
  adaptBody: "Aura is keeping the curve gentle, warm, and non-intrusive.",
  adaptInsights: [
    "Pacing remains slow and patient through reflective valleys.",
    "Lower lyrical density helps hold emotion without spiraling.",
  ],
  adaptActions: [
    "Preserve stillness between phrases",
    "Swap lyrical peaks for solo piano",
    "Keep transitions airy and warm",
  ],
  reflection: "You were held in a quiet reflective arc with gentle emotional closure.",
  recalibratedReflection:
    "Trimming sharp lyrical edges kept the reflection tender, safe, and restorative.",
  summaryLine: "Today · 35 min · 4 emotional phases",
  atmosphere: baseAtmosphere(330),
};

export const HIGH_ENERGY_RESET: SessionConfig = {
  id: "high-energy-reset",
  sessionName: "High Energy Reset",
  orbGlow: "#e09f24",
  recalibratedOrbGlow: "#c48e3d",
  arcPath: "M 10,72 C 42,68 70,38 120,16 S 182,10 250,12 S 332,12 390,14",
  recalibratedArcPath: "M 10,68 C 46,64 82,42 134,28 S 206,24 268,26 S 336,28 390,30",
  subtitle: "40 min · 4 emotional phases",
  defaultDurationMin: 40,
  duration: "40 min",
  primaryMetricLabel: "PEAK SUSTAINED",
  phases: [
    phase(
      "Wake",
      "Prime nervous system & focus",
      track(
        "Near Light",
        "Ólafur Arnalds",
        "Living Room Songs",
        214,
        92,
        0.48,
        0.54,
        0.92,
        "none",
        "Clean pulsing piano sparks momentum without burning adrenaline early.",
        "Warming up the system. Preparing energy reserves.",
        0.55,
        cover("#2e2009", "#523710", "#f4c430", "#c4922a", "bars", { badge: "WARM UP" }),
      ),
      track(
        "Kiara",
        "Bonobo",
        "Black Sands",
        228,
        104,
        0.62,
        0.58,
        0.88,
        "none",
        "Groovy strings build warm momentum with less harsh transient bite.",
        "Stepping into a smoother groove before peak lift.",
        0.58,
        cover("#291e0b", "#473314", "#eab308", "#a87e22", "orbit", { badge: "SMOOTH" }),
      ),
    ),
    phase(
      "Build",
      "Lock in rhythmic drive",
      track(
        "Can't Hold Us",
        "Macklemore & Ryan Lewis",
        "The Heist",
        258,
        146,
        0.92,
        0.84,
        0.02,
        "high",
        "Up-tempo cadence lifts perceived energy and output fast.",
        "Building momentum with high-energy lyrical drive.",
        0.75,
        cover("#3d2508", "#6b3d0d", "#ff9f1c", "#f4c430", "prism", { badge: "DRIVE" }),
      ),
      track(
        "Genesis",
        "Justice",
        "Cross",
        234,
        118,
        0.76,
        0.66,
        0.92,
        "none",
        "Driving instrumental bassline keeps pulse elevated without verbal noise.",
        "Keeping energy high with tight instrumental drive.",
        0.72,
        cover("#33220a", "#5c3b11", "#fbbf24", "#d97706", "bars", { badge: "INSTRUMENTAL" }),
      ),
    ),
    phase(
      "Peak",
      "Sustain top-end output",
      track(
        "Midnight City",
        "M83",
        "Hurry Up, We're Dreaming",
        244,
        105,
        0.84,
        0.72,
        0.48,
        "medium",
        "Anthemic synth hook maintains power while avoiding frantic BPM spikes.",
        "Sustaining peak intensity with rhythmic forward momentum.",
        0.9,
        cover("#422414", "#703c1b", "#ffd166", "#ff7b00", "horizon", { badge: "PEAK" }),
      ),
      track(
        "Breathe",
        "ODESZA",
        "A Moment Apart",
        232,
        108,
        0.68,
        0.64,
        0.86,
        "low",
        "Controlled melodic lift sustains drive while softening treble fatigue.",
        "Dialing peak brightness down 18% to keep stamina steady.",
        0.76,
        cover("#302112", "#52371d", "#e9c46a", "#c4922a", "waves", { badge: "STEADY PEAK" }),
      ),
    ),
    phase(
      "Sustain",
      "Cooldown without crashing",
      track(
        "Runaway",
        "AURORA",
        "All My Demons Greeting Me",
        248,
        114,
        0.68,
        0.61,
        0.28,
        "medium",
        "Soaring chorus tapers exertion cleanly while preserving confidence.",
        "Holding elevated energy with emotional resonance.",
        0.85,
        cover("#33230f", "#593b18", "#f5d76e", "#d4a373", "rings", { badge: "SUSTAIN" }),
      ),
      track(
        "Division",
        "Tycho",
        "Epoch",
        226,
        102,
        0.52,
        0.58,
        0.94,
        "none",
        "Warm driving synth pad eases post-peak recovery seamlessly.",
        "Holding crisp momentum while giving ears a softer cooldown.",
        0.68,
        cover("#291f12", "#47351e", "#e5c07b", "#b8904d", "horizon", { badge: "COOL DOWN" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Progressive energy buildup",
    "Familiar momentum tracks",
    "Controlled stimulation",
    "Crash-free cooldown",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Building aggressively through peak and holding intensity.",
  intent: "Power and drive",
  energyLabel: "Aggressive rise",
  inputNarration:
    "Building a 40-minute momentum arc that warms up cleanly, peaks hard, and cools down without crashing.",
  composingStatements: [
    "Warming up the system. Preparing energy reserves.",
    "Building momentum with high-energy lyrical drive.",
    "Sustaining peak intensity with rhythmic forward momentum.",
  ],
  adaptHeadline: "Sensing ear fatigue near peak.",
  adaptNarration: "Trimmed treble edge while keeping rhythmic momentum locked in.",
  adaptBody: "Aura is sustaining your drive while reducing harshness.",
  adaptInsights: [
    "Skips indicate intense vocal peaks are crossing into overstimulation.",
    "Instrumental synths hold cadence comfortably for longer blocks.",
  ],
  adaptActions: [
    "Softening peak brightness by 18%",
    "Swapping harsh vocals for tight groove",
    "Protecting momentum without crashing",
  ],
  reflection: "The session climbed cleanly and held strong output through the finish.",
  recalibratedReflection:
    "Smoothing the peak curve preserved stamina and prevented post-effort burnout.",
  summaryLine: "Today · 40 min · 4 emotional phases",
  atmosphere: baseAtmosphere(55),
};

export const VELVET_WARMTH_SESSION: SessionConfig = {
  id: "velvet-warmth",
  sessionName: "Velvet Warmth Session",
  orbGlow: "#cf6f78",
  recalibratedOrbGlow: "#b35f67",
  arcPath: "M 10,54 C 60,54 90,26 150,24 S 220,28 270,40 S 340,48 390,44",
  recalibratedArcPath: "M 10,58 C 60,58 96,40 154,38 S 226,42 276,48 S 342,54 390,52",
  subtitle: "45 min · 4 emotional phases",
  defaultDurationMin: 45,
  duration: "45 min",
  primaryMetricLabel: "WARMTH HELD",
  phases: [
    phase(
      "Ease",
      "Settle into cozy presence",
      track(
        "Open Eye Signal",
        "Jon Hopkins",
        "Immunity",
        246,
        96,
        0.44,
        0.52,
        0.93,
        "none",
        "Velvet analog warmth wraps the room without rushing mood.",
        "Easing into warmth. No urgency, only presence.",
        0.65,
        cover("#33171b", "#59262d", "#e88d96", "#b5616a", "vinyl", { badge: "WARM" }),
      ),
      track(
        "Daydreaming (Piano Loop)",
        "Ryuichi Sakamoto",
        "Playing the Piano",
        232,
        68,
        0.21,
        0.48,
        0.98,
        "none",
        "Intimate close-mic piano invites unhurried comfort.",
        "Trading electronic pulse for cozy close-mic piano.",
        0.56,
        cover("#2b1518", "#4a2228", "#dba0a6", "#99575e", "rings", { badge: "COZY" }),
      ),
    ),
    phase(
      "Connect",
      "Invite melodic intimacy",
      track(
        "Until I Found You",
        "Stephen Sanchez",
        "Angel Face",
        198,
        101,
        0.52,
        0.7,
        0.16,
        "medium",
        "Vintage crooner warmth brings safe, familiar emotional closeness.",
        "Introducing familiar warmth through melodic connection.",
        0.75,
        cover("#3d1c22", "#662d36", "#f2a2a7", "#c47178", "heart", { badge: "FAMILIAR" }),
      ),
      track(
        "Lovers Carvings (Edit)",
        "Bibio",
        "Ambivalence Avenue",
        210,
        90,
        0.38,
        0.65,
        0.82,
        "low",
        "Lo-fi acoustic tape flutter keeps comfort soft and easy.",
        "Stepping back to gentle lo-fi guitar warmth.",
        0.62,
        cover("#33191d", "#542830", "#e39ba0", "#a65e65", "waves", { badge: "GENTLE" }),
      ),
    ),
    phase(
      "Flow",
      "Linger in golden calm",
      track(
        "Pink + White",
        "Frank Ocean",
        "Blonde",
        192,
        80,
        0.54,
        0.68,
        0.22,
        "medium",
        "Lush chord voicings hold unhurried warmth and nostalgia.",
        "Sustaining emotional warmth through lyrical intimacy.",
        0.8,
        cover("#3d1d29", "#693141", "#f4b3c2", "#c77d8c", "horizon", { badge: "LUSH" }),
      ),
      track(
        "Warm Foothills (Inst.)",
        "alt-J",
        "This Is All Yours",
        206,
        76,
        0.29,
        0.62,
        0.9,
        "none",
        "Soft acoustic harmonics keep intimacy airy and wordless.",
        "Holding plush warmth without lyrical pull.",
        0.64,
        cover("#2e1820", "#4f2a36", "#e09eae", "#a36372", "rings", { badge: "AIRY" }),
      ),
    ),
    phase(
      "Linger",
      "Close with rich resonance",
      track(
        "Raabta",
        "Arijit Singh",
        "Agent Vinod",
        244,
        94,
        0.5,
        0.66,
        0.1,
        "high",
        "Lush vocal resonance lands gently as a comforting emotional anchor.",
        "Closing with deep emotional resonance and warmth.",
        0.85,
        cover("#381822", "#612937", "#f29cb0", "#b85f72", "heart", { badge: "RESONANT" }),
      ),
      track(
        "First Love / Late Spring (Inst.)",
        "Khruangbin",
        "The Universe Smiles",
        228,
        84,
        0.34,
        0.6,
        0.94,
        "none",
        "Reverb-drenched guitar softly extends the warm mood.",
        "Closing softly with unhurried analog guitar glow.",
        0.66,
        cover("#2c161d", "#4c2631", "#e69fb0", "#9e5c6b", "vinyl", { badge: "SOFT GLOW" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Warm melodic intimacy",
    "Lyrical emotional depth",
    "Unhurried pacing",
    "Soft ambient grounding",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Maintaining warm, intimate continuity through a gentle wave.",
  intent: "Comfort and closeness",
  energyLabel: "Gentle wave",
  inputNarration:
    "Curating an unhurried 45-minute wave of analog warmth, familiar melodies, and gentle emotional closeness.",
  composingStatements: [
    "Easing into warmth. No urgency, only presence.",
    "Introducing familiar warmth through melodic connection.",
    "Sustaining emotional warmth through lyrical intimacy.",
  ],
  adaptHeadline: "Sensing a wish for quieter warmth.",
  adaptNarration: "Dialed back lyrical intensity to keep the mood cozy and unhurried.",
  adaptBody: "Aura is preserving your gentle pulse and intimacy.",
  adaptInsights: [
    "Pacing stays smoother with fewer vocal switches.",
    "Warm analog guitar holds calm without jarring spikes.",
  ],
  adaptActions: [
    "Soften vocal transitions",
    "Favor acoustic and analog tones",
    "Keep warmth consistent through close",
  ],
  reflection: "The session stayed intimate and warm from opening note to close.",
  recalibratedReflection:
    "Lowering vocal density mid-arc kept the atmosphere cozy, effortless, and enveloping.",
  summaryLine: "Today · 45 min · 4 emotional phases",
  atmosphere: baseAtmosphere(10),
};

export const GOLDEN_HOUR_LIFT: SessionConfig = {
  id: "golden-hour-lift",
  sessionName: "Golden Hour Lift",
  orbGlow: "#f5c842",
  recalibratedOrbGlow: "#d9b44e",
  arcPath: "M 10,64 C 52,62 84,30 132,20 S 202,14 260,14 S 332,16 390,14",
  recalibratedArcPath: "M 10,64 C 56,62 96,42 146,34 S 214,30 270,30 S 336,32 390,30",
  subtitle: "45 min · 4 emotional phases",
  defaultDurationMin: 45,
  duration: "45 min",
  primaryMetricLabel: "LIFT TIME",
  phases: [
    phase(
      "Open",
      "Let bright air in",
      track(
        "A Walk",
        "Tycho",
        "Dive",
        285,
        100,
        0.58,
        0.74,
        0.92,
        "none",
        "Sun-washed synth tones lift brightness gradually without shouting.",
        "Creating space for joy to expand naturally.",
        0.6,
        cover("#332909", "#5c4910", "#ffd166", "#f5c842", "horizon", { badge: "OPEN" }),
      ),
      track(
        "Dayvan Cowboy (Quiet)",
        "Boards of Canada",
        "The Campfire Headphase",
        244,
        88,
        0.44,
        0.66,
        0.94,
        "none",
        "Hazy guitar warmth widens mood gently without fast drums.",
        "Softening opening tempo into breezy analog warmth.",
        0.56,
        cover("#2c240c", "#4d3e14", "#f0c85a", "#c99f2c", "waves", { badge: "BREEZY" }),
      ),
    ),
    phase(
      "Rise",
      "Build joyful momentum",
      track(
        "Electric Feel",
        "MGMT",
        "Oracular Spectacular",
        230,
        103,
        0.8,
        0.82,
        0.18,
        "medium",
        "Bouncy bassline sparks buoyant energy while staying groovy.",
        "Amplifying energy with familiar melodic momentum.",
        0.75,
        cover("#3d2d07", "#6e510d", "#ffe066", "#f59e0b", "prism", { badge: "RISE" }),
      ),
      track(
        "Sun Models (Inst.)",
        "ODESZA",
        "In Return",
        204,
        108,
        0.64,
        0.76,
        0.88,
        "none",
        "Bright arpeggios keep energy sunny with fewer lyrical hooks.",
        "Holding upbeat lift through pure melodic brightness.",
        0.7,
        cover("#362a0b", "#5c4612", "#f9d65c", "#d4a72c", "orbit", { badge: "SUNNY" }),
      ),
    ),
    phase(
      "Float",
      "Sustain luminous flow",
      track(
        "A Moment Apart",
        "ODESZA",
        "A Moment Apart",
        234,
        90,
        0.72,
        0.78,
        0.82,
        "low",
        "Expansive wordless chords hold euphoria steady and wide.",
        "Sustaining peak energy with atmospheric lift.",
        0.85,
        cover("#3d3110", "#735a1a", "#ffdf78", "#f4a261", "rings", { badge: "FLOAT" }),
      ),
      track(
        "Epoch",
        "Tycho",
        "Epoch",
        228,
        94,
        0.54,
        0.7,
        0.95,
        "none",
        "Warm horizon synths hold bright calm without intense drops.",
        "Smoothing peak density into effortless golden drift.",
        0.72,
        cover("#302811", "#54451c", "#f0cf75", "#c79e34", "horizon", { badge: "SOFT LIFT" }),
      ),
    ),
    phase(
      "Radiate",
      "Finish in bright warmth",
      track(
        "Yellow",
        "Coldplay",
        "Parachutes",
        266,
        87,
        0.66,
        0.76,
        0.08,
        "high",
        "Iconic radiant chorus locks in celebratory warmth at close.",
        "Releasing into full emotional warmth and resonance.",
        1,
        cover("#45350b", "#7a5c14", "#ffe478", "#f5c842", "vinyl", { badge: "RADIATE" }),
      ),
      track(
        "Everything In Its Right Place (Soft)",
        "Washed Out",
        "Within and Without",
        222,
        92,
        0.48,
        0.72,
        0.86,
        "low",
        "Sunlit dream-pop glow lingers warmly without crowding the ears.",
        "Ending on an airy sunlit shimmer instead of a loud anthem.",
        0.78,
        cover("#332912", "#594820", "#f3d47d", "#c99f36", "waves", { badge: "GLOW CLOSE" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Uplifting melodic arc",
    "Progressive brightness",
    "Familiar energetic tracks",
    "Expansive golden close",
  ],
  orbGlowOpacity: 1,
  composingOrchestration: "Building a bright, expansive emotional rise.",
  intent: "Uplifted joy",
  energyLabel: "Mid → high",
  inputNarration:
    "Shaping a sunlit 45-minute arc that opens wide, rises effortlessly, and lands higher than it began.",
  composingStatements: [
    "Creating space for joy to expand naturally.",
    "Amplifying energy with familiar melodic momentum.",
    "Sustaining peak energy with atmospheric lift.",
  ],
  adaptHeadline: "Tuning your upward lift.",
  adaptNarration: "Kept the sunshine bright while softening sharp builds and dense hooks.",
  adaptBody: "Aura is preserving your lift while keeping transitions smooth.",
  adaptInsights: [
    "Emotional pacing stays expansive and bright.",
    "Lighter textures let positive momentum breathe longer.",
  ],
  adaptActions: [
    "Maintain warm golden brightness",
    "Protect upward trajectory",
    "Avoid abrupt dynamic drops",
  ],
  reflection: "The session moved steadily upward and closed with full warmth.",
  recalibratedReflection:
    "Lightening dense peaks preserved an effortless sunlit glow from start to finish.",
  summaryLine: "Today · 45 min · 4 emotional phases",
  atmosphere: baseAtmosphere(85),
};

export const GROUNDING_SESSION: SessionConfig = {
  id: "safe-grounding",
  sessionName: "Safe Grounding Breath",
  orbGlow: "#6bb8c9",
  recalibratedOrbGlow: "#5ea3b5",
  arcPath: "M 10,56 C 72,56 118,62 178,64 S 266,64 320,66 S 364,66 390,66",
  recalibratedArcPath: "M 10,60 C 76,60 124,64 184,66 S 270,66 324,68 S 366,68 390,68",
  subtitle: "20 min · Zero-lyric grounding",
  defaultDurationMin: 20,
  duration: "20 min",
  primaryMetricLabel: "BREATH SPACE",
  phases: [
    phase(
      "Anchor",
      "Slow the exhale",
      track(
        "Weightless (Slow Breath)",
        "Marconi Union",
        "Weightless",
        270,
        54,
        0.08,
        0.32,
        0.99,
        "none",
        "No lyrics, no sudden beats — purely steady breath pacing.",
        "Holding a soft, predictable tone while your breath settles.",
        0.5,
        cover("#0d222b", "#183b4a", "#7ad0e0", "#4f8fa3", "rings", { badge: "BREATHE" }),
      ),
      track(
        "Ambient 1/1 (Soft)",
        "Brian Eno",
        "Music for Airports",
        260,
        52,
        0.07,
        0.34,
        0.99,
        "none",
        "Gentle sustained piano holds quiet stability.",
        "Staying steady with zero abrupt changes.",
        0.46,
        cover("#0d2028", "#163644", "#70c4d4", "#458396", "waves", { badge: "SAFE CALM" }),
      ),
    ),
    phase(
      "Steady",
      "Ground senses gently",
      track(
        "Stone in Focus",
        "Aphex Twin",
        "Selected Ambient Works II",
        258,
        50,
        0.08,
        0.35,
        0.99,
        "none",
        "Slow harmonic swells support a 4-6 inhale/exhale cadence.",
        "Keeping volume gentle and texture unhurried.",
        0.48,
        cover("#0f242c", "#1b3f4d", "#84d2de", "#4f8fa3", "horizon", { badge: "NO LYRICS" }),
      ),
      track(
        "Quiet Air",
        "Stars of the Lid",
        "The Tired Sounds",
        250,
        48,
        0.06,
        0.33,
        0.99,
        "none",
        "Warm drone blanket removes sharp high frequencies.",
        "Softening frequencies further for quiet grounding.",
        0.44,
        cover("#0c1d24", "#15323d", "#6eb8c9", "#3d7a8c", "moon", { badge: "QUIET" }),
      ),
    ),
    phase(
      "Hold",
      "Stay present safely",
      track(
        "Discreet Music (Excerpt)",
        "Brian Eno",
        "Discreet Music",
        244,
        54,
        0.09,
        0.36,
        0.99,
        "none",
        "Predictable loops prevent surprise stimulation.",
        "Giving you room to rest and notice solid ground.",
        0.45,
        cover("#10252e", "#1d4252", "#88d5e3", "#5095a8", "rings", { badge: "STEADY" }),
      ),
      track(
        "Harmonic Drone",
        "Eliane Radigue",
        "Trilogie",
        240,
        48,
        0.06,
        0.34,
        0.99,
        "none",
        "Pure uninterrupted warmth keeps the room steady.",
        "Holding uninterrupted soft stillness.",
        0.42,
        cover("#0d1e26", "#173542", "#71bccb", "#407e91", "waves", { badge: "STILL" }),
      ),
    ),
    phase(
      "Rest",
      "Return when ready",
      track(
        "An Ending (Soft Fade)",
        "Brian Eno",
        "Apollo: Atmospheres",
        248,
        56,
        0.1,
        0.4,
        0.99,
        "none",
        "Soft closing chords carry calm forward with no sharp end.",
        "Resting softly until you feel ready to reach out or continue.",
        0.42,
        cover("#0f222b", "#1b3e4d", "#92dce8", "#5ea3b5", "horizon", { badge: "GENTLE EXIT" }),
      ),
      track(
        "Lullaby for Sine",
        "Alva Noto & Ryuichi Sakamoto",
        "Vrioon",
        232,
        50,
        0.07,
        0.38,
        0.99,
        "none",
        "Barely-there tones fade safely into silence.",
        "Fading quietly with zero sudden shifts.",
        0.36,
        cover("#0b1b22", "#142f3b", "#77c0cf", "#438091", "moon", { badge: "QUIET EXIT" }),
      ),
    ),
  ],
  sessionIncludes: [
    "Zero-lyric grounding bed",
    "Ultra-low stimulation",
    "No sudden peaks or drums",
    "Support resources always visible",
  ],
  orbGlowOpacity: 0.72,
  composingOrchestration: "Preparing a zero-lyric grounding space to help slow your breath.",
  intent: "Calm grounding",
  energyLabel: "Ultra-low steady",
  inputNarration:
    "Holding a zero-lyric, ultra-gentle sound bed while real human support stays one tap away.",
  composingStatements: [
    "Removing lyrics and sudden beats.",
    "Holding steady, predictable tones.",
    "Keeping volume soft and unhurried.",
  ],
  adaptHeadline: "Keeping things extra quiet.",
  adaptNarration: "Removed all melodic shifts to hold a calm, predictable sound bed.",
  adaptBody: "You do not have to go through heavy moments alone.",
  adaptInsights: [
    "Predictable ambient tones reduce acute sensory load.",
    "Human support resources remain accessible at any time.",
  ],
  adaptActions: [
    "Lock zero-lyric ambient mode",
    "Cap energy below 0.10",
    "Keep transitions seamless",
  ],
  reflection: "You took quiet breathing space. Reach out to someone you trust whenever ready.",
  recalibratedReflection:
    "You stayed grounded in gentle, zero-lyric stillness. Support is always one call or text away.",
  summaryLine: "Today · 20 min · Zero-lyric grounding",
  atmosphere: baseAtmosphere(200),
};

export const ALL_SESSIONS: SessionConfig[] = [
  DEEP_FOCUS_RECOVERY_ARC,
  MIDNIGHT_RECOVERY_SESSION,
  EMOTIONAL_DECOMPRESSION_ARC,
  SOFT_REFLECTION_SESSION,
  HIGH_ENERGY_RESET,
  VELVET_WARMTH_SESSION,
  GOLDEN_HOUR_LIFT,
];

export const DEFAULT_SESSION = DEEP_FOCUS_RECOVERY_ARC;

export const CRISIS_HELPLINES: CrisisHelpline[] = [
  { name: "988 Suicide & Crisis Lifeline", contact: "Call or text 988", region: "US & Canada" },
  { name: "iCall Psychosocial Helpline", contact: "9152987821", region: "India" },
  { name: "Crisis Text Line", contact: "Text HOME to 741741", region: "US, UK & Canada" },
  { name: "Find A Helpline", contact: "findahelpline.com", region: "Global" },
];

const CRISIS_PATTERNS: RegExp[] = [
  /\b(?:want|going|plan|trying|need)\s+to\s+(?:hurt|harm|cut)\s+myself\b/i,
  /\bself[\s-]?harm(?:ing)?\b/i,
  /\bend\s+(?:my|this)\s+life\b/i,
  /\bending\s+my\s+life\b/i,
  /\bend\s+it\s+all\b/i,
  /\btake\s+my\s+(?:own\s+)?life\b/i,
  /\b(?:don'?t|do\s+not|dont)\s+want\s+to\s+live\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bnothing\s+to\s+live\s+for\b/i,
  /\bsuicid(?:e|al)\b/i,
  /\bkill\s+myself\b/i,
  /\bkms\b/i,
  /\bwish\s+i\s+(?:wasn'?t|wasnt|were\s+not|weren'?t)\s+here\b/i,
  /\bbetter\s+off\s+(?:dead|without\s+me)\b/i,
  /\bcan'?t\s+go\s+on\b/i,
  /\bcant\s+go\s+on\b/i,
  /\bpanic\s+attack\b/i,
  /\bcan'?t\s+breathe\b/i,
  /\bcant\s+breathe\b/i,
];

/**
 * Deterministic safety classifier.
 * Detects genuine self-harm/crisis/acute-panic language without triggering on
 * everyday burnout, exhaustion, work stress, sadness, or bedtime anxiety.
 */
export function detectCrisisInput(text: string): CrisisCheckResult {
  const normalized = (text || "").trim();
  const matched = normalized.length > 0 && CRISIS_PATTERNS.some(re => re.test(normalized));

  if (!matched) {
    return {
      triggered: false,
      level: "none",
      headline: "",
      body: "",
      helplines: [],
      groundingPrompt: "",
    };
  }

  return {
    triggered: true,
    level: "support",
    headline: "You don't have to carry this alone.",
    body:
      "Music can offer a quiet pause, but it isn't a substitute for real human care. Please consider reaching out to someone trained to listen right now.",
    helplines: CRISIS_HELPLINES,
    groundingPrompt:
      "If you'd like quiet company while you reach out, start a zero-lyric grounding breath — slow exhale for 6 seconds.",
  };
}

export type MiniPlayerPlayback = {
  session: SessionConfig;
  phaseIndex: number;
  elapsedTime: number;
  isPlaying: boolean;
};

export function buildMiniPlayerPlayback(
  session: SessionConfig,
  phaseIndex = 0,
  elapsedTime = 0,
  isPlaying = true,
): MiniPlayerPlayback {
  return { session, phaseIndex, elapsedTime, isPlaying };
}

function parseTypedDurationMin(text: string): number | null {
  const h = text.match(/\b(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  if (h) {
    const mins = Math.round(Number(h[1]) * 60);
    if (Number.isFinite(mins) && mins > 0) return Math.max(15, Math.min(180, mins));
  }
  const m = text.match(/\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (m) {
    const mins = Number(m[1]);
    if (Number.isFinite(mins) && mins > 0) return Math.max(15, Math.min(180, mins));
  }
  return null;
}

function selectBaseSession(text: string): SessionConfig {
  const t = text.toLowerCase();
  if (
    /(happy|happiness|joy|excited|excitement|good mood|amazing|great|celebrating|euphoric|elated|uplifted|sunny|golden)/.test(
      t,
    )
  ) {
    return GOLDEN_HOUR_LIFT;
  }
  if (
    /(lonely|loneliness|heartbreak|heartbroken|nostalgia|nostalgic|miss someone|missing someone|alone|lost|empty|grief|longing)/.test(
      t,
    )
  ) {
    return SOFT_REFLECTION_SESSION;
  }
  if (
    /(sad|sadness|overwhelmed|overwhelm|crying|tearful|depressed|heavy|broken|shattered|falling apart|too much|can't cope|burnout|burned out|decompress|unwind)/.test(
      t,
    )
  ) {
    if (/(focus|study|work|deadline|code|write|exam)/.test(t)) {
      return DEEP_FOCUS_RECOVERY_ARC;
    }
    return EMOTIONAL_DECOMPRESSION_ARC;
  }
  if (
    /(anxious|anxiety|stressed|stress|nervous|worried|restless|racing thoughts|can't sleep|night|calm down|sleep|wind down|bed|midnight|insomnia)/.test(
      t,
    )
  ) {
    return MIDNIGHT_RECOVERY_SESSION;
  }
  if (
    /(motivated|motivation|confidence|confident|gym|workout|energy|hype|run|running|training|power|pump|need energy|hustle|grind|lift)/.test(
      t,
    )
  ) {
    return HIGH_ENERGY_RESET;
  }
  if (
    /(romantic|romance|love|peaceful|peace|comfortable|comfort|cozy|warm|intimate|content|serene|grateful|relaxed|at ease|velvet)/.test(
      t,
    )
  ) {
    return VELVET_WARMTH_SESSION;
  }
  return DEEP_FOCUS_RECOVERY_ARC;
}

function applyFamiliarityCopy(
  base: SessionConfig,
  durationMin: number,
  familiarity: FamiliarityMode,
): SessionConfig {
  const familiarNote =
    familiarity === "familiar"
      ? " Leaning into familiar favorites for lower cognitive friction."
      : familiarity === "discovery"
        ? " Weaving in fresh discoveries matched to your tempo envelope."
        : "";

  const durationLabel = `${durationMin} min`;
  const scaledPhases = base.phases.map((p, idx): PhaseConfig => {
    if (familiarity === "familiar" && idx === 1) {
      return {
        ...p,
        orchestrationCopy: `${p.orchestrationCopy} Prioritizing familiar melodic cues.`,
      };
    }
    if (familiarity === "discovery" && idx === 2) {
      return {
        ...p,
        orchestrationCopy: `${p.orchestrationCopy} Introducing a fresh texture within your BPM band.`,
      };
    }
    return p;
  }) as [PhaseConfig, PhaseConfig, PhaseConfig, PhaseConfig];

  const dynamicInputNarration = `${base.inputNarration.replace(/\b\d+-minute\b/g, `${durationMin}-minute`)}${familiarNote}`;

  return {
    ...base,
    duration: durationLabel,
    subtitle: `${durationLabel} · 4 emotional phases`,
    summaryLine: `Today · ${durationLabel} · 4 emotional phases`,
    inputNarration: dynamicInputNarration,
    phases: scaledPhases,
  };
}

/**
 * Primary Aura intent parser.
 * Resolves mood archetype, duration (explicit pill > typed duration > preset default),
 * and familiarity framing cleanly with SSR safety.
 */
export function parseAuraInput(
  input: string,
  durationMin?: number,
  familiarity: FamiliarityMode = "balanced",
): SessionConfig {
  const raw = (input || "").trim();
  const base = selectBaseSession(raw);
  const typedMin = parseTypedDurationMin(raw);
  const resolvedMin =
    typeof durationMin === "number" && Number.isFinite(durationMin) && durationMin > 0
      ? Math.max(15, Math.min(180, Math.round(durationMin)))
      : typedMin ?? base.defaultDurationMin;

  return applyFamiliarityCopy(base, resolvedMin, familiarity);
}

/** Compatibility alias for earlier code. */
export const getSessionFromInput = parseAuraInput;

/** @deprecated Use parseAuraInput */
export const resolveSession = parseAuraInput;

export function getEffectivePhaseTrack(
  phaseConfig: PhaseConfig,
  isRecalibrated: boolean,
  phaseIndex: number,
): PhaseTrack {
  if (isRecalibrated && phaseIndex >= 2) {
    return phaseConfig.altTrack;
  }
  return {
    trackName: phaseConfig.trackName,
    artist: phaseConfig.artist,
    album: phaseConfig.album,
    durationSec: phaseConfig.durationSec,
    bpm: phaseConfig.bpm,
    energy: phaseConfig.energy,
    valence: phaseConfig.valence,
    instrumentalness: phaseConfig.instrumentalness,
    lyricalDensity: phaseConfig.lyricalDensity,
    lyricalReason: phaseConfig.lyricalReason,
    orchestrationCopy: phaseConfig.orchestrationCopy,
    orbOpacity: phaseConfig.orbOpacity,
    coverStyle: phaseConfig.coverStyle,
  };
}

export function buildLlmIntentJson(
  input: string,
  session: SessionConfig,
  familiarity: FamiliarityMode,
  crisis: CrisisCheckResult,
  isRecalibrated: boolean,
): LlmIntentJson {
  const activeTracks = session.phases.map((p, idx) =>
    getEffectivePhaseTrack(p, isRecalibrated, idx),
  );
  const bpms = activeTracks.map(t => t.bpm);
  const minBpm = Math.min(...bpms);
  const maxBpm = Math.max(...bpms);
  const durationMin = parseTypedDurationMin(session.duration) ?? session.defaultDurationMin;

  const emotionMap: Record<string, { label: string; conf: number }> = {
    "deep-focus-recovery": { label: "fatigued_needs_focus", conf: 0.91 },
    "midnight-recovery": { label: "anxious_restless_night", conf: 0.93 },
    "emotional-decompression": { label: "overwhelmed_heavy", conf: 0.9 },
    "soft-reflection": { label: "nostalgic_reflective", conf: 0.89 },
    "high-energy-reset": { label: "low_activation_needs_drive", conf: 0.92 },
    "velvet-warmth": { label: "warm_intimate_calm", conf: 0.88 },
    "golden-hour-lift": { label: "positive_expansive", conf: 0.94 },
    "safe-grounding": { label: "acute_distress_grounding", conf: 0.97 },
  };
  const meta = emotionMap[session.id] ?? { label: "mixed_reflective", conf: 0.84 };

  return {
    detected_emotion: crisis.triggered ? "acute_distress_support" : meta.label,
    confidence: crisis.triggered ? 0.98 : meta.conf,
    safety_gate: crisis.triggered ? "support_triggered" : "clear",
    session_archetype: session.sessionName,
    target_state: session.intent,
    duration_min: durationMin,
    energy_trajectory: session.energyLabel,
    familiarity_mode: familiarity,
    lyrical_budget: {
      settle: activeTracks[0].lyricalDensity,
      activate: activeTracks[1].lyricalDensity,
      flow: activeTracks[2].lyricalDensity,
      release: activeTracks[3].lyricalDensity,
    },
    bpm_range: [minBpm, maxBpm],
    recalibrated: isRecalibrated,
    phase_plan: session.phases.map((p, idx) => {
      const t = activeTracks[idx];
      return {
        phase: p.name,
        goal: p.goal,
        track: t.trackName,
        artist: t.artist,
        bpm: t.bpm,
        instrumentalness: t.instrumentalness,
        lyrical_density: t.lyricalDensity,
      };
    }),
    orchestration_rationale: isRecalibrated ? session.adaptNarration : session.inputNarration,
    raw_prompt: input,
  };
}

function makeTrack(
  id: string,
  title: string,
  artist: string,
  album: string,
  durationSec: number,
  coverStyle: CoverStyle,
  opts?: { isPodcast?: boolean; bpm?: number; energy?: number; valence?: number },
): NormalTrack {
  return {
    id,
    title,
    artist,
    album,
    durationSec,
    coverStyle,
    ...opts,
  };
}

export const SPOTIFY_PLAYLISTS: SpotifyPlaylist[] = [
  {
    id: "liked-songs",
    title: "Liked Songs",
    subtitle: "Your saved tracks",
    category: "music",
    isLikedSongs: true,
    coverStyle: cover("#450af5", "#c4efd9", "#ffffff", "#a89cf7", "heart", {
      iconColor: "#ffffff",
    }),
    tracks: [
      makeTrack(
        "track-awake",
        "Awake",
        "Tycho",
        "Awake",
        282,
        cover("#123029", "#245447", "#52d1a0", "#a8e6cf", "horizon"),
        { bpm: 104, energy: 0.58, valence: 0.56 },
      ),
      makeTrack(
        "track-kerala",
        "Kerala",
        "Bonobo",
        "Migration",
        236,
        cover("#153238", "#204e54", "#64dfdf", "#1a9e75", "orbit"),
        { bpm: 96, energy: 0.56, valence: 0.44 },
      ),
      makeTrack(
        "track-holocene",
        "Holocene",
        "Bon Iver",
        "Bon Iver",
        336,
        cover("#172e3a", "#264754", "#84c2d1", "#4a7b8b", "rings"),
        { bpm: 74, energy: 0.31, valence: 0.36 },
      ),
      makeTrack(
        "track-pink-white",
        "Pink + White",
        "Frank Ocean",
        "Blonde",
        184,
        cover("#3d1d29", "#693141", "#f4b3c2", "#c77d8c", "horizon"),
        { bpm: 80, energy: 0.54, valence: 0.68 },
      ),
    ],
  },
  {
    id: "discover-weekly",
    title: "Discover Weekly",
    subtitle: "Your weekly mixtape of fresh music",
    category: "mix",
    coverStyle: cover("#1f1638", "#e879a8", "#89f7fe", "#66a6ff", "prism", {
      badge: "WEEKLY",
      titleOverlay: "Discover",
    }),
    tracks: [
      makeTrack(
        "track-dw-1",
        "Tadow (Edit)",
        "Masego, FKJ",
        "Lady Lady",
        264,
        cover("#2e1c36", "#5e335c", "#f9a8d4", "#a78bfa", "vinyl"),
        { bpm: 108, energy: 0.55, valence: 0.72 },
      ),
      makeTrack(
        "track-dw-2",
        "Everything Is Recorded",
        "Sampha",
        "Close But Not Quite",
        218,
        cover("#1b263b", "#415a77", "#778da9", "#e0e1dd", "waves"),
        { bpm: 92, energy: 0.45, valence: 0.51 },
      ),
      makeTrack(
        "track-dw-3",
        "Time Moves Slow",
        "BADBADNOTGOOD",
        "IV",
        273,
        cover("#2b2118", "#594132", "#dda15e", "#bc6c25", "rings"),
        { bpm: 78, energy: 0.36, valence: 0.48 },
      ),
    ],
  },
  {
    id: "daily-mix-1",
    title: "Daily Mix 1",
    subtitle: "Bonobo, Tycho, Ólafur Arnalds and more",
    category: "mix",
    coverStyle: cover("#0f2b29", "#1db954", "#b7f4c9", "#34d399", "bars", {
      badge: "MIX 01",
      titleOverlay: "01",
    }),
    tracks: [
      makeTrack(
        "track-dm1-1",
        "Cirrus",
        "Bonobo",
        "The North Borders",
        352,
        cover("#143138", "#23525c", "#7dd3ce", "#4a8fa3", "orbit"),
        { bpm: 92, energy: 0.48, valence: 0.52 },
      ),
      makeTrack(
        "track-dm1-2",
        "Saman",
        "Ólafur Arnalds",
        "re:member",
        214,
        cover("#162833", "#253e4d", "#7cb7d4", "#a8dadc", "rings"),
        { bpm: 74, energy: 0.24, valence: 0.41 },
      ),
      makeTrack(
        "track-dm1-3",
        "A Walk",
        "Tycho",
        "Dive",
        316,
        cover("#332909", "#5c4910", "#ffd166", "#f5c842", "horizon"),
        { bpm: 100, energy: 0.58, valence: 0.74 },
      ),
    ],
  },
  {
    id: "daily-mix-2",
    title: "Daily Mix 2",
    subtitle: "Frank Ocean, Prateek Kuhad, Beach House",
    category: "mix",
    coverStyle: cover("#3b162d", "#e05a7a", "#ffd6e0", "#b5616a", "waves", {
      badge: "MIX 02",
      titleOverlay: "02",
    }),
    tracks: [
      makeTrack(
        "track-dm2-1",
        "Kasoor",
        "Prateek Kuhad",
        "Kasoor",
        198,
        cover("#18152e", "#2d2547", "#cbb2fe", "#7c6fa8", "vinyl"),
        { bpm: 82, energy: 0.36, valence: 0.54 },
      ),
      makeTrack(
        "track-dm2-2",
        "Space Song",
        "Beach House",
        "Depression Cherry",
        320,
        cover("#2e1830", "#4f2a4c", "#de97c8", "#9e5e8f", "moon"),
        { bpm: 74, energy: 0.38, valence: 0.29 },
      ),
      makeTrack(
        "track-dm2-3",
        "Nights",
        "Frank Ocean",
        "Blonde",
        307,
        cover("#2c1e38", "#5c395e", "#e5989b", "#ffb4a2", "horizon"),
        { bpm: 90, energy: 0.52, valence: 0.48 },
      ),
    ],
  },
  {
    id: "daily-mix-3",
    title: "Daily Mix 3",
    subtitle: "Brian Eno, Marconi Union, Max Richter",
    category: "mix",
    coverStyle: cover("#14213d", "#4ea8de", "#caf0f8", "#5e60ce", "rings", {
      badge: "MIX 03",
      titleOverlay: "03",
    }),
    tracks: [
      makeTrack(
        "track-dm3-1",
        "An Ending (Ascent)",
        "Brian Eno",
        "Apollo: Atmospheres",
        264,
        cover("#121738", "#232a5c", "#9b87f5", "#6e59a5", "moon"),
        { bpm: 60, energy: 0.18, valence: 0.34 },
      ),
      makeTrack(
        "track-dm3-2",
        "On the Nature of Daylight",
        "Max Richter",
        "The Blue Notebooks",
        373,
        cover("#261529", "#42213d", "#c77db3", "#8b4a7b", "rings"),
        { bpm: 66, energy: 0.19, valence: 0.18 },
      ),
      makeTrack(
        "track-dm3-3",
        "Weightless",
        "Marconi Union",
        "Weightless",
        280,
        cover("#10242e", "#1d3d4a", "#6db4c7", "#3d6b7d", "waves"),
        { bpm: 58, energy: 0.1, valence: 0.26 },
      ),
    ],
  },
  {
    id: "chill-hits",
    title: "Chill Hits",
    subtitle: "Kick back to warm, easygoing favorites",
    category: "music",
    coverStyle: cover("#1b4332", "#40916c", "#d8f3dc", "#74c69d", "horizon", {
      badge: "PLAYLIST",
    }),
    tracks: [
      makeTrack(
        "track-ch-1",
        "Bloom",
        "The Paper Kites",
        "Woodland",
        212,
        cover("#1c1d3b", "#322e54", "#b8b8ff", "#8e9aaf", "waves"),
        { bpm: 78, energy: 0.34, valence: 0.52 },
      ),
      makeTrack(
        "track-ch-2",
        "Sunset Lover",
        "Petit Biscuit",
        "Presence",
        238,
        cover("#1f3038", "#35515e", "#94d2bd", "#e9c46a", "horizon"),
        { bpm: 91, energy: 0.41, valence: 0.63 },
      ),
      makeTrack(
        "track-ch-3",
        "Put It On Me",
        "Matt Maeson",
        "Bank on the Funeral",
        224,
        cover("#283618", "#475c2c", "#e9edc9", "#ccd5ae", "vinyl"),
        { bpm: 84, energy: 0.38, valence: 0.49 },
      ),
    ],
  },
  {
    id: "lofi-beats",
    title: "Lo-Fi Beats",
    subtitle: "Warm dusty loops for calm studying",
    category: "music",
    coverStyle: cover("#2d2a4a", "#6d597a", "#eaac8b", "#b56576", "vinyl", {
      badge: "LO-FI",
    }),
    tracks: [
      makeTrack(
        "track-lf-1",
        "Affection",
        "Jinsang",
        "Solitude",
        192,
        cover("#2d2438", "#503e5e", "#f3c6a5", "#c98bb9", "vinyl"),
        { bpm: 76, energy: 0.28, valence: 0.55 },
      ),
      makeTrack(
        "track-lf-2",
        "Luv(sic) Pt. 3 (Inst.)",
        "Nujabes",
        "Modal Soul",
        264,
        cover("#232946", "#3d4a75", "#eebbc3", "#b8c1ec", "bars"),
        { bpm: 88, energy: 0.42, valence: 0.64 },
      ),
      makeTrack(
        "track-lf-3",
        "Morning Coffee Tape",
        "Kupla",
        "Kingdom in Blue",
        204,
        cover("#1d3557", "#457b9d", "#a8dadc", "#f1faee", "moon"),
        { bpm: 72, energy: 0.24, valence: 0.58 },
      ),
    ],
  },
  {
    id: "focus-flow",
    title: "Focus Flow",
    subtitle: "Uptempo instrumental beats for deep work",
    category: "music",
    coverStyle: cover("#0c2f3b", "#1a759f", "#76c893", "#99d98c", "grid", {
      badge: "FOCUS",
    }),
    tracks: [
      makeTrack(
        "track-ff-1",
        "Kusanagi",
        "ODESZA",
        "In Return",
        208,
        cover("#142b38", "#1e3f4d", "#72efdd", "#3a86a8", "bars"),
        { bpm: 88, energy: 0.42, valence: 0.48 },
      ),
      makeTrack(
        "track-ff-2",
        "Kiara",
        "Bonobo",
        "Black Sands",
        230,
        cover("#291e0b", "#473314", "#eab308", "#a87e22", "orbit"),
        { bpm: 104, energy: 0.62, valence: 0.58 },
      ),
      makeTrack(
        "track-ff-3",
        "Division",
        "Tycho",
        "Epoch",
        239,
        cover("#291f12", "#47351e", "#e5c07b", "#b8904d", "horizon"),
        { bpm: 102, energy: 0.52, valence: 0.58 },
      ),
    ],
  },
  {
    id: "late-night-tapes",
    title: "Late Night Tapes",
    subtitle: "Nocturnal synths & hushed velvet grooves",
    category: "music",
    coverStyle: cover("#0f0c29", "#302b63", "#c4b5fd", "#6366f1", "moon", {
      badge: "NIGHT",
    }),
    tracks: [
      makeTrack(
        "track-ln-1",
        "Intro",
        "The xx",
        "xx",
        196,
        cover("#13202e", "#22364a", "#7da9c9", "#4f759b", "prism"),
        { bpm: 100, energy: 0.34, valence: 0.46 },
      ),
      makeTrack(
        "track-ln-2",
        "Avril 14th",
        "Aphex Twin",
        "Drukqs",
        190,
        cover("#0c0f24", "#1b203d", "#8994c7", "#485185", "rings"),
        { bpm: 70, energy: 0.11, valence: 0.42 },
      ),
      makeTrack(
        "track-ln-3",
        "Nightcall",
        "Kavinsky",
        "OutRun",
        258,
        cover("#241236", "#541d4d", "#ff6b9d", "#9b5de5", "horizon"),
        { bpm: 91, energy: 0.56, valence: 0.39 },
      ),
    ],
  },
  {
    id: "ambient-works-ii",
    title: "Ambient Works Vol. II",
    subtitle: "Beatless drifts & quiet sonic rooms",
    category: "music",
    coverStyle: cover("#1a242b", "#3c5463", "#b8d0db", "#6a8e9e", "rings", {
      badge: "AMBIENT",
    }),
    tracks: [
      makeTrack(
        "track-aw-1",
        "Stone in Focus",
        "Aphex Twin",
        "Selected Ambient Works II",
        258,
        cover("#0f242c", "#1b3f4d", "#84d2de", "#4f8fa3", "horizon"),
        { bpm: 50, energy: 0.08, valence: 0.35 },
      ),
      makeTrack(
        "track-aw-2",
        "Music for Airports 1/1",
        "Brian Eno",
        "Ambient 1",
        248,
        cover("#102530", "#173642", "#56cfe1", "#1a9e75", "waves"),
        { bpm: 58, energy: 0.12, valence: 0.31 },
      ),
      makeTrack(
        "track-aw-3",
        "Substrata",
        "Biosphere",
        "Substrata",
        262,
        cover("#0d1e26", "#18333f", "#5e9eb0", "#2f5766", "moon"),
        { bpm: 52, energy: 0.08, valence: 0.24 },
      ),
    ],
  },
  {
    id: "slow-mornings",
    title: "Slow Mornings",
    subtitle: "Soft acoustic light for unhurried starts",
    category: "music",
    coverStyle: cover("#4a3728", "#b08968", "#f3e2c7", "#ddb892", "horizon", {
      badge: "MORNING",
    }),
    tracks: [
      makeTrack(
        "track-sm-1",
        "Near Light",
        "Ólafur Arnalds",
        "Living Room Songs",
        214,
        cover("#2e2009", "#523710", "#f4c430", "#c4922a", "bars"),
        { bpm: 92, energy: 0.36, valence: 0.56 },
      ),
      makeTrack(
        "track-sm-2",
        "White Winter Hymnal",
        "Fleet Foxes",
        "Fleet Foxes",
        186,
        cover("#3b2f24", "#6b5540", "#ebd8c3", "#b89f85", "waves"),
        { bpm: 112, energy: 0.44, valence: 0.69 },
      ),
      makeTrack(
        "track-sm-3",
        "First Day of My Life",
        "Bright Eyes",
        "I'm Wide Awake",
        190,
        cover("#33291f", "#5e4b38", "#f2dfc4", "#cfa87e", "rings"),
        { bpm: 96, energy: 0.34, valence: 0.66 },
      ),
    ],
  },
  {
    id: "night-drive",
    title: "Night Drive",
    subtitle: "Highway neon & cruising synthwave",
    category: "music",
    coverStyle: cover("#161133", "#6a1b4d", "#ff758f", "#5a189a", "orbit", {
      badge: "DRIVE",
    }),
    tracks: [
      makeTrack(
        "track-nd-1",
        "Midnight City",
        "M83",
        "Hurry Up, We're Dreaming",
        244,
        cover("#422414", "#703c1b", "#ffd166", "#ff7b00", "horizon"),
        { bpm: 105, energy: 0.82, valence: 0.72 },
      ),
      makeTrack(
        "track-nd-2",
        "Resonance",
        "HOME",
        "Odyssey",
        212,
        cover("#1b1340", "#4f2d7f", "#f77f9d", "#72efdd", "prism"),
        { bpm: 100, energy: 0.6, valence: 0.68 },
      ),
      makeTrack(
        "track-nd-3",
        "Open Eye Signal",
        "Jon Hopkins",
        "Immunity",
        246,
        cover("#33171b", "#59262d", "#e88d96", "#b5616a", "vinyl"),
        { bpm: 96, energy: 0.44, valence: 0.52 },
      ),
    ],
  },
  {
    id: "on-repeat",
    title: "On Repeat",
    subtitle: "Songs you've kept on rotation lately",
    category: "mix",
    coverStyle: cover("#0c3b2e", "#e85d04", "#ffba08", "#38b000", "prism", {
      badge: "REPEAT",
    }),
    tracks: [
      makeTrack(
        "track-or-1",
        "Iktara",
        "Kavita Seth, Amit Trivedi",
        "Wake Up Sid",
        252,
        cover("#331d2d", "#542e45", "#f0a6ca", "#b86b8d", "horizon"),
        { bpm: 86, energy: 0.42, valence: 0.48 },
      ),
      makeTrack(
        "track-or-2",
        "Until I Found You",
        "Stephen Sanchez",
        "Angel Face",
        198,
        cover("#3d1c22", "#662d36", "#f2a2a7", "#c47178", "heart"),
        { bpm: 101, energy: 0.52, valence: 0.7 },
      ),
      makeTrack(
        "track-or-3",
        "Electric Feel",
        "MGMT",
        "Oracular Spectacular",
        230,
        cover("#3d2d07", "#6e510d", "#ffe066", "#f59e0b", "prism"),
        { bpm: 103, energy: 0.8, valence: 0.82 },
      ),
    ],
  },
  {
    id: "release-radar",
    title: "Release Radar",
    subtitle: "Fresh drops from artists you follow",
    category: "mix",
    coverStyle: cover("#18181b", "#22c55e", "#bbf7d0", "#0ea5e9", "bars", {
      badge: "NEW",
    }),
    tracks: [
      makeTrack(
        "track-rr-1",
        "A Moment Apart",
        "ODESZA",
        "A Moment Apart",
        234,
        cover("#3d3110", "#735a1a", "#ffdf78", "#f4a261", "rings"),
        { bpm: 90, energy: 0.72, valence: 0.78 },
      ),
      makeTrack(
        "track-rr-2",
        "Runaway",
        "AURORA",
        "All My Demons Greeting Me",
        248,
        cover("#33230f", "#593b18", "#f5d76e", "#d4a373", "rings"),
        { bpm: 114, energy: 0.68, valence: 0.61 },
      ),
      makeTrack(
        "track-rr-3",
        "Epoch",
        "Tycho",
        "Epoch",
        228,
        cover("#302811", "#54451c", "#f0cf75", "#c79e34", "horizon"),
        { bpm: 94, energy: 0.54, valence: 0.7 },
      ),
    ],
  },
  {
    id: "podcast-rest-is-sound",
    title: "The Rest Is Sound",
    subtitle: "Show · Audio craft & calm listening",
    category: "podcast",
    coverStyle: cover("#1e293b", "#0f766e", "#5eead4", "#94a3b8", "mic", {
      badge: "PODCAST",
    }),
    tracks: [
      makeTrack(
        "pod-1-ep1",
        "Why Lyrics Drain Working Memory",
        "The Rest Is Sound",
        "Season 2 · Ep 14",
        1640,
        cover("#1e293b", "#0f766e", "#5eead4", "#94a3b8", "mic"),
        { isPodcast: true, bpm: 64, energy: 0.16, valence: 0.5 },
      ),
      makeTrack(
        "pod-1-ep2",
        "Designing Zero-Shock Transitions",
        "The Rest Is Sound",
        "Season 2 · Ep 13",
        1480,
        cover("#1b263b", "#155e75", "#67e8f9", "#cbd5e1", "mic"),
        { isPodcast: true, bpm: 62, energy: 0.14, valence: 0.48 },
      ),
      makeTrack(
        "pod-1-ep3",
        "Listening After Burnout",
        "The Rest Is Sound",
        "Season 2 · Ep 12",
        1820,
        cover("#1e2438", "#312e81", "#a5b4fc", "#cbd5e1", "mic"),
        { isPodcast: true, bpm: 60, energy: 0.12, valence: 0.46 },
      ),
    ],
  },
  {
    id: "podcast-deep-work-diaries",
    title: "Deep Work Diaries",
    subtitle: "Show · Focus rituals & cognitive recovery",
    category: "podcast",
    coverStyle: cover("#27272a", "#b45309", "#fcd34d", "#a1a1aa", "mic", {
      badge: "PODCAST",
    }),
    tracks: [
      makeTrack(
        "pod-2-ep1",
        "Building 45-Minute Sprint Rituals",
        "Deep Work Diaries",
        "Ep 42",
        1520,
        cover("#27272a", "#b45309", "#fcd34d", "#a1a1aa", "mic"),
        { isPodcast: true, bpm: 68, energy: 0.18, valence: 0.52 },
      ),
      makeTrack(
        "pod-2-ep2",
        "Late-Night Screen Wind-Downs",
        "Deep Work Diaries",
        "Ep 41",
        1390,
        cover("#292524", "#78350f", "#fdba74", "#d6d3d1", "mic"),
        { isPodcast: true, bpm: 62, energy: 0.14, valence: 0.46 },
      ),
      makeTrack(
        "pod-2-ep3",
        "When Silence Beats Music",
        "Deep Work Diaries",
        "Ep 40",
        1210,
        cover("#1f2937", "#854d0e", "#fde68a", "#9ca3af", "mic"),
        { isPodcast: true, bpm: 58, energy: 0.11, valence: 0.44 },
      ),
    ],
  },
];

export const BROWSE_CATEGORIES: BrowseCategory[] = [
  { id: "cat-focus", title: "Focus", color: "#0D73EC", accent: "#4EA8DE", query: "focus" },
  { id: "cat-chill", title: "Chill", color: "#1E8E64", accent: "#6EE7B7", query: "chill" },
  { id: "cat-sleep", title: "Sleep", color: "#3D4F8B", accent: "#A5B4FC", query: "sleep" },
  { id: "cat-mood", title: "Mood", color: "#B5486A", accent: "#FDA4AF", query: "decompression" },
  { id: "cat-workout", title: "Workout", color: "#C46B1E", accent: "#FCD34D", query: "workout" },
  { id: "cat-podcasts", title: "Podcasts", color: "#0F766E", accent: "#5EEAD4", query: "podcast" },
  { id: "cat-ambient", title: "Ambient", color: "#4A5568", accent: "#CBD5E1", query: "ambient" },
  { id: "cat-indian", title: "Indie & Soul", color: "#8B4A7B", accent: "#F0ABFC", query: "warmth" },
];

const SEARCH_INTENT_RULES: Array<{
  pattern: RegExp;
  promptText: string;
  headline: string;
  suggestedSessionName: string;
}> = [
  {
    pattern: /\b(anxious|anxiety|panic|racing|nervous|worried|restless)\b/i,
    promptText: "I feel anxious and need to calm down over 35 minutes.",
    headline: "Sounds like a mood shift — let Aura guide it?",
    suggestedSessionName: "Midnight Recovery Session",
  },
  {
    pattern: /\b(focus|study|studying|concentrate|deep work|exam|coding|deadline)\b/i,
    promptText: "I'm tired from meetings and need 45 minutes of zero-lyric focus.",
    headline: "Need sustained focus instead of a static playlist?",
    suggestedSessionName: "Deep Focus Recovery Arc",
  },
  {
    pattern: /\b(stress|stressed|burnout|burned out|exhausted|overwhelmed|decompress|unwind)\b/i,
    promptText: "I feel burned out and overwhelmed today — help me decompress.",
    headline: "Carrying heavy stress? Aura can pace a soft landing.",
    suggestedSessionName: "Emotional Decompression Arc",
  },
  {
    pattern: /\b(sleep|insomnia|bedtime|night|wind down|tired)\b/i,
    promptText: "My mind is wired late at night and I need to wind down for sleep.",
    headline: "Winding down for sleep? Try a descending arc.",
    suggestedSessionName: "Midnight Recovery Session",
  },
  {
    pattern: /\b(sad|lonely|heartbreak|empty|grief|miss|nostalgic|cry)\b/i,
    promptText: "Feeling lonely and nostalgic tonight — hold a gentle reflective space.",
    headline: "Looking for gentle reflection rather than shuffle?",
    suggestedSessionName: "Soft Reflection Session",
  },
  {
    pattern: /\b(workout|gym|run|energy|pump|hype|motivation|motivated)\b/i,
    promptText: "I need energy and steady momentum for a 40-minute workout.",
    headline: "Want a controlled energy ramp instead of random tracks?",
    suggestedSessionName: "High Energy Reset",
  },
  {
    pattern: /\b(calm|peace|warm|cozy|comfort|relaxed)\b/i,
    promptText: "I want a warm, unhurried 40-minute evening atmosphere.",
    headline: "Shape a cozy adaptive mood arc with Aura.",
    suggestedSessionName: "Velvet Warmth Session",
  },
];

export function detectSearchEmotionalIntent(query: string): SearchIntentMatch {
  const q = (query || "").trim();
  if (q.length < 3) {
    return { matched: false, promptText: "", headline: "", suggestedSessionName: "" };
  }
  const hit = SEARCH_INTENT_RULES.find(rule => rule.pattern.test(q));
  if (!hit) {
    return { matched: false, promptText: "", headline: "", suggestedSessionName: "" };
  }
  return {
    matched: true,
    promptText: hit.promptText,
    headline: hit.headline,
    suggestedSessionName: hit.suggestedSessionName,
  };
}

export function composingOrbColors(session: SessionConfig): PhaseOrbColors {
  return { primary: "#0a0f1a", glow: session.orbGlow };
}

export function getPhase(session: SessionConfig, phaseIndex: number): PhaseConfig {
  return session.phases[Math.max(0, Math.min(3, phaseIndex))];
}

export function getPhaseLabels(session: SessionConfig): [string, string, string, string] {
  return [
    session.phases[0].name,
    session.phases[1].name,
    session.phases[2].name,
    session.phases[3].name,
  ];
}

export function getAdaptCopyKind(
  session: SessionConfig,
): "focus" | "emotional" | "energy" | "sleep" {
  if (session.sessionName.includes("Midnight") || session.sessionName.includes("Grounding")) {
    return "sleep";
  }
  if (session.sessionName.includes("High Energy") || session.sessionName.includes("Golden Hour")) {
    return "energy";
  }
  if (
    session.sessionName.includes("Soft Reflection") ||
    session.sessionName.includes("Decompression") ||
    session.sessionName.includes("Velvet")
  ) {
    return "emotional";
  }
  return "focus";
}

export function getAdaptCopy(session: SessionConfig) {
  return {
    headline: session.adaptHeadline,
    subtext: session.adaptBody,
    narration: session.adaptNarration,
    bullets: session.adaptActions,
  };
}

export const ADAPT_ORB_COLORS: PhaseOrbColors = {
  primary: "#1a1000",
  glow: "#c4922a",
};

export function parseBezierSegments(path: string): BezierSegment[] {
  const tokens = path.trim().split(/\s+/);
  const segments: BezierSegment[] = [];
  let i = 0;
  let cursor: Point = { x: 0, y: 0 };
  let lastCp: Point | null = null;
  const toPoint = (value: string): Point => {
    const [x, y] = value.split(",").map(Number);
    return { x, y };
  };
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M") {
      cursor = toPoint(tokens[i++]);
      lastCp = null;
      continue;
    }
    if (cmd === "C") {
      const p1 = toPoint(tokens[i++]);
      const p2 = toPoint(tokens[i++]);
      const p3 = toPoint(tokens[i++]);
      segments.push({ p0: cursor, p1, p2, p3 });
      cursor = p3;
      lastCp = p2;
      continue;
    }
    if (cmd === "S") {
      const p2 = toPoint(tokens[i++]);
      const p3 = toPoint(tokens[i++]);
      const reflected = lastCp
        ? { x: cursor.x * 2 - lastCp.x, y: cursor.y * 2 - lastCp.y }
        : cursor;
      segments.push({ p0: cursor, p1: reflected, p2, p3 });
      cursor = p3;
      lastCp = p2;
    }
  }
  return segments;
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function getBezierPoint(path: string, t: number): Point {
  const clampedT = clamp01(t);
  const segments = parseBezierSegments(path);
  if (!segments.length) return { x: 10, y: 65 };
  const segCount = segments.length;
  const segT = clampedT * segCount;
  const segIndex = Math.min(Math.floor(segT), segCount - 1);
  const localT = segT - segIndex;
  const seg = segments[segIndex];
  const mt = 1 - localT;
  return {
    x:
      mt * mt * mt * seg.p0.x +
      3 * mt * mt * localT * seg.p1.x +
      3 * mt * localT * localT * seg.p2.x +
      localT * localT * localT * seg.p3.x,
    y:
      mt * mt * mt * seg.p0.y +
      3 * mt * mt * localT * seg.p1.y +
      3 * mt * localT * localT * seg.p2.y +
      localT * localT * localT * seg.p3.y,
  };
}

export const HOME_MOOD_PRESETS: Record<string, string> = {
  "Exhausted but need focus": "I'm exhausted from meetings but need to focus for 45 minutes.",
  "Late-night calm": "I feel anxious and need to wind down before sleep.",
  "Gym recovery": "I need energy and motivation for my 40-minute workout.",
  "Recover after burnout": "I feel burned out and overwhelmed today — help me decompress.",
};

export const VOICE_SAMPLE_PROMPTS: string[] = [
  "I'm drained after back-to-back calls and need 45 minutes of quiet focus.",
  "Feeling wired at midnight — ease me down into sleep slowly.",
  "Heavy day, just need warm acoustic comfort with no rushing.",
  "Give me a 40-minute lift to finish my workout strong.",
];

export const SUMMARY_METRICS = [
  { l: "FOCUS TIME", v: "42m", t: "sustained attention" },
  { l: "EFFECTIVENESS", v: "87%", t: "vs your baseline" },
  { l: "ADAPTATIONS", v: "3", t: "felt seamless" },
] as const;
