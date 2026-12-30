import type { ReactNode } from "react";

export interface PhoneFrameProps {
  children: ReactNode;
  dimStatusBar?: boolean;
  className?: string;
}

export function PhoneFrame({
  children,
  dimStatusBar = false,
  className = "",
}: PhoneFrameProps) {
  return (
    <div className={`relative w-full h-[100dvh] sm:h-auto sm:w-auto sm:py-4 flex items-center justify-center ${className}`}>
      {/* Desktop hardware bezel wrapper (invisible full-bleed on mobile < 640px) */}
      <div className="relative w-full h-[100dvh] sm:w-[404px] sm:h-[min(852px,94dvh)] sm:rounded-[54px] sm:p-[10px] sm:bg-[#0a0a0c] sm:ring-1 sm:ring-white/15 sm:shadow-[0_32px_96px_-18px_rgba(0,0,0,0.92),0_0_0_1px_rgba(255,255,255,0.05),inset_0_1px_1px_rgba(255,255,255,0.12)]">
        {/* Side hardware buttons (desktop only) */}
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[2.5px] top-[128px] w-[2.5px] h-[28px] rounded-l-sm bg-[#2a2a2e]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[2.5px] top-[172px] w-[2.5px] h-[52px] rounded-l-sm bg-[#2a2a2e]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[2.5px] top-[236px] w-[2.5px] h-[52px] rounded-l-sm bg-[#2a2a2e]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -right-[2.5px] top-[190px] w-[2.5px] h-[76px] rounded-r-sm bg-[#2a2a2e]"
        />

        {/* Inner app viewport */}
        <div className="relative w-full h-full max-h-full min-h-0 sm:rounded-[44px] bg-[#121212] overflow-hidden flex flex-col">
          {/* Desktop iOS status bar + Dynamic Island */}
          <div
            className={`hidden sm:flex relative items-center justify-between px-7 pt-[14px] pb-[8px] text-[13px] font-semibold tracking-tight shrink-0 z-20 transition-colors duration-300 ${
              dimStatusBar ? "text-white/65 bg-black/25" : "text-white bg-[#121212]"
            }`}
          >
            <span className="w-[46px] tabular-nums">9:41</span>

            {/* Dynamic Island */}
            <span
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 top-[10px] w-[108px] h-[30px] rounded-full bg-black ring-1 ring-white/[0.06] flex items-center justify-end pr-[10px]"
            >
              <span className="w-[9px] h-[9px] rounded-full bg-[#12151f] ring-1 ring-[#20263a]/70" />
            </span>

            <div className="flex items-center gap-[5px] w-[62px] justify-end">
              {/* Signal */}
              <span className="flex items-end gap-[1.8px] h-[10px]" aria-hidden="true">
                {[3, 5, 7, 9.5].map((h) => (
                  <span
                    key={h}
                    className="w-[2.4px] rounded-[1px] bg-current"
                    style={{ height: `${h}px` }}
                  />
                ))}
              </span>
              {/* Wi-Fi */}
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none" aria-hidden="true">
                <path
                  d="M1 3.4 C4 0.9, 10 0.9, 13 3.4"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <path
                  d="M3.1 5.6 C5.2 3.9, 8.8 3.9, 10.9 5.6"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <circle cx="7" cy="8.1" r="1.05" fill="currentColor" />
              </svg>
              {/* Battery */}
              <span className="inline-flex items-center" aria-hidden="true">
                <span className="w-[21px] h-[10px] rounded-[3px] border border-current/75 relative p-[1.5px]">
                  <span className="block h-full w-[82%] rounded-[1.5px] bg-current" />
                </span>
                <span className="inline-block w-[1.5px] h-[4px] bg-current/75 rounded-r-sm ml-[1px]" />
              </span>
            </div>
          </div>

          {/* App content surface */}
          <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
            {children}
          </div>

          {/* Floating iOS home indicator bar (desktop bezel only) */}
          <div
            aria-hidden="true"
            className="hidden sm:flex pointer-events-none absolute bottom-[7px] left-0 right-0 justify-center z-50"
          >
            <span className="w-[132px] h-[4.5px] rounded-full bg-white/75" />
          </div>
        </div>
      </div>
    </div>
  );
}