import React from 'react';
import { BRAND_CONFIG } from '../config/branding';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  const customUrl = BRAND_CONFIG.customLogoUrl.trim();

  return (
    <div className="inline-flex items-center gap-2.5">
      {customUrl ? (
        <img
          src={customUrl}
          alt={BRAND_CONFIG.name}
          className="w-8 h-8 rounded-lg object-contain border border-neutral-200 dark:border-neutral-700 bg-white"
        />
      ) : (
        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-lg bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center shrink-0 border border-emerald-900/20"
        >
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-5 h-5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 7.5C6 6.67157 6.67157 6 7.5 6H14.5C15.3284 6 16 6.67157 16 7.5V24.5C16 24.5 13.5 23 10.5 23C8 23 6 24 6 24V7.5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M26 7.5C26 6.67157 25.3284 6 24.5 6H17.5C16.6716 6 16 6.67157 16 7.5V24.5C16 24.5 18.5 23 21.5 23C24 23 26 24 26 24V7.5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <circle cx="21" cy="12" r="2" fill="#FBBF24" />
          </svg>
        </span>
      )}

      <div className="leading-tight">
        <div className="text-sm font-bold text-neutral-900 dark:text-white">
          {BRAND_CONFIG.name}
        </div>
        {!compact && (
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {BRAND_CONFIG.displayDomain || BRAND_CONFIG.tagline}
          </div>
        )}
      </div>
    </div>
  );
};
