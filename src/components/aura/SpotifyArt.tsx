import { useId } from "react";
import { ARC_VIEWBOX, getBezierPoint } from "./session";
import type { CoverMotif, CoverStyle } from "./types";

export interface CoverArtProps {
  style: CoverStyle;
  title?: string;
  subtitle?: string;
  size?: number;
  rounded?: string;
  className?: string;
}

export interface LikedSongsArtProps {
  size?: number;
  rounded?: string;
  className?: string;
}

export interface AuraSessionThumbProps {
  glow: string;
  size?: number;
  rounded?: string;
  className?: string;
}

export interface MiniArcPreviewProps {
  arcPath: string;
  recalibratedArcPath?: string;
  glow: string;
  className?: string;
}

function MotifArtwork({
  motif,
  accent,
  secondary,
  iconColor,
  uid,
}: {
  motif: CoverMotif;
  accent: string;
  secondary: string;
  iconColor?: string;
  uid: string;
}) {
  const strokeMain = iconColor ?? accent;

  switch (motif) {
    case "rings":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-r`} cx="58%" cy="48%" r="54%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="68" cy="58" r="56" fill={`url(#${uid}-r)`} />
          <circle cx="68" cy="58" r="46" fill="none" stroke={secondary} strokeOpacity="0.34" strokeWidth="1.2" />
          <circle cx="68" cy="58" r="34" fill="none" stroke={accent} strokeOpacity="0.48" strokeWidth="1.6" />
          <circle cx="68" cy="58" r="22" fill="none" stroke={accent} strokeOpacity="0.72" strokeWidth="1.8" />
          <circle cx="68" cy="58" r="9" fill={accent} fillOpacity="0.32" />
          <circle cx="68" cy="58" r="3.5" fill={strokeMain} />
        </svg>
      );

    case "waves":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M-8 82 C 18 62, 42 98, 72 74 S 112 58, 128 72 L 128 128 L -8 128 Z" fill={secondary} fillOpacity="0.28" />
          <path d="M-8 94 C 22 72, 46 106, 78 82 S 112 72, 128 86 L 128 128 L -8 128 Z" fill={accent} fillOpacity="0.22" />
          <path d="M-6 58 C 20 40, 44 74, 72 52 S 106 38, 126 54" fill="none" stroke={accent} strokeOpacity="0.65" strokeWidth="1.8" />
          <path d="M-6 70 C 20 52, 44 86, 72 64 S 106 50, 126 66" fill="none" stroke={secondary} strokeOpacity="0.42" strokeWidth="1.3" />
          <path d="M-6 46 C 20 28, 44 62, 72 40 S 106 26, 126 42" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="1.1" />
        </svg>
      );

    case "horizon":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-h`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.72" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <circle cx="62" cy="64" r="24" fill={`url(#${uid}-h)`} />
          <rect x="0" y="68" width="120" height="52" fill="#000000" fillOpacity="0.28" />
          <line x1="0" y1="68" x2="120" y2="68" stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" />
          <line x1="18" y1="78" x2="102" y2="78" stroke={accent} strokeOpacity="0.38" strokeWidth="1.2" />
          <line x1="30" y1="88" x2="90" y2="88" stroke={secondary} strokeOpacity="0.34" strokeWidth="1.1" />
          <line x1="44" y1="98" x2="76" y2="98" stroke={accent} strokeOpacity="0.24" strokeWidth="1" />
        </svg>
      );

    case "grid":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g stroke={accent} strokeOpacity="0.25" strokeWidth="0.9">
            <line x1="20" y1="0" x2="20" y2="120" />
            <line x1="45" y1="0" x2="45" y2="120" />
            <line x1="70" y1="0" x2="70" y2="120" />
            <line x1="95" y1="0" x2="95" y2="120" />
            <line x1="0" y1="25" x2="120" y2="25" />
            <line x1="0" y1="50" x2="120" y2="50" />
            <line x1="0" y1="75" x2="120" y2="75" />
            <line x1="0" y1="100" x2="120" y2="100" />
          </g>
          <rect x="45" y="25" width="25" height="25" fill={accent} fillOpacity="0.45" />
          <rect x="70" y="50" width="25" height="25" fill={secondary} fillOpacity="0.42" />
          <rect x="20" y="50" width="25" height="25" fill={accent} fillOpacity="0.22" />
          <rect x="45" y="75" width="25" height="25" fill={accent} fillOpacity="0.3" />
          <circle cx="70" cy="50" r="3" fill={strokeMain} />
        </svg>
      );

    case "prism":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points="62,18 106,96 18,96" fill={secondary} fillOpacity="0.22" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
          <polygon points="62,18 106,96 62,82" fill={accent} fillOpacity="0.28" />
          <polygon points="62,36 88,84 36,84" fill="none" stroke={strokeMain} strokeOpacity="0.45" strokeWidth="1.1" />
          <line x1="0" y1="62" x2="43" y2="56" stroke={strokeMain} strokeOpacity="0.6" strokeWidth="1.3" />
          <line x1="80" y1="54" x2="120" y2="44" stroke={accent} strokeOpacity="0.58" strokeWidth="1.2" />
          <line x1="83" y1="62" x2="120" y2="70" stroke={secondary} strokeOpacity="0.55" strokeWidth="1.2" />
        </svg>
      );

    case "vinyl":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="64" cy="64" r="44" fill="#09090b" fillOpacity="0.52" stroke={secondary} strokeOpacity="0.25" strokeWidth="1" />
          <circle cx="64" cy="64" r="36" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.9" />
          <circle cx="64" cy="64" r="29" fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="0.9" />
          <circle cx="64" cy="64" r="22" fill="none" stroke={accent} strokeOpacity="0.3" strokeWidth="1" />
          <circle cx="64" cy="64" r="14" fill={accent} fillOpacity="0.88" />
          <circle cx="64" cy="64" r="4.2" fill="#121212" />
          <path d="M98 18 L92 52" stroke={secondary} strokeOpacity="0.58" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="98" cy="18" r="4" fill={secondary} fillOpacity="0.72" />
        </svg>
      );

    case "heart":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path
            d="M60 92s-30-18.8-37.5-36.2A19.5 19.5 0 0 1 60 36.2a19.5 19.5 0 0 1 37.5 19.6C90 73.2 60 92 60 92Z"
            fill={iconColor ?? "#FFFFFF"}
            fillOpacity="0.94"
          />
        </svg>
      );

    case "orbit":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <ellipse cx="62" cy="62" rx="46" ry="20" transform="rotate(-24 62 62)" fill="none" stroke={accent} strokeOpacity="0.52" strokeWidth="1.5" />
          <ellipse cx="62" cy="62" rx="34" ry="13" transform="rotate(32 62 62)" fill="none" stroke={secondary} strokeOpacity="0.46" strokeWidth="1.3" />
          <circle cx="62" cy="62" r="11" fill={accent} fillOpacity="0.72" />
          <circle cx="98" cy="44" r="4.5" fill={strokeMain} />
          <circle cx="34" cy="76" r="3" fill={secondary} />
        </svg>
      );

    case "bars":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect x="20" y="64" width="11" height="40" rx="5.5" fill={secondary} fillOpacity="0.45" />
          <rect x="37" y="42" width="11" height="62" rx="5.5" fill={accent} fillOpacity="0.72" />
          <rect x="54" y="28" width="11" height="76" rx="5.5" fill={accent} fillOpacity="0.92" />
          <rect x="71" y="52" width="11" height="52" rx="5.5" fill={secondary} fillOpacity="0.65" />
          <rect x="88" y="38" width="11" height="66" rx="5.5" fill={accent} fillOpacity="0.52" />
        </svg>
      );

    case "moon":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-m`} cx="60%" cy="46%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="64" cy="54" r="46" fill={`url(#${uid}-m)`} />
          <path
            d="M74 28a27 27 0 1 0 14 48 22 22 0 1 1-14-48Z"
            fill={accent}
            fillOpacity="0.86"
          />
          <circle cx="28" cy="34" r="2" fill={strokeMain} fillOpacity="0.75" />
          <circle cx="96" cy="28" r="1.6" fill={secondary} fillOpacity="0.85" />
          <circle cx="90" cy="88" r="1.8" fill={strokeMain} fillOpacity="0.5" />
          <circle cx="34" cy="84" r="1.2" fill={secondary} fillOpacity="0.65" />
        </svg>
      );

    case "mic":
      return (
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="60" cy="60" r="42" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="30" fill="none" stroke={accent} strokeOpacity="0.36" strokeWidth="1.2" />
          <rect x="49" y="31" width="22" height="36" rx="11" fill={accent} fillOpacity="0.85" />
          <path d="M40 58a20 20 0 0 0 40 0" fill="none" stroke={secondary} strokeOpacity="0.88" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="60" y1="78" x2="60" y2="91" stroke={secondary} strokeOpacity="0.88" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="48" y1="91" x2="72" y2="91" stroke={secondary} strokeOpacity="0.88" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function CoverArt({
  style,
  title,
  subtitle,
  size = 140,
  rounded = "rounded-[6px]",
  className = "",
}: CoverArtProps) {
  const uid = useId().replace(/:/g, "");
  const showBadge = Boolean(style.badge) && size >= 84;
  const showOverlayTitle = Boolean(style.titleOverlay) && size >= 62;
  const showOverlaySubtitle = Boolean(style.subtitleOverlay) && size >= 112;
  const isMixCard = Boolean(style.badge?.startsWith("MIX "));
  const ariaLabel = title
    ? subtitle
      ? `${title} — ${subtitle}`
      : title
    : style.badge ?? `${style.motif} cover artwork`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`relative shrink-0 overflow-hidden select-none ${rounded} ${className}`}
      style={{
        width: size,
        height: size,
        background: style.background,
      }}
    >
      {/* Ambient layered glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(85% 75% at 88% 12%, ${style.accent}42 0%, transparent 62%), radial-gradient(75% 65% at 8% 92%, ${style.secondary}33 0%, transparent 65%)`,
        }}
      />

      {/* Bespoke geometric motif */}
      <MotifArtwork
        motif={style.motif}
        accent={style.accent}
        secondary={style.secondary}
        iconColor={style.iconColor}
        uid={uid}
      />

      {/* Subtle sleeve vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.42) 100%)",
        }}
      />

      {/* Top badge */}
      {showBadge && (
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: style.accent }}
          />
          <span className="text-[9px] font-bold tracking-[0.12em] uppercase text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
            {style.badge}
          </span>
        </div>
      )}

      {/* Typography overlay (e.g. Discover / 01 / 02 / 03) */}
      {(showOverlayTitle || showOverlaySubtitle) && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-col">
          {showOverlayTitle && (
            <span
              className={`font-black leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)] ${
                style.titleOverlay && style.titleOverlay.length <= 2
                  ? size >= 110
                    ? "text-[34px]"
                    : "text-[20px]"
                  : size >= 110
                    ? "text-[20px]"
                    : "text-[11px]"
              }`}
            >
              {style.titleOverlay}
            </span>
          )}
          {showOverlaySubtitle && (
            <span className="mt-0.5 text-[10px] font-medium text-white/80 truncate">
              {style.subtitleOverlay}
            </span>
          )}
        </div>
      )}

      {/* Signature Daily Mix bottom accent stripe */}
      {isMixCard && size >= 64 && (
        <span
          className="absolute bottom-0 left-0 right-0 h-[4px]"
          style={{ backgroundColor: style.accent }}
        />
      )}
    </div>
  );
}

export function LikedSongsArt({
  size = 52,
  rounded = "rounded-[4px]",
  className = "",
}: LikedSongsArtProps) {
  const heartSize = Math.round(size * 0.44);
  return (
    <div
      role="img"
      aria-label="Liked Songs"
      className={`relative shrink-0 overflow-hidden flex items-center justify-center ${rounded} ${className}`}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(135deg, #450AF5 0%, #6F5AE8 52%, #C4EFD9 100%)",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(60% 60% at 85% 88%, rgba(255,255,255,0.28) 0%, transparent 70%)",
        }}
      />
      <svg
        width={heartSize}
        height={heartSize}
        viewBox="0 0 24 24"
        fill="#FFFFFF"
        aria-hidden="true"
        className="relative drop-shadow-[0_1px_4px_rgba(0,0,0,0.22)]"
      >
        <path d="M12 20.6s-7.1-4.4-9.4-8.9A5.45 5.45 0 0 1 12 6a5.45 5.45 0 0 1 9.4 5.7C19.1 16.2 12 20.6 12 20.6Z" />
      </svg>
    </div>
  );
}

export function AuraSessionThumb({
  glow,
  size = 44,
  rounded = "rounded-[6px]",
  className = "",
}: AuraSessionThumbProps) {
  const sparkSize = Math.max(14, Math.round(size * 0.42));
  return (
    <div
      role="img"
      aria-label="Aura adaptive session"
      className={`relative shrink-0 overflow-hidden flex items-center justify-center ${rounded} ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(90% 90% at 50% 35%, ${glow}66 0%, #141a18 65%, #0c0e0e 100%)`,
      }}
    >
      <div
        className="absolute inset-0 rounded-[inherit] border border-white/10 pointer-events-none"
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        className="absolute inset-0"
        aria-hidden="true"
      >
        <circle cx="22" cy="22" r="15" fill="none" stroke={glow} strokeOpacity="0.35" strokeWidth="1" />
        <circle cx="22" cy="22" r="10" fill={glow} fillOpacity="0.22" />
      </svg>
      <svg
        width={sparkSize}
        height={sparkSize}
        viewBox="0 0 24 24"
        fill="#FFFFFF"
        aria-hidden="true"
        className="relative drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]"
      >
        <path d="M11.3 3a.72.72 0 0 1 1.4 0l1.2 4.3a4.6 4.6 0 0 0 2.9 2.9l4.3 1.2a.72.72 0 0 1 0 1.4l-4.3 1.2a4.6 4.6 0 0 0-2.9 2.9l-1.2 4.3a.72.72 0 0 1-1.4 0l-1.2-4.3a4.6 4.6 0 0 0-2.9-2.9L2.9 12.8a.72.72 0 0 1 0-1.4l4.3-1.2a4.6 4.6 0 0 0 2.9-2.9L11.3 3Z" />
      </svg>
    </div>
  );
}

export function MiniArcPreview({
  arcPath,
  recalibratedArcPath,
  glow,
  className = "",
}: MiniArcPreviewProps) {
  const uid = useId().replace(/:/g, "");
  const activePath = recalibratedArcPath || arcPath;
  const fillPath = `${activePath} L 390,84 L 10,84 Z`;
  const startPt = getBezierPoint(activePath, 0);
  const endPt = getBezierPoint(activePath, 1);

  return (
    <div
      className={`relative overflow-hidden rounded-[6px] bg-[#0f1312] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox={ARC_VIEWBOX}
        preserveAspectRatio="none"
        className="block h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={glow} stopOpacity="0.34" />
            <stop offset="100%" stopColor={glow} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Subtle reference lines */}
        <line
          x1="8"
          y1="24"
          x2="392"
          y2="24"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="8"
          y1="54"
          x2="392"
          y2="54"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Soft area wash under active curve */}
        <path d={fillPath} fill={`url(#${uid}-fill)`} />

        {/* Original arc shown dashed when recalibrated */}
        {recalibratedArcPath && (
          <path
            d={arcPath}
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Active curve */}
        <path
          d={activePath}
          fill="none"
          stroke={glow}
          strokeOpacity="0.28"
          strokeWidth="4.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={activePath}
          fill="none"
          stroke={glow}
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Round anchor dots aligned via viewBox coordinates */}
      <span
        className="absolute h-1.5 w-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 opacity-80"
        style={{
          left: `${(startPt.x / 400) * 100}%`,
          top: `${(startPt.y / 84) * 100}%`,
          backgroundColor: glow,
        }}
      />
      <span
        className="absolute h-2 w-2 rounded-full -translate-x-1/2 -translate-y-1/2 ring-2 ring-[#0f1312]"
        style={{
          left: `${(endPt.x / 400) * 100}%`,
          top: `${(endPt.y / 84) * 100}%`,
          backgroundColor: "#FFFFFF",
          boxShadow: `0 0 6px ${glow}`,
        }}
      />
    </div>
  );
}
