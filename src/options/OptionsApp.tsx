import { useEffect, useState } from 'react';
import { Shield, Trash2 } from 'lucide-react';
import { Toggle } from '@/components/Toggle';
import { useExtensionStore } from '@/store/useExtensionStore';
import { useTheme } from '@/hooks/useTheme';
import { BRAND } from '@/utils/constants';

export function OptionsApp() {
  const { settings, hydrate, saveSettings, clearCache } = useExtensionStore();
  useTheme(settings.theme);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const flash = (): void => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-white py-10 px-6">
      <div className="max-w-3xl mx-auto">
        <Header />
        <SettingsTab
          settings={settings}
          onSave={async (next) => {
            await saveSettings(next);
            flash();
          }}
          onClearCache={() => void clearCache()}
          saved={saved}
        />
        <Footer />
      </div>
    </div>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <img
          src={chrome.runtime.getURL('src/assets/icons/extension-logo.png')}
          alt="Wallet Reputation logo"
          className="h-10 w-10 rounded-xl object-contain bg-white/5 p-1 border border-[#3a59d5]/40"
        />
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
          <p className="text-xs text-white/55">{BRAND.shortName}</p>
        </div>
      </div>
      <a
        href={BRAND.productPage}
        target="_blank"
        rel="noreferrer noopener"
        className="btn-ghost text-xs"
      >
        Product page
      </a>
    </header>
  );
}

interface SettingsTabProps {
  settings: ReturnType<typeof useExtensionStore.getState>['settings'];
  onSave: (next: Partial<SettingsTabProps['settings']>) => Promise<void>;
  onClearCache: () => void;
  saved: boolean;
}

function SettingsTab({ settings, onSave, onClearCache, saved }: SettingsTabProps) {
  return (
    <section className="space-y-4">
      <div className="card p-5">
        <h2 className="text-sm uppercase tracking-wider text-white/55 mb-3">Core Controls</h2>
        <Toggle
          checked={settings.enabled}
          onChange={(v) => void onSave({ enabled: v })}
          label="Enable extension"
          description="Master switch — when off, the extension does nothing."
        />
        <Toggle
          checked={settings.autoScan}
          onChange={(v) => void onSave({ autoScan: v })}
          label="Auto-scan webpages"
          description="Inject inline reputation badges on every page automatically."
        />
        <Toggle
          checked={settings.notifications}
          onChange={(v) => void onSave({ notifications: v })}
          label="High-risk notifications"
          description="Show a Chrome notification when a high-risk wallet is detected."
        />
      </div>

      <div className="card p-5">
        <h2 className="text-sm uppercase tracking-wider text-white/55 mb-3">Data</h2>
        <p className="text-xs text-white/60 mb-3">
          Reputation reports are cached locally for 24 hours. Clearing the cache forces fresh GoPlus
          lookups on the next scan.
        </p>
        <button type="button" className="btn-danger text-xs" onClick={onClearCache}>
          <Trash2 size={12} /> Clear cache &amp; stats
        </button>
      </div>

      {saved ? (
        <div className="text-xs text-emerald flex items-center gap-1">
          <Shield size={12} /> Settings saved.
        </div>
      ) : null}
    </section>
  );
}

function Footer() {
  return (
    <footer className="text-center mt-8 text-xs text-white/55">
      Powered by{' '}
      <a className="text-emerald hover:underline font-medium" href={BRAND.website} target="_blank" rel="noreferrer noopener">
        Blocsys Web3 Security
      </a>
      <span className="mx-2 text-white/20">|</span>
      <a className="hover:underline" href={BRAND.support} target="_blank" rel="noreferrer noopener">
        Support
      </a>
      <span className="mx-2 text-white/20">|</span>
      <a className="hover:underline" href={BRAND.privacy} target="_blank" rel="noreferrer noopener">
        Privacy
      </a>
    </footer>
  );
}
