// dsicarded designs for a minesweeper icon, but keeping the code for reference
export const MinesweeperIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Tapered Contact Horns / Spikes (Cardinal) */}
    <path d="M11.1 5.6L11.5 2.4H12.5L12.9 5.6" fill="currentColor" fillOpacity="0.3" />
    <path d="M11.1 18.4L11.5 21.6H12.5L12.9 18.4" fill="currentColor" fillOpacity="0.3" />
    <path d="M5.6 11.1L2.4 11.5V12.5L5.6 12.9" fill="currentColor" fillOpacity="0.3" />
    <path d="M18.4 11.1L21.6 11.5V12.5L18.4 12.9" fill="currentColor" fillOpacity="0.3" />

    {/* Diagonal Contact Horns with Terminal Caps */}
    <line x1="7.4" y1="7.4" x2="4.9" y2="4.9" />
    <circle cx="4.5" cy="4.5" r="0.8" fill="currentColor" stroke="none" />

    <line x1="16.6" y1="16.6" x2="19.1" y2="19.1" />
    <circle cx="19.5" cy="19.5" r="0.8" fill="currentColor" stroke="none" />

    <line x1="7.4" y1="16.6" x2="4.9" y2="19.1" />
    <circle cx="4.5" cy="19.5" r="0.8" fill="currentColor" stroke="none" />

    <line x1="16.6" y1="7.4" x2="19.1" y2="4.9" />
    <circle cx="19.5" cy="4.5" r="0.8" fill="currentColor" stroke="none" />

    {/* Outer Mine Casing */}
    <circle cx="12" cy="12" r="6.4" fill="currentColor" fillOpacity="0.16" />

    {/* Inner Armored Hatch Ring (Dashed for mechanical seam look) */}
    <circle
      cx="12"
      cy="12"
      r="4.1"
      strokeWidth="1.1"
      strokeDasharray="2.2 1.8"
      opacity="0.85"
    />

    {/* Central Detonator Core */}
    <circle cx="12" cy="12" r="1.8" fill="currentColor" fillOpacity="0.4" />
    <circle cx="12" cy="12" r="0.7" fill="currentColor" stroke="none" />

    {/* Specular Rim Highlight */}
    <path
      d="M8.6 9.4A4.6 4.6 0 0 1 11.2 7.5"
      strokeWidth="1.2"
      opacity="0.9"
    />
  </svg>
);