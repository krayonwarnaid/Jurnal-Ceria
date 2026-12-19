import React from 'react';

export const MoneyBagIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9 3h6l-1.5 4h-3L9 3Z" />
    <path d="M8.5 7h7" />
    <path d="M10.5 7C7.5 8.5 5 11.7 5 15.5 5 18.8 7.5 21 12 21s7-2.2 7-5.5c0-3.8-2.5-7-5.5-8.5" />
    <circle cx="12" cy="14.5" r="2.2" />
  </svg>
);
