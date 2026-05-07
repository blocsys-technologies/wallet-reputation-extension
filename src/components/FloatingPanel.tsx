import type { ReputationReport } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Copy, RefreshCw } from 'lucide-react';
import { VerdictPill } from './VerdictPill';
import { VerdictIcon } from './VerdictIcon';
import { getChainLabel, getExplorerLabel, getExplorerUrl, shortenAddress, timeAgo } from '@/utils/helpers';
import { BRAND } from '@/utils/constants';

interface FloatingPanelProps {
  report: ReputationReport | null;
  open: boolean;
  onClose: () => void;
  onRefresh?: () => void;
}

export function FloatingPanel({ report, open, onClose, onRefresh }: FloatingPanelProps) {
  return (
    <AnimatePresence>
      {open && report ? (
        <motion.aside
          key="panel"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 30 }}
          className="fixed top-0 right-0 z-[2147483646] h-full w-[380px] max-w-[100vw] card rounded-none border-l border-white/10 p-5 overflow-y-auto"
          role="dialog"
          aria-label="Wallet reputation details"
        >
          <Header verdict={report.verdict} onClose={onClose} />
          <Identity report={report} />
          <Reason report={report} />
          <Flags report={report} />
          <Recommendation report={report} />
          <Footer report={report} onRefresh={onRefresh} />
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

function Header({ verdict, onClose }: { verdict: ReputationReport['verdict']; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <VerdictIcon verdict={verdict} size={18} className="text-white/90" />
        <h2 className="text-base font-semibold tracking-tight">Wallet Reputation</h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 rounded-lg hover:bg-white/10 text-white/70"
        aria-label="Close panel"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function Identity({ report }: { report: ReputationReport }) {
  const copy = (): void => {
    void navigator.clipboard.writeText(report.address);
  };
  return (
    <div className="card p-3 mb-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] uppercase text-white/50 tracking-wider">
            {report.ens ? 'ENS' : 'Address'}
          </div>
          <div className="font-mono text-sm">{report.ens ?? shortenAddress(report.address, 8, 6)}</div>
          {report.ens ? (
            <div className="font-mono text-[11px] text-white/50 mt-0.5">{shortenAddress(report.address, 8, 6)}</div>
          ) : null}
        </div>
        <VerdictPill verdict={report.verdict} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/60">
        <span>
          Chain: <span className="text-white/90 font-medium">{getChainLabel(report.chain, report.chainId)}</span>
        </span>
        <span>Type: <span className="text-white/90 font-medium uppercase">{report.contractType}</span></span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 hover:text-white"
          aria-label="Copy address"
        >
          <Copy size={11} /> Copy
        </button>
      </div>
    </div>
  );
}

function Reason({ report }: { report: ReputationReport }) {
  return (
    <div className="card p-3 mb-3">
      <div className="text-[11px] uppercase text-white/50 tracking-wider mb-1">Reason</div>
      <div className="text-sm text-white/90">{report.reason}</div>
      <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${
            report.verdict === 'risk'
              ? 'bg-danger'
              : report.verdict === 'caution'
                ? 'bg-amber'
                : 'bg-emerald'
          }`}
          style={{ width: `${report.riskScore}%` }}
        />
      </div>
      <div className="mt-1 text-[11px] text-white/60">
        Risk score: <span className="font-semibold text-white/90">{report.riskScore}/100</span>
      </div>
    </div>
  );
}

function Flags({ report }: { report: ReputationReport }) {
  if (report.flags.length === 0) {
    return (
      <div className="card p-3 mb-3 text-sm text-white/70">No security flags raised.</div>
    );
  }
  return (
    <div className="card p-3 mb-3">
      <div className="text-[11px] uppercase text-white/50 tracking-wider mb-2">Security Flags</div>
      <ul className="space-y-2">
        {report.flags.map((f) => (
          <li key={f.id} className="flex items-start gap-2">
            <span
              className={`mt-1 inline-block h-2 w-2 rounded-full ${
                f.severity === 'high'
                  ? 'bg-danger'
                  : f.severity === 'medium'
                    ? 'bg-amber'
                    : 'bg-emerald'
              }`}
              aria-hidden
            />
            <div>
              <div className="text-sm font-medium text-white/90">{f.label}</div>
              <div className="text-[12px] text-white/60">{f.description}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Recommendation({ report }: { report: ReputationReport }) {
  return (
    <div
      className={`card p-3 mb-3 border ${
        report.verdict === 'risk'
          ? 'border-danger/40 shadow-glow-danger'
          : report.verdict === 'caution'
            ? 'border-amber/30'
            : 'border-emerald/30'
      }`}
    >
      <div className="text-[11px] uppercase text-white/50 tracking-wider mb-1">Recommendation</div>
      <div className="text-sm text-white/90">{report.recommendation}</div>
    </div>
  );
}

function Footer({
  report,
  onRefresh,
}: {
  report: ReputationReport;
  onRefresh?: () => void;
}) {
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between gap-2">
        <a
          href={getExplorerUrl(report.address, report.chain, report.chainId)}
          target="_blank"
          rel="noreferrer noopener"
          className="btn-ghost text-xs"
        >
          <ExternalLink size={12} /> {getExplorerLabel(report.chain, report.chainId)}
        </a>
        <button
          type="button"
          onClick={onRefresh}
          className="btn-ghost text-xs"
          aria-label="Refresh"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>
      <div className="mt-3 text-[11px] text-white/40 text-center">
        Last checked {timeAgo(report.lastChecked)} · Source: GoPlus Security
      </div>
      <div className="mt-1 text-[11px] text-white/40 text-center">
        Powered by{' '}
        <a
          className="text-emerald hover:underline"
          href={BRAND.website}
          target="_blank"
          rel="noreferrer noopener"
        >
          Blocsys Web3 Security
        </a>
      </div>
    </div>
  );
}
