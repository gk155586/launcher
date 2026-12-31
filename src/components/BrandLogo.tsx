"use client";

import React, { useCallback, useId, useLayoutEffect, useRef, useState } from "react";

// Plays automatically once per fresh page open / browser refresh, or whenever clicked.
let initialOpenLaunchDone = false;
let initialOpenWindowUntil = 0;
const LAUNCH_DURATION_MS = 2380;

export function BrandLogo({
  size = "md",
  dark = false,
  autoLaunch = true,
}: {
  size?: "sm" | "md" | "lg";
  dark?: boolean;
  autoLaunch?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchKey, setLaunchKey] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startLaunchCycle = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setLaunchKey((k) => k + 1);
    setIsLaunching(true);
    timerRef.current = setTimeout(() => {
      setIsLaunching(false);
    }, LAUNCH_DURATION_MS);
  }, []);

  const triggerLaunch = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsLaunching(false);
    requestAnimationFrame(() => {
      startLaunchCycle();
    });
  }, [startLaunchCycle]);

  useLayoutEffect(() => {
    if (!autoLaunch) return;
    const now = performance.now();
    if (!initialOpenLaunchDone) {
      initialOpenLaunchDone = true;
      initialOpenWindowUntil = now + 280;
      startLaunchCycle();
    } else if (now <= initialOpenWindowUntil) {
      startLaunchCycle();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [autoLaunch, startLaunchCycle]);

  const iconWidth = size === "lg" ? 68 : size === "sm" ? 48 : 58;
  const iconHeight = size === "lg" ? 50 : size === "sm" ? 36 : 43;
  const textClass =
    size === "lg"
      ? "text-2xl sm:text-[28px]"
      : size === "sm"
        ? "text-base sm:text-lg"
        : "text-xl sm:text-[22px]";

  const gradBody = `${uid}-body`;
  const gradNose = `${uid}-nose`;
  const gradSwoosh = `${uid}-swoosh`;
  const gradFlame = `${uid}-flame`;
  const clipLaunch = `${uid}-clip`;

  return (
    <div
      onClick={triggerLaunch}
      className="inline-flex items-center gap-2 select-none group cursor-pointer"
      title="Launcher"
    >
      <svg
        width={iconWidth}
        height={iconHeight}
        viewBox="0 -8 116 94"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        <defs>
          <linearGradient id={gradBody} x1="42" y1="22" x2="72" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D56A5" />
            <stop offset="52%" stopColor="#0D3168" />
            <stop offset="100%" stopColor="#071B3B" />
          </linearGradient>

          <linearGradient id={gradNose} x1="56" y1="8" x2="74" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="65%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>

          <linearGradient id={gradSwoosh} x1="10" y1="70" x2="108" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#FB923C" />
          </linearGradient>

          <linearGradient id={gradFlame} x1="50" y1="48" x2="42" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
          </linearGradient>

          {/* Clip bottom edge above the swoosh floor so rocket emerges from behind the launch clouds */}
          <clipPath id={clipLaunch}>
            <path d="M0 -36 H120 V64 C90 66, 40 72, 0 66 Z" />
          </clipPath>
        </defs>

        {/* Whole buffering circle that spins first before transforming into the rocket's bottom swoosh */}
        {isLaunching && (
          <g key={`buffer-${launchKey}`} className="animate-buffer-circle">
            <circle
              cx="58"
              cy="46"
              r="28"
              stroke={dark ? "#1E4B8A" : "#0A244D"}
              strokeOpacity="0.18"
              strokeWidth="5"
            />
            <circle
              cx="58"
              cy="46"
              r="28"
              stroke={dark ? "#3B82F6" : "#0A244D"}
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeDasharray="72 104"
              strokeDashoffset="0"
            />
            <circle
              cx="58"
              cy="46"
              r="28"
              stroke={`url(#${gradSwoosh})`}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray="64 112"
              strokeDashoffset="-92"
            />
          </g>
        )}

        {/* Back Navy Orbital Crescent (sweeps out from the buffering circle) */}
        <g
          key={isLaunching ? `orbit-back-${launchKey}` : "orbit-back-idle"}
          className={isLaunching ? "animate-swoosh-orbit" : ""}
        >
          <rect x="12" y="16" width="96" height="64" fill="#000000" fillOpacity="0" />
          <path
            d="M14 66 C18 76, 48 80, 79 65 C98 56, 108 38, 101 18 C105 34, 93 52, 74 60 C46 72, 20 71, 14 66 Z"
            fill={dark ? "#1E4B8A" : "#0A244D"}
          />
        </g>

        {/* Animated Rocket clipped neatly to emerge from bottom-to-up behind smoke */}
        <g clipPath={`url(#${clipLaunch})`}>
          <g
            key={isLaunching ? `launch-${launchKey}` : "idle"}
            className={isLaunching ? "animate-rocket-liftoff" : ""}
          >
            <g transform="translate(61, 26) rotate(24)">
              {/* Exhaust Thruster Glow */}
              <path
                d="M-4 17 L0 33 L4 17 Z"
                fill={`url(#${gradFlame})`}
                className={isLaunching ? "animate-rocket-flame" : ""}
              />

              {/* Left & Right Tail Fins */}
              <path
                d="M-7 6 C-13 9, -15 16, -13 21 L-7 15 Z"
                fill="#071B3B"
                stroke="#18478A"
                strokeWidth="0.9"
              />
              <path
                d="M7 6 C13 9, 15 16, 13 21 L7 15 Z"
                fill="#071B3B"
                stroke="#18478A"
                strokeWidth="0.9"
              />

              {/* Rocket Hull */}
              <path
                d="M0 -24 C7 -14, 9 2, 6 16 L-6 16 C-9 2, -7 -14, 0 -24 Z"
                fill={`url(#${gradBody})`}
              />

              {/* Subtle 3D Specular Edge */}
              <path
                d="M-3 -14 C-4 -5, -4 5, -3 14"
                stroke="#60A5FA"
                strokeOpacity="0.4"
                strokeWidth="1.4"
                strokeLinecap="round"
              />

              {/* Orange Nose Cone */}
              <path
                d="M0 -24 C4.2 -18, 6 -12, 6.4 -7.5 C2.5 -6.2, -2.5 -6.2, -6.4 -7.5 C-6 -12, -4.2 -18, 0 -24 Z"
                fill={`url(#${gradNose})`}
              />

              {/* Circular Porthole */}
              <circle cx="0" cy="-0.5" r="4.1" fill="#071B3B" />
              <circle cx="0" cy="-0.5" r="2.9" fill="#FFFFFF" />
            </g>
          </g>
        </g>

        {/* Front Smoke Clouds + Bold Orange Orbital Swoosh (anchors liftoff origin) */}
        <g
          key={isLaunching ? `cloud-${launchKey}` : "cloud-idle"}
          className={isLaunching ? "animate-cloud-puff" : ""}
        >
          {/* White / Light Highlight Smoke */}
          <circle cx="42" cy="59" r="8" fill={dark ? "#CBD5E1" : "#E2E8F0"} />
          <circle cx="54" cy="56" r="10" fill="#FFFFFF" />
          <circle cx="67" cy="58" r="8.5" fill={dark ? "#CBD5E1" : "#F1F5F9"} />
          <circle cx="77" cy="59" r="6" fill="#FFFFFF" />

          {/* Deep Navy Front Smoke Billows */}
          <circle cx="31" cy="64" r="6.5" fill={dark ? "#1E4B8A" : "#0D2B59"} />
          <circle cx="42" cy="65" r="8.5" fill={dark ? "#255AA3" : "#123873"} />
          <circle cx="56" cy="64" r="9.5" fill={dark ? "#1E4B8A" : "#0B244D"} />
          <circle cx="69" cy="63" r="7" fill={dark ? "#255AA3" : "#164385"} />
        </g>

        {/* Signature Outer Orange Swoosh Arc (circles in first around the same unified pivot) */}
        <g
          key={isLaunching ? `orbit-front-${launchKey}` : "orbit-front-idle"}
          className={isLaunching ? "animate-swoosh-orbit" : ""}
        >
          <rect x="12" y="16" width="96" height="64" fill="#000000" fillOpacity="0" />
          <path
            d="M12 61 C12 77, 47 83, 81 67 C101 57, 111 36, 101 16 C106 33, 94 52, 74 62 C44 75, 16 70, 12 61 Z"
            fill={`url(#${gradSwoosh})`}
          />
        </g>
      </svg>

      <span
        key={isLaunching ? `wordmark-${launchKey}` : "wordmark-idle"}
        className={`inline-block font-heading font-black tracking-tight leading-none ${textClass} ${
          dark ? "text-white" : "text-[#0b2246]"
        } ${isLaunching ? "animate-wordmark-reveal" : ""}`}
      >
        Launch<span className="text-[#ea580c]">er</span>
      </span>
    </div>
  );
}
