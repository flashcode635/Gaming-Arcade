import React from 'react';

export const PlinkoIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Side rails — subtle board edges */}
    <line x1="1.5"  y1="3.5" x2="1.5"  y2="17" strokeWidth="0.9" strokeOpacity="0.35" />
    <line x1="22.5" y1="3.5" x2="22.5" y2="17" strokeWidth="0.9" strokeOpacity="0.35" />

    {/* Ball with motion trail (falling) */}
    <circle cx="12" cy="4.5" r="1.4"  fill="currentColor" stroke="none" />
    <circle cx="12" cy="2.6" r="0.55" fill="currentColor" stroke="none" fillOpacity="0.55" />
    <circle cx="12" cy="1.4" r="0.3"  fill="currentColor" stroke="none" fillOpacity="0.3"  />

    {/* Pegs — row 1 (2) */}
    <circle cx="9.5"  cy="8"  r="0.95" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="8"  r="0.95" fill="currentColor" stroke="none" />

    {/* Pegs — row 2 (3) */}
    <circle cx="7"  cy="11" r="0.95" fill="currentColor" stroke="none" />
    <circle cx="12" cy="11" r="0.95" fill="currentColor" stroke="none" />
    <circle cx="17" cy="11" r="0.95" fill="currentColor" stroke="none" />

    {/* Pegs — row 3 (4) */}
    <circle cx="4.5"  cy="14" r="0.95" fill="currentColor" stroke="none" />
    <circle cx="9.5"  cy="14" r="0.95" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="14" r="0.95" fill="currentColor" stroke="none" />
    <circle cx="19.5" cy="14" r="0.95" fill="currentColor" stroke="none" />

    {/* Bins — 4 slots; winning slot softly highlighted */}
    <rect x="2"  y="17.5" width="5" height="3.5" rx="0.5" strokeWidth="1.2" />
    <rect x="7"  y="17.5" width="5" height="3.5" rx="0.5" strokeWidth="1.2" />
    <rect x="12" y="17.5" width="5" height="3.5" rx="0.5" strokeWidth="1.2"
          fill="currentColor" fillOpacity="0.18" />
    <rect x="17" y="17.5" width="5" height="3.5" rx="0.5" strokeWidth="1.2" />
  </svg>
);

export const SudokuIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Subtle outer aura / double border */}
    <rect x="2" y="2" width="20" height="20" rx="2.5" strokeWidth="0.4" strokeOpacity="0.4" />
    
    {/* Main outer frame */}
    <rect x="3" y="3" width="18" height="18" rx="1.5" strokeWidth="0.85" />

    {/* Primary 3x3 box dividers */}
    <g strokeWidth="0.65" strokeOpacity="0.9">
      <line x1="9"  y1="3"  x2="9"  y2="21" />
      <line x1="15" y1="3"  x2="15" y2="21" />
      <line x1="3"  y1="9"  x2="21" y2="9"  />
      <line x1="3"  y1="15" x2="21" y2="15" />
    </g>

    {/* Micro 9x9 grid lines - vertical & horizontal */}
    <g strokeWidth="0.3" strokeOpacity="0.4">
      <line x1="5"  y1="3.2" x2="5"  y2="20.8" />
      <line x1="7"  y1="3.2" x2="7"  y2="20.8" />
      <line x1="11" y1="3.2" x2="11" y2="20.8" />
      <line x1="13" y1="3.2" x2="13" y2="20.8" />
      <line x1="17" y1="3.2" x2="17" y2="20.8" />
      <line x1="19" y1="3.2" x2="19" y2="20.8" />

      <line x1="3.2" y1="5"  x2="20.8" y2="5"  />
      <line x1="3.2" y1="7"  x2="20.8" y2="7"  />
      <line x1="3.2" y1="11" x2="20.8" y2="11" />
      <line x1="3.2" y1="13" x2="20.8" y2="13" />
      <line x1="3.2" y1="17" x2="20.8" y2="17" />
      <line x1="3.2" y1="19" x2="20.8" y2="19" />
    </g>

    {/* Active cell highlight (Center cell: 11..13, 11..13) */}
    <rect
      x="11.2"
      y="11.2"
      width="1.6"
      height="1.6"
      rx="0.25"
      fill="currentColor"
      fillOpacity="0.15"
      strokeWidth="0.45"
    />

    {/* Micro-glyph clues (Crisp geometric strokes instead of plain dots) */}
    <g strokeWidth="0.45" strokeOpacity="0.85">
      {/* Clue 1: Top-left box (cell 5..7, 5..7) - '1' */}
      <line x1="6" y1="5.4" x2="6" y2="6.6" />
      
      {/* Clue 2: Top-center box (cell 11..13, 3..5) - '4' */}
      <path d="M11.6 3.5 V4.1 H12.4 M12.4 3.5 V4.6" />
      
      {/* Clue 3: Top-right box (cell 17..19, 7..9) - '7' */}
      <path d="M17.5 7.5 H18.4 L17.8 8.6" />
      
      {/* Clue 4: Center-left box (cell 3..5, 11..13) - '3' */}
      <path d="M3.6 11.5 H4.3 L3.9 12 H4.3 V12.5 H3.6" />
      
      {/* Clue 5: Center-right box (cell 19..21, 13..15) - '9' */}
      <path d="M20.3 14.5 V13.5 H19.6 V14 H20.3" />
      
      {/* Clue 6: Bottom-left box (cell 7..9, 17..19) - '2' */}
      <path d="M7.6 17.5 H8.3 V18 H7.6 V18.5 H8.4" />
      
      {/* Clue 7: Bottom-center box (cell 13..15, 19..21) - '5' */}
      <path d="M14.3 19.5 H13.6 V20 H14.3 V20.5 H13.6" />
    </g>

    {/* Pencil-mark / candidate micro-dots in adjacent empty cells */}
    <g fill="currentColor" stroke="none" fillOpacity="0.55">
      <circle cx="9.6"  cy="9.6"  r="0.22" />
      <circle cx="10.4" cy="9.6"  r="0.22" />
      <circle cx="9.6"  cy="10.4" r="0.22" />

      <circle cx="15.6" cy="15.6" r="0.22" />
      <circle cx="16.4" cy="16.4" r="0.22" />
    </g>
  </svg>
);

export const TicTacToeIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Outer Frame - subtle rounded square */}
    <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" strokeOpacity="0.35" strokeWidth="1.2" />

    {/* Grid Frame - thinner lines */}
    <line x1="8.5" y1="3.5" x2="8.5" y2="20.5" strokeWidth="1.2" />
    <line x1="15.5" y1="3.5" x2="15.5" y2="20.5" strokeWidth="1.2" />
    <line x1="3.5" y1="8.5" x2="20.5" y2="8.5" strokeWidth="1.2" />
    <line x1="3.5" y1="15.5" x2="20.5" y2="15.5" strokeWidth="1.2" />

    {/* Top-Left: X - slightly thinner, more balanced */}
    <line x1="4.7" y1="4.7" x2="7.3" y2="7.3" strokeWidth="1.4" />
    <line x1="7.3" y1="4.7" x2="4.7" y2="7.3" strokeWidth="1.4" />

    {/* Center: O - thinner ring */}
    <circle cx="12" cy="12" r="2" strokeWidth="1.4" />

    {/* Bottom-Right: X - slightly thinner */}
    <line x1="16.7" y1="16.7" x2="19.3" y2="19.3" strokeWidth="1.4" />
    <line x1="19.3" y1="16.7" x2="16.7" y2="19.3" strokeWidth="1.4" />

    {/* Top-Right: small accent O (soft) */}
    <circle cx="18.5" cy="5.5" r="1.3" strokeOpacity="0.55" strokeWidth="1.2" />

    {/* Bottom-Left: small accent dot */}
    <circle cx="5.5" cy="18.5" r="0.7" fill="currentColor" stroke="none" fillOpacity="0.55" />
  </svg>
);

interface SnakeIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

export const SnakeIcon: React.FC<SnakeIconProps> = ({
  size = 24,
  className = '',
  ...props
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Tail & Body Path (Grid-aligned segments) */}
      <path
        d="M4 18H10V12H16V7H18"
        stroke="#22C55E"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle Segment Highlights */}
      <path
        d="M4 18H10V12H15"
        stroke="#4ADE80"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Snake Head */}
      <rect
        x="14"
        y="4.5"
        width="6"
        height="5"
        rx="2"
        fill="#4ADE80"
      />

      {/* Snake Eyes */}
      <circle cx="18.2" cy="6" r="0.7" fill="#040D08" />
      <circle cx="18.2" cy="8" r="0.7" fill="#040D08" />

      {/* Target Apple */}
      <circle cx="18" cy="17.5" r="2.2" fill="#38BDF8" />
      <path
        d="M18 15.3C18 14.3 18.8 13.8 19.5 13.8"
        stroke="#4ADE80"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface MemoryIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

export const MemoryIcon: React.FC<MemoryIconProps> = ({
  size = 24,
  className = '',
  ...props
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Back Card (Subtle Thin Outline) */}
      <g transform="rotate(-10 9 12)">
        <rect
          x="3.5"
          y="3.5"
          width="11"
          height="15.5"
          rx="2"
          fill="#052E16"
          stroke="#22C55E"
          strokeWidth="1.15"
          strokeOpacity="0.75"
        />
        <rect
          x="5.5"
          y="5.5"
          width="7"
          height="11.5"
          rx="1"
          stroke="#22C55E"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
      </g>

      {/* Foreground Card (Thin Border, Highlighted Card-Back Pattern) */}
      <g transform="rotate(8 15 12)">
        <rect
          x="9.5"
          y="4.5"
          width="11"
          height="15.5"
          rx="2"
          fill="#091E13"
          stroke="#4ADE80"
          strokeWidth="1.2"
        />

        {/* Delicate Inner Frame */}
        <rect
          x="11.3"
          y="6.3"
          width="7.4"
          height="11.9"
          rx="1"
          stroke="#22C55E"
          strokeWidth="0.75"
          strokeOpacity="0.55"
        />

        {/* Corner Pip Dots */}
        <circle cx="12.7" cy="7.7" r="0.6" fill="#4ADE80" />
        <circle cx="17.3" cy="16.8" r="0.6" fill="#4ADE80" />

        {/* Highlighted Center Diamond & Inner Core */}
        <path
          d="M15 9.2L17.4 12.25L15 15.3L12.6 12.25L15 9.2Z"
          fill="#38BDF8"
          fillOpacity="0.3"
          stroke="#38BDF8"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="12.25" r="0.85" fill="#E0F2FE" />
      </g>
    </svg>
  );
};

import { useId } from "react";

export const MinesweeperIcon = ({
  className = "w-5 h-5",
}: {
  className?: string;
}) => {
  const shadingId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={0.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={shadingId} cx="34%" cy="29%" r="76%">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.05} />
          <stop offset="55%" stopColor="currentColor" stopOpacity={0.19} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0.43} />
        </radialGradient>
      </defs>

      {/* Twelve perimeter spikes, spaced 30° apart */}
      {Array.from({ length: 12 }, (_, index) => {
        const angle = index * 30;
        const tipY = index % 2 === 0 ? 1.15 : 1.55;

        return (
          <g key={angle} transform={`rotate(${angle} 12.1 12.2)`}>
            <path
              d={`M10.8 4.7 12.1 ${tipY} 13.4 4.7`}
              fill="currentColor"
              fillOpacity={0.2}
            />
            <path
              d={`M12.1 ${tipY} 12.45 4.58 13.4 4.7Z`}
              fill="currentColor"
              fillOpacity={0.32}
              stroke="none"
            />
          </g>
        );
      })}

      {/* Sphere and rim highlights */}
      <circle cx={12.1} cy={12.2} r={7.65} fill={`url(#${shadingId})`} />
      <path
        d="M5.6 11.1a6.6 6.6 0 0 1 4.2-5.2"
        strokeWidth={0.45}
        opacity={0.55}
      />
      <path
        d="M14.4 18.2a6.4 6.4 0 0 0 3.9-4"
        strokeWidth={0.5}
        opacity={0.35}
      />

      {/* Front-facing spikes */}
      <g fill="currentColor" fillOpacity={0.14} strokeWidth={0.6}>
        <path d="M7.2 10.3 8 7.2 10.7 9.5 9.2 10.9Z" />
        <path d="M11.4 12.9 14.4 11.3 16 14 13.4 14.9Z" />
        <path d="M8.4 15.8 11.4 15.5 10.7 18.7Z" />
      </g>
      <g fill="currentColor" fillOpacity={0.34} strokeWidth={0.45}>
        <path d="M8 7.2 9.2 10.9 10.7 9.5Z" />
        <path d="M14.4 11.3 13.4 14.9 16 14Z" />
        <path d="M8.4 15.8 10.7 18.7 10.1 15.65Z" />
      </g>

      {/* Rivets */}
      <g fill="currentColor" fillOpacity={0.24} strokeWidth={0.45}>
        <circle cx={14.1} cy={7.9} r={0.65} />
        <circle cx={6.7} cy={13.2} r={0.48} />
        <circle cx={16.9} cy={16} r={0.46} />
      </g>
    </svg>
  );
};

export const GamepadIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="6" width="20" height="12" rx="2"/>
    <circle cx="8" cy="12" r="1.5" fill="currentColor"/>
    <circle cx="16" cy="12" r="1.5" fill="currentColor"/>
    <line x1="6" y1="12" x2="10" y2="12"/>
    <line x1="8" y1="10" x2="8" y2="14"/>
  </svg>
);

export const BoltIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Main bolt body — filled with soft tint */}
    <path
      d="M13.5 2L4 13.5h7L10.5 22 20 10.5h-7L13.5 2z"
      fill="currentColor"
      fillOpacity="0.18"
    />

    {/* Bolt outline */}
    <path d="M13.5 2L4 13.5h7L10.5 22 20 10.5h-7L13.5 2z" />

    {/* Inner highlight streak (left edge) */}
    <path
      d="M12.2 4.5L5.8 12.6"
      strokeWidth="1"
      opacity="0.55"
      strokeLinecap="round"
    />

    {/* Secondary highlight near the tip */}
    <path
      d="M11.8 19.5L18.2 11.4"
      strokeWidth="1"
      opacity="0.55"
      strokeLinecap="round"
    />

    {/* Core sparkle at the bend */}
    <circle cx="11.8" cy="12" r="0.9" fill="currentColor" stroke="none" opacity="0.9" />
  </svg>
);

export const TrophyIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 21h8m-4-4v4M5 3h14l-1 9a5 5 0 01-10 0L5 3zM3 3h2a2 2 0 012 2v1a2 2 0 01-2 2H3V3zM21 3h-2a2 2 0 00-2 2v1a2 2 0 002 2h2V3z"/>
  </svg>
);

export const SettingsIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
