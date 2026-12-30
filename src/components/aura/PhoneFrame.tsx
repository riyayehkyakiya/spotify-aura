import { type ReactNode, useEffect, useState } from "react";

export interface PhoneFrameProps {
  children: ReactNode;
  dimStatusBar?: boolean;
  className?: string;
}

// Exact Apple iPhone 15 logical viewport dimensions (19.5:9 aspect ratio)
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 10;
const OUTER_W = SCREEN_W + BEZEL * 2; // 413
const OUTER_H = SCREEN_H + BEZEL * 2; // 872

function getViewportMetrics() {
  if (typeof window === "undefined") {
    return { isDesktop: true, scale: 1 };
  }
  const isDesktop = window.innerWidth >= 640;
  const scale = isDesktop
    ? Math.min(1, Math.max(0.55, (window.innerHeight - 32) / OUTER_H))
    : 1;
  return { isDesktop, scale };
}

export function PhoneFrame({
  children,
  dimStatusBar = false,
  className = "",
}: PhoneFrameProps) {
  const [{ isDesktop, scale }, setMetrics] = useState(getViewportMetrics);

  useEffect(() => {
    const update = () => setMetrics(getViewportMetrics());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!isDesktop) {
    return (
      <div
        className={`relative w-full h-[100dvh] bg-[#121212] overflow-hidden flex flex-col ${className}`}
      >
        <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative py-4 flex items-center justify-center shrink-0 ${className}`}
    >
      {/* Sized layout slot matching uniformly scaled iPhone 15 bezel */}
      <div
        className="relative shrink-0"
        style={{
          width: Math.round(OUTER_W * scale),
          height: Math.round(OUTER_H * scale),
        }}
      >
        {/* Fixed 413x872 iPhone 15 titanium bezel uniformly scaled to fit viewport */}
        <div
          className="relative rounded-[55px] p-[10px] bg-[#0a0a0c] ring-1 ring-white/15 shadow-[0_32px_96px_-18px_rgba(0,0,0,0.92),0_0_0_1px_rgba(255,255,255,0.05),inset_0_1px_1px_rgba(255,255,255,0.12)]"
          style={{
            width: OUTER_W,
            height: OUTER_H,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {/* Side hardware buttons */}
          <span
            aria-hidden="true"
            className="absolute -left-[2.5px] top-[134px] w-[2.5px] h-[28px] rounded-l-sm bg-[#2a2a2e]"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[2.5px] top-[180px] w-[2.5px] h-[54px] rounded-l-sm bg-[#2a2a2e]"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[2.5px] top-[246px] w-[2.5px] h-[54px] rounded-l-sm bg-[#2a2a2e]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-[2.5px] top-[198px] w-[2.5px] h-[78px] rounded-r-sm bg-[#2a2a2e]"
          />

          {/* Exact 393x852 iPhone 15 inner display */}
          <div className="relative w-[393px] h-[852px] rounded-[45px] bg-[#121212] overflow-hidden flex flex-col">
            {/* iOS status bar + Dynamic Island */}
            <div
              className={`relative h-[54px] flex items-center justify-between px-7 pt-[12px] pb-[6px] text-[13px] font-semibold tracking-tight shrink-0 z-20 transition-colors duration-300 ${
                dimStatusBar ? "text-white/70 bg-black/25" : "text-white bg-[#121212]"
              }`}
            >
              <span className="w-[46px] tabular-nums">9:41</span>

              {/* Dynamic Island */}
              <span
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 top-[11px] w-[122px] h-[34px] rounded-full bg-black ring-1 ring-white/[0.06] flex items-center justify-end pr-[11px]"
              >
                <span className="w-[10px] h-[10px] rounded-full bg-[#12151f] ring-1 ring-[#20263a]/70" />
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

            {/* Dedicated non-overlapping iOS home indicator safe strip */}
            <div
              aria-hidden="true"
              className={`h-[20px] shrink-0 flex items-center justify-center z-50 transition-colors duration-300 ${
                dimStatusBar ? "bg-black/40" : "bg-[#0a0a0a]"
              }`}
            >
              <span className="w-[134px] h-[5px] rounded-full bg-white/75" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}