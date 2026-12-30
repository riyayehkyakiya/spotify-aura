/**
 * Minimal re-export barrel for Aura by Spotify v2 screens and chrome.
 * Legacy monolithic implementation (with external placeholder photography) was replaced
 * by modular components across SpotifyTabs, AuraInputCompose, AuraPlayerSummary,
 * SpotifyArt, AuraOrb, PhoneFrame, and PmInspector.
 */

export {
  HomeScreen,
  SearchScreen,
  LibraryScreen,
  MiniPlayer,
  TabBar,
  CreateSheet,
  ProfilePrivacyDrawer,
  PremiumUpsellSheet,
  type HomeFilter,
  type LibraryFilter,
  type HomeScreenProps,
  type SearchScreenProps,
  type LibraryScreenProps,
  type MiniPlayerProps,
  type TabBarProps,
  type CreateSheetProps,
  type ProfilePrivacyDrawerProps,
  type PremiumUpsellSheetProps,
} from "./SpotifyTabs";

export {
  InputScreen,
  GeneratingScreen,
  type InputScreenProps,
  type GeneratingScreenProps,
} from "./AuraInputCompose";

export {
  PlayerScreen,
  SummaryScreen,
  type PlayerScreenProps,
  type SummaryScreenProps,
  type VibeNudge,
} from "./AuraPlayerSummary";

export {
  DualArcCurve,
  PhaseOrb,
  AuraOrb,
  Waveform,
  EnergyCurve,
  type DualArcCurveProps,
  type PhaseOrbProps,
} from "./AuraOrb";

export { CoverArt, LikedSongsArt, AuraSessionThumb, MiniArcPreview } from "./SpotifyArt";
export { PhoneFrame, type PhoneFrameProps } from "./PhoneFrame";
export { PmInspector, type PmInspectorProps } from "./PmInspector";