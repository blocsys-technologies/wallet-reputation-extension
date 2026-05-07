import type { ReputationReport } from '@/types';
import { VerdictPill } from './VerdictPill';
import { shortenAddress, timeAgo } from '@/utils/helpers';

interface AddressBadgeProps {
  report: ReputationReport;
  onClick?: () => void;
}

export function AddressBadge({ report, onClick }: AddressBadgeProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card w-full text-left p-4 hover:bg-white/5 transition-colors animate-fade-in"
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="font-mono text-sm text-white/90">
          {report.ens ?? shortenAddress(report.address)}
        </span>
        <VerdictPill verdict={report.verdict} />
      </div>
      <div className="text-xs text-white/60 line-clamp-2">{report.reason}</div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-white/40">
        <span>Risk score: <span className="text-white/80 font-semibold">{report.riskScore}</span></span>
        <span>{timeAgo(report.lastChecked)}</span>
      </div>
    </button>
  );
}
