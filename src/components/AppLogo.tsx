import React from 'react';

interface AppLogoProps {
  size?: number;
  variant?: 'accent' | 'ink';
}

/**
 * Minimalist attendance book with checkmark icon styled for Variation 1.
 */
export const AppLogo: React.FC<AppLogoProps> = ({ size = 56, variant = 'accent' }) => {
  const stroke = variant === 'accent' ? '#FFFFFF' : '#111D1C';
  const fillBg = variant === 'accent' ? 'rgba(224, 90, 71, 0.18)' : 'rgba(17, 29, 28, 0.06)';
  const accent = '#E05A47';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="11" y="8" width="42" height="48" rx="10" fill={fillBg} stroke={stroke} strokeWidth="2.8" />
      <path d="M19 8V56" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
      <path d="M8 20H14" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M8 32H14" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M8 44H14" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
      <path
        d="M27 33.5L33.5 40L45.5 26"
        stroke={accent}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M27 19H43" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
};
