import React from 'react';

interface PlinkoIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

export const PlinkoIcon: React.FC<PlinkoIconProps> = ({
  size = 64,
  className = '',
  ...props
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <defs>
        {/* Neon Glow Filter */}
        <filter id="neon-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Ball Gradient */}
        <radialGradient id="plinko-ball" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </radialGradient>

        {/* Card Background Gradient */}
        <linearGradient id="bg-grad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A1F14" />
          <stop offset="100%" stopColor="#040D08" />
        </linearGradient>
      </defs>

      {/* Dark Green Base Frame */}
      {/* <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="24"
        fill="url(#bg-grad)"
        stroke="#166534"
        strokeWidth="2"
      /> */}

      {/* Subtle Bounce Trail */}
      <path
        d="M60 22 L60 36 L48 54 L60 72 L72 90"
        stroke="#22C55E"
        strokeWidth="2"
        strokeDasharray="3 3"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Active Falling Plinko Ball */}
      <circle
        cx="60"
        cy="22"
        r="7.5"
        fill="url(#plinko-ball)"
        filter="url(#neon-glow)"
      />

      {/* Row 1 Pegs (2) */}
      <circle cx="48" cy="42" r="3.5" fill="#86EFAC" />
      <circle cx="72" cy="42" r="3.5" fill="#86EFAC" />

      {/* Row 2 Pegs (3) */}
      <circle cx="36" cy="60" r="3.5" fill="#86EFAC" />
      <circle cx="60" cy="60" r="3.5" fill="#4ADE80" filter="url(#neon-glow)" />
      <circle cx="84" cy="60" r="3.5" fill="#86EFAC" />

      {/* Row 3 Pegs (4) */}
      <circle cx="24" cy="78" r="3.5" fill="#86EFAC" />
      <circle cx="48" cy="78" r="3.5" fill="#86EFAC" />
      <circle cx="72" cy="78" r="3.5" fill="#4ADE80" filter="url(#neon-glow)" />
      <circle cx="96" cy="78" r="3.5" fill="#86EFAC" />

      {/* Bottom Multiplier Buckets */}
      <g>
        {/* Outer High-Multiplier Buckets */}
        <rect x="16" y="93" width="18" height="11" rx="3" fill="#14532D" stroke="#22C55E" strokeWidth="1.2" />
        <rect x="86" y="93" width="18" height="11" rx="3" fill="#14532D" stroke="#22C55E" strokeWidth="1.2" />

        {/* Inner Buckets */}
        <rect x="38" y="93" width="19" height="11" rx="3" fill="#052E16" stroke="#166534" strokeWidth="1.2" />
        <rect x="63" y="93" width="19" height="11" rx="3" fill="#15803D" stroke="#4ADE80" strokeWidth="1.5" filter="url(#neon-glow)" />
      </g>
    </svg>
  );
};

export default PlinkoIcon;