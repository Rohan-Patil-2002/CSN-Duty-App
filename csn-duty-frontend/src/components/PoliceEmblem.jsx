import React from 'react';

export default function PoliceEmblem({ className = 'w-20 h-20' }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div className="absolute inset-0 rounded-full bg-[#2F6FED]/20 blur-xl" />
      <svg
        viewBox="0 0 100 112"
        className="relative w-full h-full drop-shadow-[0_6px_18px_rgba(47,111,237,0.35)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Maharashtra Police Emblem"
      >
        {/* Outer Shield */}
        <path
          d="M50 4L90 18V50C90 77 72 97 50 108C28 97 10 77 10 50V18L50 4Z"
          fill="url(#shieldGrad)"
          stroke="#D4AF37"
          strokeWidth="2.8"
        />
        {/* Inner Shield */}
        <path
          d="M50 11L82 22.5V50C82 72.5 67.5 89.5 50 99C32.5 89.5 18 72.5 18 50V22.5L50 11Z"
          fill="#071124"
          stroke="#2F6FED"
          strokeOpacity="0.6"
          strokeWidth="1.4"
        />
        {/* Crown / Ashoka Star */}
        <polygon
          points="50,20 53.5,28 62,28.5 55.2,33.8 57.5,42 50,37.2 42.5,42 44.8,33.8 38,28.5 46.5,28"
          fill="#F59E0B"
        />
        {/* Chevron / Command Bars */}
        <path
          d="M32 54L50 44L68 54"
          stroke="#38BDF8"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M36 64L50 56L64 64"
          stroke="#2F6FED"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Motto Ribbon */}
        <rect x="27" y="72" width="46" height="12" rx="6" fill="#15284C" stroke="#D4AF37" strokeWidth="1.2" />
        <text
          x="50"
          y="80.5"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="6.5"
          fontWeight="700"
          letterSpacing="1.2"
        >
          CSN POLICE
        </text>
        <defs>
          <linearGradient id="shieldGrad" x1="50" y1="4" x2="50" y2="108" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1A3564" />
            <stop offset="1" stopColor="#0A162D" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
