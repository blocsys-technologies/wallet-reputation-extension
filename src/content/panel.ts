import type { ReputationReport } from '@/types';
import { createEl, clearChildren } from '@/utils/sanitize';
import { getChainLabel, getExplorerLabel, getExplorerUrl, shortenAddress, timeAgo } from '@/utils/helpers';
import { BRAND, PANEL_CLASS } from '@/utils/constants';

interface PanelRefs {
  overlay: HTMLDivElement;
  panel: HTMLDivElement;
}

let refs: PanelRefs | null = null;

function ensurePanel(): PanelRefs {
  if (refs) return refs;
  const overlay = createEl('div', { className: 'warb-panel-overlay', attrs: { 'data-open': 'false' } });
  overlay.addEventListener('click', closePanel);
  const panel = createEl('div', { className: PANEL_CLASS, attrs: { 'data-open': 'false', role: 'dialog', 'aria-label': 'Wallet reputation details' } });
  // Stop click bubbling so overlay click doesn't accidentally close while interacting.
  panel.addEventListener('click', (e) => e.stopPropagation());
  document.documentElement.appendChild(overlay);
  document.documentElement.appendChild(panel);
  refs = { overlay, panel };
  return refs;
}

export function closePanel(): void {
  if (!refs) return;
  refs.overlay.setAttribute('data-open', 'false');
  refs.panel.setAttribute('data-open', 'false');
}

export function renderPanel(report: ReputationReport): void {
  const { overlay, panel } = ensurePanel();
  clearChildren(panel);

  const closeBtn = createEl('button', {
    className: 'warb-panel__close',
    text: '×',
    attrs: { type: 'button', 'aria-label': 'Close panel' },
  });
  closeBtn.addEventListener('click', closePanel);
  panel.appendChild(closeBtn);

  panel.appendChild(createEl('h2', { text: 'Wallet Reputation' }));

  // Identity card
  const identity = createEl('div', { className: 'warb-panel__card' });
  identity.appendChild(createEl('div', {
    className: 'warb-panel__label',
    text: report.ens ? 'ENS' : 'Address',
  }));
  identity.appendChild(createEl('div', {
    className: 'warb-panel__address',
    text: report.ens ?? shortenAddress(report.address, 8, 6),
  }));
  if (report.ens) {
    const sub = createEl('div', {
      className: 'warb-panel__address',
      text: shortenAddress(report.address, 8, 6),
    });
    sub.style.opacity = '0.6';
    sub.style.fontSize = '11px';
    identity.appendChild(sub);
  }

  const verdictRow = createEl('div', { className: 'warb-panel__label' });
  verdictRow.style.marginTop = '10px';
  verdictRow.textContent = `${report.verdict.toUpperCase()} · ${report.contractType.toUpperCase()}`;
  identity.appendChild(verdictRow);
  const chainRow = createEl('div', { className: 'warb-panel__label' });
  chainRow.style.marginTop = '4px';
  chainRow.textContent = `Chain: ${getChainLabel(report.chain, report.chainId)}`;
  identity.appendChild(chainRow);
  panel.appendChild(identity);

  // Reason + risk bar
  const reasonCard = createEl('div', { className: 'warb-panel__card' });
  reasonCard.appendChild(createEl('div', { className: 'warb-panel__label', text: 'Reason' }));
  reasonCard.appendChild(createEl('div', { text: report.reason }));
  const bar = createEl('div', { className: 'warb-panel__bar' });
  const fill = createEl('div', {
    className: `warb-panel__bar-fill warb-panel__bar-fill--${report.verdict === 'unknown' ? 'caution' : report.verdict}`,
  });
  fill.style.width = `${report.riskScore}%`;
  bar.appendChild(fill);
  reasonCard.appendChild(bar);
  const score = createEl('div', { className: 'warb-panel__label' });
  score.style.marginTop = '6px';
  score.textContent = `Risk score ${report.riskScore}/100`;
  reasonCard.appendChild(score);
  panel.appendChild(reasonCard);

  // Flags
  const flagsCard = createEl('div', { className: 'warb-panel__card' });
  flagsCard.appendChild(createEl('div', { className: 'warb-panel__label', text: 'Security Flags' }));
  if (report.flags.length === 0) {
    flagsCard.appendChild(createEl('div', { text: 'No security flags raised.' }));
  } else {
    for (const f of report.flags) {
      const row = createEl('div', { className: 'warb-panel__flag' });
      const dot = createEl('span', { className: 'warb-panel__flag-dot' });
      dot.style.background =
        f.severity === 'high' ? '#ef4444' : f.severity === 'medium' ? '#f59e0b' : '#10b981';
      row.appendChild(dot);
      const txt = createEl('div');
      txt.appendChild(createEl('div', { className: 'warb-panel__flag-label', text: f.label }));
      txt.appendChild(createEl('div', { className: 'warb-panel__flag-desc', text: f.description }));
      row.appendChild(txt);
      flagsCard.appendChild(row);
    }
  }
  panel.appendChild(flagsCard);

  // Recommendation
  const recCard = createEl('div', { className: 'warb-panel__card' });
  recCard.appendChild(createEl('div', { className: 'warb-panel__label', text: 'Recommendation' }));
  recCard.appendChild(createEl('div', { text: report.recommendation }));
  panel.appendChild(recCard);

  // Buttons
  const btnRow = createEl('div', { className: 'warb-panel__btn-row' });
  const explorerBtn = createEl('a', {
    className: 'warb-panel__btn',
    text: `Open in ${getExplorerLabel(report.chain, report.chainId)}`,
    attrs: {
      href: getExplorerUrl(report.address, report.chain, report.chainId),
      target: '_blank',
      rel: 'noreferrer noopener',
    },
  });
  btnRow.appendChild(explorerBtn);
  const closeAllBtn = createEl('button', {
    className: 'warb-panel__btn',
    text: 'Close',
    attrs: { type: 'button' },
  });
  closeAllBtn.addEventListener('click', closePanel);
  btnRow.appendChild(closeAllBtn);
  panel.appendChild(btnRow);

  // Footer
  const footer = createEl('div', { className: 'warb-panel__footer' });
  const sourceLabel =
    report.source === 'goplus'
      ? 'GoPlus Security + on-chain RPC + OFAC'
      : report.chain === 'bitcoin'
        ? 'Blockstream API + OFAC'
        : report.chain === 'solana'
          ? 'Solana RPC + OFAC'
          : 'Public Ethereum RPC + OFAC';
  footer.appendChild(
    document.createTextNode(`Last checked ${timeAgo(report.lastChecked)} · Sources: ${sourceLabel}`),
  );
  const credit = createEl('div');
  credit.appendChild(document.createTextNode('Powered by '));
  credit.appendChild(
    createEl('a', { text: 'Blocsys Web3 Security', attrs: { href: BRAND.website, target: '_blank', rel: 'noreferrer noopener' } }),
  );
  footer.appendChild(credit);
  panel.appendChild(footer);

  overlay.setAttribute('data-open', 'true');
  panel.setAttribute('data-open', 'true');
}
