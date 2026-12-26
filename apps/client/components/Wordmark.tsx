import React from 'react';

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { text: 'text-xl', arcW: 40, arcH: 10 },
  md: { text: 'text-2xl', arcW: 48, arcH: 11 },
  lg: { text: 'text-4xl', arcW: 72, arcH: 16 },
  xl: { text: 'text-5xl', arcW: 94, arcH: 20 },
};

/**
 * Official "hugei" wordmark: bold rounded lowercase lettering with
 * vibrant royal-blue curved smile arc beneath "uge".
 */
export const Wordmark: React.FC<WordmarkProps> = ({ size = 'md', inverted = false, className = '' }) => {
  const cfg = SIZE_MAP[size];
  return (
    <span className={`relative inline-flex flex-col items-center select-none leading-none whitespace-nowrap shrink-0 ${className}`}>
      <span
        className={`${cfg.text} font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0F172A] dark:text-[#F8FAFC]'
        }`}
      >
        hugei
      </span>
      <svg
        width={cfg.arcW}
        height={cfg.arcH}
        viewBox="0 0 80 20"
        fill="none"
        aria-hidden="true"
        className="-mt-1"
      >
        <path
          d="M6 4C22 18 58 18 74 4"
          stroke="#0B63F6"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
};
