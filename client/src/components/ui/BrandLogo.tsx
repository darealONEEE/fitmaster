import React from 'react';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  onDarkBg?: boolean;
  className?: string;
}

const HEIGHT_CLASS = {
  sm: 'h-6',
  md: 'h-7',
  lg: 'h-8',
};

export default function BrandLogo({ size = 'md', onDarkBg = false, className = '' }: Props) {
  return (
    <span
      className={`inline-flex items-center ${
        onDarkBg
          ? 'rounded-lg bg-white px-2.5 py-1.5 shadow-sm'
          : 'dark:rounded-lg dark:bg-[#E3F2FD] dark:px-2 dark:py-1'
      } ${className}`}
    >
      <img
        src="/brand/fitmaster-wordmark.png"
        alt="FitMaster"
        className={`${HEIGHT_CLASS[size]} w-auto select-none object-contain`}
      />
    </span>
  );
}
