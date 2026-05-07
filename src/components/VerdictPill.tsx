import type { Verdict } from '@/types';
import { VerdictIcon } from './VerdictIcon';

interface VerdictPillProps {
  verdict: Verdict;
  showLabel?: boolean;
  className?: string;
}

const COPY: Record<Verdict, { label: string; pillClass: string }> = {
  safe: { label: 'SAFE', pillClass: 'pill-safe' },
  caution: { label: 'CAUTION', pillClass: 'pill-caution' },
  risk: { label: 'HIGH RISK', pillClass: 'pill-risk' },
  unknown: { label: 'UNKNOWN', pillClass: 'pill-unknown' },
};

export function VerdictPill({ verdict, showLabel = true, className = '' }: VerdictPillProps) {
  const cfg = COPY[verdict];
  return (
    <span className={`${cfg.pillClass} ${className}`} role="status" aria-label={`Verdict: ${cfg.label}`}>
      <VerdictIcon verdict={verdict} size={12} />
      {showLabel ? cfg.label : null}
    </span>
  );
}
