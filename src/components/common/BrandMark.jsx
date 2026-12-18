import React from 'react';

export function BrandMark({ className = 'w-7 h-7' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer architectural diamond frame */}
      <path
        d="M18 2L34 18L18 34L2 18L18 2Z"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.45"
      />
      {/* Stylized Lalibela cruciform geometry */}
      <path
        d="M18 7V29M7 18H29"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="square"
      />
      <rect
        x="13.5"
        y="13.5"
        width="9"
        height="9"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <circle cx="18" cy="18" r="1.5" fill="currentColor" />
    </svg>
  );
}
