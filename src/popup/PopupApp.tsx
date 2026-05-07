import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity, Power, Search, ShieldCheck, ShieldAlert, AlertTriangle, Trash2, RefreshCw, ExternalLink,
} from 'lucide-react';
import { useExtensionStore } from '@/store/useExtensionStore';
import { useTheme } from '@/hooks/useTheme';
import { StatCard } from '@/components/StatCard';
import { VerdictPill } from '@/components/VerdictPill';
import { Toggle } from '@/components/Toggle';
import { BRAND } from '@/utils/constants';
import {
  getExplorerLabel,
  getExplorerUrl,
  getChainLabel,
  shortenAddress,
  timeAgo,
  normalizeAddress,
  isEnsName,
} from '@/utils/helpers';
import { sendMessage } from '@/services/messaging';
import type { ReputationReport, WalletAddress } from '@/types';

export function PopupApp() {
  const { settings, stats, hydrate, toggleEnabled, refresh, clearCache, saveSettings } = useExtensionStore();
  useTheme(settings.theme);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const [query, setQuery] = useState('');
  const [lookup, setLookup] = useState<ReputationReport | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const safeRatio = useMemo(() => {
    const decided = stats.safe + stats.caution + stats.risk;
    if (decided === 0) return 0;
    return Math.round((stats.safe / decided) * 100);
  }, [stats]);

  const onLookup = async (): Promise<void> => {
    setLookupLoading(true);
    setLookupError(null);
    setLookup(null);
    const trimmed = query.trim();
    let target: WalletAddress | null = normalizeAddress(trimmed);
    if (!target && isEnsName(trimmed)) {
      const r = await sendMessage<ReputationReport>({ type: 'CHECK_ADDRESS', address: '0x0000000000000000000000000000000000000000', ens: trimmed });
      // fallback handled by background ENS resolver via context check
      const c = await sendMessage<ReputationReport>({ type: 'CONTEXT_CHECK', address: '0x0000000000000000000000000000000000000000' });
      if (c.ok) target = c.data.address;
      if (!r.ok) setLookupError(r.error);
    }
    if (!target) {
      setLookupError('Invalid wallet address or ENS name');
      setLookupLoading(false);
      return;
    }
    const res = await sendMessage<ReputationReport>({ type: 'GET_REPORT', address: target });
    if (res.ok) setLookup(res.data);
    else setLookupError(res.error);
    setLookupLoading(false);
    void refresh();
  };

  return (
    <div className={`font-sans text-white bg-charcoal-950 min-h-[520px] p-4 ${settings.theme === 'light' ? 'theme-light-mode' : ''}`}>
      <Header
        theme={settings.theme}
        onToggleTheme={() => void saveSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
      />

      <Lookup
        query={query}
        onChange={setQuery}
        onSubmit={onLookup}
        loading={lookupLoading}
        report={lookup}
        error={lookupError}
      />

      <section className="grid grid-cols-2 gap-2 mb-3">
        <StatCard label="Scanned" value={stats.totalScanned} Icon={Activity} />
        <StatCard label="Safe %" value={`${safeRatio}%`} Icon={ShieldCheck} tone="safe" />
        <StatCard label="Caution" value={stats.caution} Icon={AlertTriangle} tone="caution" />
        <StatCard label="High Risk" value={stats.risk} Icon={ShieldAlert} tone="risk" />
      </section>

      <Controls
        enabled={settings.enabled}
        onToggle={(v) => void toggleEnabled(v)}
        onRefresh={() => void refresh()}
        onClear={() => void clearCache()}
      />

      <RecentScans recent={stats.recent} />

      <Footer />
    </div>
  );
}

function Header({
  theme,
  onToggleTheme,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between mb-3"
    >
      <div>
        <div className="flex items-center gap-2">
          <img
            src={chrome.runtime.getURL('src/assets/icons/extension-logo.png')}
            alt="Wallet Reputation logo"
            className="h-8 w-8 rounded-lg object-contain bg-white/5 p-0.5 border border-[#3a59d5]/40"
          />
          <div>
            <h1 className="text-sm font-semibold leading-none">{BRAND.shortName}</h1>
            <p className="text-[11px] text-white/55 leading-tight mt-0.5">{BRAND.tagline}</p>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onToggleTheme}
        className="inline-flex items-center gap-2 rounded-xl border border-[#3a59d5]/40 bg-white/5 px-2 py-1.5 text-[11px] text-white/85 hover:bg-[#3a59d5]/15"
        aria-label="Toggle theme"
      >
        <span className="text-[11px] font-medium min-w-[34px]">{theme === 'dark' ? 'Dark' : 'Light'}</span>
        <span
          className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-200 ${
            theme === 'dark'
              ? 'bg-[#3a59d5] border-[#3a59d5]/70 shadow-glow-emerald'
              : 'bg-white border-[#3a59d5]/35'
          }`}
        >
          <span
            className={`absolute left-0.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full transition-transform duration-200 ${
              theme === 'dark'
                ? 'translate-x-5 bg-white'
                : 'translate-x-0 bg-[#3a59d5]'
            }`}
          />
        </span>
      </button>
    </motion.header>
  );
}

function Lookup({
  query, onChange, onSubmit, loading, report, error,
}: {
  query: string;
  onChange: (q: string) => void;
  onSubmit: () => void | Promise<void>;
  loading: boolean;
  report: ReputationReport | null;
  error: string | null;
}) {
  return (
    <section className="card p-3 mb-3">
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5">
          <Search size={14} className="text-white/50" />
          <input
            value={query}
            onChange={(e) => onChange(e.target.value)}
            placeholder="0x… or vitalik.eth"
            className="bg-transparent outline-none text-sm w-full placeholder:text-white/35 font-mono"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onSubmit();
            }}
          />
        </div>
        <button
          type="button"
          className="btn-primary text-xs"
          onClick={() => void onSubmit()}
          disabled={loading}
        >
          {loading ? 'Checking…' : 'Check'}
        </button>
      </div>
      {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
      {report ? (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 rounded-xl bg-white/[0.03] border border-white/10 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs text-white/85">
                {report.ens ?? shortenAddress(report.address)}
              </div>
              <div className="mt-1 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/70">
                {getChainLabel(report.chain, report.chainId)}
              </div>
            </div>
            <VerdictPill verdict={report.verdict} />
          </div>
          <p className="text-xs text-white/65 mt-1">{report.reason}</p>
          <div className="flex items-center justify-between mt-2 text-[11px] text-white/45">
            <span>Risk score <span className="text-white/85 font-semibold">{report.riskScore}</span></span>
            <a
              href={getExplorerUrl(report.address, report.chain, report.chainId)}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 hover:text-emerald"
            >
              <ExternalLink size={11} /> {getExplorerLabel(report.chain, report.chainId)}
            </a>
          </div>
        </motion.div>
      ) : null}
    </section>
  );
}

function Controls({
  enabled, onToggle, onRefresh, onClear,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  onRefresh: () => void;
  onClear: () => void;
}) {
  return (
    <section className="card p-3 mb-3">
      <Toggle
        checked={enabled}
        onChange={onToggle}
        label="Auto-detect & badge addresses"
        description="Inject inline trust badges on every page you visit."
        id="warb-enabled-toggle"
      />
      <div className="grid grid-cols-2 gap-2 mt-2">
        <button type="button" className="btn-ghost text-xs h-10 whitespace-nowrap" onClick={onRefresh}>
          <RefreshCw size={12} /> Refresh
        </button>
        <button type="button" className="btn-ghost text-xs h-10 whitespace-nowrap" onClick={onClear}>
          <Trash2 size={12} /> Clear Cache
        </button>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-white/55">
        <Power size={11} className={enabled ? 'text-emerald' : 'text-white/40'} />
        Status: <span className={enabled ? 'text-emerald font-medium' : 'text-white/70 font-medium'}>{enabled ? 'Active' : 'Paused'}</span>
      </div>
    </section>
  );
}

function RecentScans({ recent }: { recent: ReturnType<typeof useExtensionStore.getState>['stats']['recent'] }) {
  if (!recent || recent.length === 0) {
    return (
      <section className="card p-4 mb-3 text-center">
        <p className="text-sm text-white/70">No scans yet.</p>
        <p className="text-[11px] text-white/45 mt-1">
          Visit any page with a wallet address — badges appear automatically.
        </p>
      </section>
    );
  }
  return (
    <section className="card p-3 mb-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs uppercase tracking-wider text-white/55">Recent scans</h3>
        <span className="text-[11px] text-white/45">{recent.length}</span>
      </div>
      <ul className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
        {recent.slice(0, 12).map((r) => (
          <li
            key={`${r.address}-${r.timestamp}`}
            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5"
          >
            <div className="min-w-0">
              <div className="font-mono text-[12px] text-white/85 truncate">
                {r.ens ?? shortenAddress(r.address)}
              </div>
              <div className="text-[10px] text-white/45">{timeAgo(r.timestamp)}</div>
            </div>
            <VerdictPill verdict={r.verdict} className="text-[10px]" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Footer() {
  return (
    <footer className="text-center pt-2 mt-2 border-t border-white/5">
      <p className="text-[11px] text-white/55">
        Built by{' '}
        <a
          className="text-emerald hover:underline font-medium"
          href={BRAND.website}
          target="_blank"
          rel="noreferrer noopener"
        >
          {BRAND.developer}
        </a>
      </p>
      <p className="text-[10px] text-white/35 mt-0.5">
        <a className="hover:underline" href={BRAND.productPage} target="_blank" rel="noreferrer noopener">
          Product page
        </a>
        {' · '}
        <a className="hover:underline" href={BRAND.privacy} target="_blank" rel="noreferrer noopener">
          Privacy
        </a>
        {' · '}
        <a className="hover:underline" href={BRAND.support} target="_blank" rel="noreferrer noopener">
          Support
        </a>
      </p>
    </footer>
  );
}
