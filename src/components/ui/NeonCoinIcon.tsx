import type { SVGProps } from 'react';

export interface NeonCoinIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function NeonCoinIcon({
  size = 24,
  strokeWidth = 2,
  'aria-label': ariaLabel = 'Neon Arcade credit (₦)',
  ...props
}: NeonCoinIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={ariaLabel}
      {...props}
    >
      {/* N shape: TL → BL → TR → BR, plus two Naira bars */}
     <path d="M10 4v16L16 4v16M5 9h14M5 15h14" />
    </svg>
  );
}

export default NeonCoinIcon;
