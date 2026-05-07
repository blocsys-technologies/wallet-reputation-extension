import type { Verdict } from '@/types';

interface VerdictIconProps {
  verdict: Verdict;
  size?: number;
  className?: string;
}

export function VerdictIcon({ verdict, size = 14, className = '' }: VerdictIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true,
  };

  if (verdict === 'safe') {
    return (
      <svg {...common}>
        <path
          d="M12 2.75L4.75 5.7v5.35c0 4.95 3.1 9.45 7.25 10.95 4.15-1.5 7.25-6 7.25-10.95V5.7L12 2.75z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M8.9 11.95l2.15 2.15 4.1-4.1"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (verdict === 'risk') {
    return (
      <svg {...common}>
        <path
          d="M12 2.75L4.75 5.7v5.35c0 4.95 3.1 9.45 7.25 10.95 4.15-1.5 7.25-6 7.25-10.95V5.7L12 2.75z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12 8.5v5.4M12 17.2h.01"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (verdict === 'caution') {
    return (
      <svg {...common}>
        <path
          d="M10.52 4.66L2.6 18a1.35 1.35 0 001.16 2h16.48A1.35 1.35 0 0021.4 18l-7.92-13.34a1.7 1.7 0 00-2.96 0z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12 9.1v4.8M12 17.2h.01"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 16.3h.01M12 10.6v-.1a1.6 1.6 0 10-2.6-1.25" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}
