import type { SVGProps } from 'react';

/**
 * Precision 360° Vehicle Inspection SVG Silhouette.
 * Crisp matte linework + crimson inspection target points for automotive UI cards.
 */
export function CarInspectionSvg({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 420 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Subtle 360° Ground Scan Ellipse */}
      <ellipse
        cx="210"
        cy="144"
        rx="184"
        ry="14"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1.2"
        strokeDasharray="6 5"
      />

      {/* Sleek Fastback / Sedan Body Profile */}
      <path
        d="M36 112 C34 102 38 92 48 88 L98 78 L142 46 C154 38 170 35 190 35 L254 35 C276 35 294 42 312 58 L338 78 L374 86 C386 89 392 98 392 108 L392 120 C392 124 388 127 383 127 L356 127 C354 110 340 98 322 98 C304 98 290 110 288 127 L136 127 C134 110 120 98 102 98 C84 98 70 110 68 127 L46 127 C39 127 36 121 36 112 Z"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeOpacity="0.5"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Cabin Windows & Pillar Cutline */}
      <path
        d="M114 78 L149 50 C158 43 170 41 186 41 L248 41 C266 41 280 46 296 60 L318 78 Z"
        fill="currentColor"
        fillOpacity="0.09"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.3"
      />
      <line
        x1="216"
        y1="41"
        x2="212"
        y2="78"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.3"
      />

      {/* Shoulder Character Crease */}
      <path
        d="M72 90 L338 88"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Front & Rear Headlight / Taillight Accent */}
      <path
        d="M366 89 L386 93 L384 101 L362 97 Z"
        fill="#e3242c"
        fillOpacity="0.85"
      />
      <path
        d="M42 93 L58 90 L57 98 L40 100 Z"
        fill="#e3242c"
        fillOpacity="0.85"
      />

      {/* Front & Rear Alloy Wheels */}
      <g>
        <circle
          cx="102"
          cy="126"
          r="24"
          fill="#07080c"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <circle
          cx="102"
          cy="126"
          r="15"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <circle cx="102" cy="126" r="4.5" fill="#e3242c" />
      </g>
      <g>
        <circle
          cx="322"
          cy="126"
          r="24"
          fill="#07080c"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <circle
          cx="322"
          cy="126"
          r="15"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <circle cx="322" cy="126" r="4.5" fill="#e3242c" />
      </g>

      {/* 360° Inspection Checkpoint Nodes (Roof, Chassis, Odometer/Cabin, Exterior) */}
      <g>
        <circle cx="216" cy="35" r="5" fill="#e3242c" fillOpacity="0.25" />
        <circle cx="216" cy="35" r="2.5" fill="#e3242c" />
        <circle cx="152" cy="64" r="5" fill="#84cc16" fillOpacity="0.22" />
        <circle cx="152" cy="64" r="2.5" fill="#84cc16" />
        <circle cx="305" cy="70" r="5" fill="#e3242c" fillOpacity="0.25" />
        <circle cx="305" cy="70" r="2.5" fill="#e3242c" />
        <circle cx="212" cy="126" r="5" fill="#38bdf8" fillOpacity="0.22" />
        <circle cx="212" cy="126" r="2.5" fill="#38bdf8" />
      </g>
    </svg>
  );
}
