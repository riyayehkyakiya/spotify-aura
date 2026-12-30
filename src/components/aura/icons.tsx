import type { SVGProps } from "react";

const strokeBase = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const fillBase = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  stroke: "none",
};

export const HomeIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12.5 3.3a.8.8 0 0 0-1 0L3.4 9.5A1 1 0 0 0 3 10.3V20a1 1 0 0 0 1 1h5.2v-6h5.6v6H20a1 1 0 0 0 1-1v-9.7a1 1 0 0 0-.4-.8l-8.1-6.2Z" />
  </svg>
);

export const HomeFilledIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <path d="M12.6 2.9a1 1 0 0 0-1.2 0L3.4 9.1A1.5 1.5 0 0 0 2.8 10.3V20a1.5 1.5 0 0 0 1.5 1.5H9.2v-6.2a.8.8 0 0 1 .8-.8h4a.8.8 0 0 1 .8.8v6.2h4.9a1.5 1.5 0 0 0 1.5-1.5v-9.7a1.5 1.5 0 0 0-.6-1.2l-8-6.2Z" />
  </svg>
);

export const SearchIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <circle cx="10.8" cy="10.8" r="7.2" />
    <path d="m20.5 20.5-4.3-4.3" />
  </svg>
);

export const SearchFilledIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} strokeWidth={2.7} {...p}>
    <circle cx="10.8" cy="10.8" r="6.8" />
    <path d="m20.5 20.5-4.6-4.6" />
  </svg>
);

export const LibraryIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4.5 4v16" />
    <path d="M9.5 4v16" />
    <path d="M14.2 5.2 20 19.6" />
  </svg>
);

export const LibraryFilledIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <rect x="3.5" y="3.5" width="3" height="17" rx="1" />
    <rect x="8.5" y="3.5" width="3" height="17" rx="1" />
    <path d="M13.6 4.9a1 1 0 0 1 1.3-.5l1 .4a1 1 0 0 1 .5 1.3l4.6 12.8a1 1 0 0 1-.6 1.3l-1 .3a1 1 0 0 1-1.3-.6L13.5 6.2a1 1 0 0 1 .1-1.3Z" />
  </svg>
);

export const SparkIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12 3v3.8" />
    <path d="M12 17.2V21" />
    <path d="M3 12h3.8" />
    <path d="M17.2 12H21" />
    <path d="m5.8 5.8 2.6 2.6" />
    <path d="m15.6 15.6 2.6 2.6" />
    <path d="m5.8 18.2 2.6-2.6" />
    <path d="m15.6 8.4 2.6-2.6" />
  </svg>
);

export const SparklesFilledIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <path d="M11.2 2.5a.85.85 0 0 1 1.6 0l1.45 4.9a5.2 5.2 0 0 0 3.35 3.35l4.9 1.45a.85.85 0 0 1 0 1.6l-4.9 1.45a5.2 5.2 0 0 0-3.35 3.35l-1.45 4.9a.85.85 0 0 1-1.6 0l-1.45-4.9a5.2 5.2 0 0 0-3.35-3.35L1.5 13.8a.85.85 0 0 1 0-1.6l4.9-1.45A5.2 5.2 0 0 0 9.75 7.4L11.2 2.5Z" />
  </svg>
);

export const PlayIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <path d="M7.2 4.6a.9.9 0 0 1 1.35-.78l11.2 6.8a.9.9 0 0 1 0 1.56l-11.2 6.8a.9.9 0 0 1-1.35-.78V4.6Z" />
  </svg>
);

export const PauseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" />
    <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" />
  </svg>
);

export const ShuffleIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M16 3h5v5" />
    <path d="M4 20 21 3" />
    <path d="M21 16v5h-5" />
    <path d="m15 15 6 6" />
    <path d="M4 4l5 5" />
  </svg>
);

export const RepeatIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="m17 2 4 4-4 4" />
    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
    <path d="m7 22-4-4 4-4" />
    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
  </svg>
);

export const PrevIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <rect x="5" y="4.5" width="2.4" height="15" rx="1" />
    <path d="M19 5.3a.8.8 0 0 0-1.2-.68L8.6 10.9a1.3 1.3 0 0 0 0 2.2l9.2 6.28a.8.8 0 0 0 1.2-.68V5.3Z" />
  </svg>
);

export const NextIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <rect x="16.6" y="4.5" width="2.4" height="15" rx="1" />
    <path d="M5 5.3a.8.8 0 0 1 1.2-.68l9.2 6.28a1.3 1.3 0 0 1 0 2.2l-9.2 6.28A.8.8 0 0 1 5 18.7V5.3Z" />
  </svg>
);

export const HeartIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12 20.6s-7-4.4-9.3-8.8A5.4 5.4 0 0 1 12 6.1a5.4 5.4 0 0 1 9.3 5.7c-2.3 4.4-9.3 8.8-9.3 8.8Z" />
  </svg>
);

export const CloseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const BellIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M6 8.5a6 6 0 0 1 12 0c0 6.8 2.8 8.7 2.8 8.7H3.2S6 15.3 6 8.5Z" />
    <path d="M10.1 20.6a2.1 2.1 0 0 0 3.8 0" />
  </svg>
);

export const ClockIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" />
  </svg>
);

export const ChevronDown = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const BackIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export const Dots = (p: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} {...p}>
    <circle cx="5.5" cy="12" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="18.5" cy="12" r="1.75" />
  </svg>
);

export const PlusIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12 4.5v15M4.5 12h15" />
  </svg>
);

export const ChevronRight = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const AddCircleIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const CheckCircleIcon = ({ className = "text-[#1ED760]", ...p }: SVGProps<SVGSVGElement>) => (
  <svg {...fillBase} className={className} {...p}>
    <circle cx="12" cy="12" r="9.8" fill="currentColor" />
    <path
      d="m8.2 12.2 2.55 2.55 5.15-5.35"
      fill="none"
      stroke="#121212"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const QueueIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 6h16" />
    <path d="M4 11h11" />
    <path d="M4 16h7" />
    <path d="m16 14 4 2.5-4 2.5v-5Z" fill="currentColor" stroke="none" />
  </svg>
);

export const DevicesIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <rect x="3" y="4.5" width="13" height="10" rx="1.8" />
    <path d="M6.5 19h6" />
    <path d="M9.5 14.5V19" />
    <rect x="16" y="10" width="5.2" height="9" rx="1.2" fill="#121212" />
  </svg>
);

export const ShareIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12 3.5v11" />
    <path d="m8 7.5 4-4 4 4" />
    <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
  </svg>
);

export const VolumeIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
    <path d="M15.8 8.8a4.5 4.5 0 0 1 0 6.4" />
    <path d="M18.6 6a8.5 8.5 0 0 1 0 12" />
  </svg>
);

export const VolumeMutedIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
    <path d="m16 9.5 5 5M21 9.5l-5 5" />
  </svg>
);

export const ShieldIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M12 3 4.8 6.1v5.3c0 4.6 3.1 8.4 7.2 9.6 4.1-1.2 7.2-5 7.2-9.6V6.1L12 3Z" />
    <path d="m9.2 12 2 2 3.8-4" />
  </svg>
);

export const UndoIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);

export const MicIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <rect x="9" y="3.2" width="6" height="10.8" rx="3" />
    <path d="M5.5 11.2a6.5 6.5 0 0 0 13 0" />
    <path d="M12 17.7V21" />
    <path d="M8.8 21h6.4" />
  </svg>
);

export const SlidersIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 7h10" />
    <path d="M18 7h2" />
    <circle cx="16" cy="7" r="2" />
    <path d="M4 17h4" />
    <path d="M12 17h8" />
    <circle cx="10" cy="17" r="2" />
    <path d="M4 12h16" strokeOpacity="0.35" />
  </svg>
);

export const InfoIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none" />
  </svg>
);

export const TrashIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 7h16" />
    <path d="M9.5 4h5a1 1 0 0 1 1 1v2h-7V5a1 1 0 0 1 1-1Z" />
    <path d="M6.5 7 7.4 19a1.8 1.8 0 0 0 1.8 1.6h5.6a1.8 1.8 0 0 0 1.8-1.6L17.5 7" />
    <path d="M10.2 11.2v5.5M13.8 11.2v5.5" />
  </svg>
);

export const CrownIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="m3.5 18.2-1-10.2 5.2 4.1L12 5l4.3 7.1 5.2-4.1-1 10.2H3.5Z" />
    <path d="M4 21h16" />
  </svg>
);

export const ListMusicIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <path d="M4 6h12" />
    <path d="M4 11h8" />
    <path d="M4 16h6" />
    <path d="M17.5 17.5V9.2l3.5-1.1" />
    <circle cx="15.3" cy="17.8" r="2.2" />
  </svg>
);

export const UsersIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...strokeBase} {...p}>
    <circle cx="9.2" cy="8.2" r="3.4" />
    <path d="M3 19.2c.6-3.1 3-5.2 6.2-5.2s5.6 2.1 6.2 5.2" />
    <circle cx="17" cy="9.2" r="2.5" />
    <path d="M16.8 14.3c2.2.3 3.7 2 4.2 4.5" />
  </svg>
);