import React from 'react'

export function AirDreamLogo({ compact = false, className = '' }) {
  return (
    <div className={`inline-flex items-center justify-center select-none ${className}`}>
      <img
        src="/air-dream-logo.png"
        alt="Air Dream Travel and Tourism Logo"
        className={
          compact
            ? 'w-36 h-auto object-contain'
            : 'w-56 sm:w-64 print:w-52 h-auto object-contain'
        }
      />
    </div>
  )
}

export function TopCornerSwoosh() {
  return (
    <svg
      viewBox="0 0 260 90"
      className="w-52 h-auto pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M20 0 Q150 28 260 88 L260 0 Z" fill="#0c2d57" />
      <path d="M0 0 Q135 22 260 72 L260 60 Q145 14 45 0 Z" fill="#0ea5e9" />
      <path d="M90 0 Q180 18 260 46 L260 0 Z" fill="#071e3d" opacity="0.65" />
    </svg>
  )
}

export function DubaiSkylineFooter() {
  return (
    <div className="relative w-full overflow-hidden pt-2 print:pt-1">
      <svg
        viewBox="0 0 900 84"
        preserveAspectRatio="none"
        className="w-full h-16 print:h-12 block"
        aria-hidden="true"
      >
        {/* Flying plane on right */}
        <g transform="translate(730, 14) rotate(-14)">
          <path
            d="M0 8 L16 6 L24 0 L28 1 L22 7 L32 7 L36 3 L39 4 L36 8.5 L39 13 L36 14 L32 10 L22 10 L28 16 L24 17 L16 11 L0 9 Z"
            fill="#0284c7"
          />
        </g>

        {/* Skyline silhouette */}
        <path
          d="M270 72 L270 55 L280 55 L280 46 L288 46 L288 60 L294 60 L294 39 L302 39 L302 62 L308 62 L308 48 L318 48 L318 65 L326 65 L326 41 L336 41 L336 60 L343 60 L343 34 L350 28 L354 34 L354 63 L362 63 L362 43 L371 43 L371 65 L380 65 L380 48 L389 48 L389 60 L398 60 L398 32 L404 18 L407 2 L410 18 L416 32 L416 64 L424 64 L424 44 L434 44 L434 62 L442 62 L442 36 L450 28 L452 36 L452 64 L461 64 L461 48 L471 48 L471 60 L479 60 L479 38 L488 38 L488 64 L496 64 L496 50 L506 50 L506 62 L515 62 L515 35 L524 35 L524 64 L532 64 L532 45 L542 45 L542 63 L552 63 L552 24 C562 28 566 44 565 65 L575 65 L575 50 L585 50 L585 72 Z"
          fill="#bae6fd"
          opacity="0.85"
        />

        {/* Bottom curved blue waves */}
        <path
          d="M0 54 Q210 82 460 72 Q700 62 900 44 L900 84 L0 84 Z"
          fill="#0284c7"
        />
        <path
          d="M0 64 Q260 88 530 74 Q740 64 900 50 L900 84 L0 84 Z"
          fill="#0c2d57"
        />
      </svg>
    </div>
  )
}

export function DigitalCompanyStamp() {
  return (
    <svg viewBox="0 0 110 110" className="w-20 h-20 text-[#0c2d57]/85">
      <circle
        cx="55"
        cy="55"
        r="49"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <circle
        cx="55"
        cy="55"
        r="43"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <text
        x="55"
        y="34"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="800"
        fill="currentColor"
      >
        AIR DREAM
      </text>
      <text
        x="55"
        y="46"
        textAnchor="middle"
        fontSize="6"
        fontWeight="700"
        fill="currentColor"
      >
        TRAVEL &amp; TOURISM
      </text>
      <line
        x1="20"
        y1="54"
        x2="90"
        y2="54"
        stroke="currentColor"
        strokeWidth="1"
      />
      <text
        x="55"
        y="66"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="700"
        fill="#0284c7"
      >
        L.L.C - FZ
      </text>
      <text
        x="55"
        y="79"
        textAnchor="middle"
        fontSize="6"
        fontWeight="700"
        fill="currentColor"
      >
        DUBAI, U.A.E.
      </text>
    </svg>
  )
}
