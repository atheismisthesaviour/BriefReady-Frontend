"use client";

import React from "react";

interface BirdMascotProps {
  /** Whether the bird is actively gliding between cards */
  isFlying?: boolean;
  /** Direction tilt in degrees */
  tiltDeg?: number;
  className?: string;
}

/**
 * Custom editorial swift/swallow mascot crafted in the approved
 * Burnt Orange (#B9512D), Soft Coral (#D98262), Cream (#F8F0E3), and Charcoal (#292A27) palette.
 */
export function BirdMascot({
  isFlying = false,
  tiltDeg = 0,
  className = "",
}: BirdMascotProps) {
  return (
    <div
      className={`pointer-events-none select-none transition-transform duration-300 ease-out ${className}`}
      style={{ transform: `rotate(${tiltDeg}deg)` }}
      aria-hidden="true"
    >
      <svg
        width="64"
        height="52"
        viewBox="0 0 64 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_8px_14px_rgba(41,42,39,0.16)]"
      >
        {/* Subtle tail feathers */}
        <path
          d="M17 30L4 37L12 24L17 30Z"
          fill="#292A27"
        />
        <path
          d="M14 27L6 20L19 23L14 27Z"
          fill="#4A4944"
        />

        {/* Body */}
        <path
          d="M16 26C16 17 26 12 37 14C44 15.2 49 19 52 24C48 31 39 36 28 36C21 36 16 32 16 26Z"
          fill="#B9512D"
        />

        {/* Cream chest highlight */}
        <path
          d="M27 35C35 35.5 44 31.5 49 25C45 27.5 39 29 33 28.5C28 28 24 30.5 27 35Z"
          fill="#F8F0E3"
        />

        {/* Animated wing */}
        <g className={isFlying ? "animate-wing-flutter" : ""}>
          <path
            d="M22 22C24 10 35 4 44 6C40 13 36 20 30 24C26 26 23 25 22 22Z"
            fill="#D98262"
          />
          <path
            d="M25 21C27 13 34 8 40 9C37 14 33 19 29 22L25 21Z"
            fill="#E8D8C3"
            fillOpacity="0.65"
          />
        </g>

        {/* Head & Beak */}
        <circle cx="46" cy="20" r="6.5" fill="#B9512D" />
        <path d="M51.5 18.5L59 21L51.5 23.5V18.5Z" fill="#292A27" />
        {/* Eye */}
        <circle cx="47.5" cy="19.2" r="1.5" fill="#FFFDF9" />
        <circle cx="47.9" cy="19.1" r="0.7" fill="#292A27" />

        {/* Tiny carried note badge */}
        <rect
          x="53"
          y="22"
          width="8"
          height="6"
          rx="1.5"
          transform="rotate(10 53 22)"
          fill="#FFFDF9"
          stroke="#E8D8C3"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
