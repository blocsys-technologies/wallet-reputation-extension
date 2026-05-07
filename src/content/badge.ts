import type { ReputationReport, Verdict, ExtensionSettings } from '@/types';
import { createEl, clearChildren } from '@/utils/sanitize';
import { getChainLabel, shortenAddress, timeAgo } from '@/utils/helpers';
import { BADGE_CLASS, BADGE_HOST_CLASS, BRAND, TOOLTIP_CLASS } from '@/utils/constants';

const VERDICT_LABEL: Record<Verdict, string> = {
  safe: 'SAFE',
  caution: 'CAUTION',
  risk: 'HIGH RISK',
  unknown: '—',
};

let tooltipEl: HTMLDivElement | null = null;

function ensureTooltip(): HTMLDivElement {
  if (tooltipEl) return tooltipEl;
  tooltipEl = createEl('div', { className: TOOLTIP_CLASS });
  tooltipEl.setAttribute('role', 'tooltip');
  tooltipEl.setAttribute('data-visible', 'false');
  document.documentElement.appendChild(tooltipEl);
  return tooltipEl;
}

function placeTooltip(target: HTMLElement, position: ExtensionSettings['tooltipPosition']): void {
  const tooltip = ensureTooltip();
  const rect = target.getBoundingClientRect();
  const ttRect = tooltip.getBoundingClientRect();
  const margin = 8;
  let top = rect.bottom + margin;
  let left = rect.left + rect.width / 2 - ttRect.width / 2;
  if (position === 'top') top = rect.top - ttRect.height - margin;
  if (position === 'left') {
    top = rect.top + rect.height / 2 - ttRect.height / 2;
    left = rect.left - ttRect.width - margin;
  }
  if (position === 'right') {
    top = rect.top + rect.height / 2 - ttRect.height / 2;
    left = rect.right + margin;
  }
  if (position === 'auto' && top + ttRect.height > window.innerHeight - 12) {
    top = rect.top - ttRect.height - margin;
  }
  left = Math.max(8, Math.min(left, window.innerWidth - ttRect.width - 8));
  top = Math.max(8, Math.min(top, window.innerHeight - ttRect.height - 8));
  tooltip.style.top = `${top}px`;
  tooltip.style.left = `${left}px`;
}

function renderTooltipContents(report: ReputationReport): void {
  const tooltip = ensureTooltip();
  clearChildren(tooltip);

  const title = createEl('div', { className: 'warb-tooltip__title' });
  const dot = createEl('span', { className: 'warb-badge__dot' });
  dot.style.background = verdictColor(report.verdict);
  title.appendChild(dot);
  title.appendChild(document.createTextNode(`${VERDICT_LABEL[report.verdict]} · Risk ${report.riskScore}/100`));
  tooltip.appendChild(title);

  const addrRow = createEl('div', { className: 'warb-tooltip__row' });
  addrRow.appendChild(document.createTextNode('Address'));
  const addrVal = createEl('strong', { text: report.ens ?? shortenAddress(report.address) });
  addrRow.appendChild(addrVal);
  tooltip.appendChild(addrRow);

  const chainRow = createEl('div', { className: 'warb-tooltip__row' });
  chainRow.appendChild(document.createTextNode('Chain'));
  chainRow.appendChild(
    createEl('strong', { text: getChainLabel(report.chain, report.chainId) }),
  );
  tooltip.appendChild(chainRow);

  const typeRow = createEl('div', { className: 'warb-tooltip__row' });
  typeRow.appendChild(document.createTextNode('Type'));
  typeRow.appendChild(createEl('strong', { text: report.contractType.toUpperCase() }));
  tooltip.appendChild(typeRow);

  const honeyRow = createEl('div', { className: 'warb-tooltip__row' });
  honeyRow.appendChild(document.createTextNode('Honeypot'));
  honeyRow.appendChild(createEl('strong', { text: report.honeypot ? 'Yes' : 'No' }));
  tooltip.appendChild(honeyRow);

  const phishRow = createEl('div', { className: 'warb-tooltip__row' });
  phishRow.appendChild(document.createTextNode('Phishing'));
  phishRow.appendChild(createEl('strong', { text: report.phishing ? 'Detected' : 'Clean' }));
  tooltip.appendChild(phishRow);

  const reason = createEl('div', { className: 'warb-tooltip__reason', text: report.reason });
  tooltip.appendChild(reason);

  if (report.flags.length > 0) {
    const flags = createEl('div', { className: 'warb-tooltip__flags' });
    for (const f of report.flags.slice(0, 6)) {
      flags.appendChild(createEl('span', { className: 'warb-tooltip__flag', text: f.label }));
    }
    tooltip.appendChild(flags);
  }

  const checkedRow = createEl('div', { className: 'warb-tooltip__row' });
  checkedRow.appendChild(document.createTextNode('Last checked'));
  checkedRow.appendChild(createEl('strong', { text: timeAgo(report.lastChecked) }));
  tooltip.appendChild(checkedRow);

  const footer = createEl('div', { className: 'warb-tooltip__footer' });
  footer.appendChild(document.createTextNode('Powered by '));
  footer.appendChild(
    createEl('a', { text: BRAND.developer, attrs: { href: BRAND.website, target: '_blank', rel: 'noreferrer noopener' } }),
  );
  tooltip.appendChild(footer);
}

function verdictColor(v: Verdict): string {
  switch (v) {
    case 'safe': return '#10b981';
    case 'caution': return '#f59e0b';
    case 'risk': return '#ef4444';
    default: return '#94a3b8';
  }
}

export interface BadgeHandlers {
  onClick: (address: string) => void;
}

/**
 * Render a loading placeholder badge wrapped around `target`.
 * Returns the host element so the caller can replace it later.
 */
export function injectLoadingBadge(
  target: Text | HTMLElement,
  address: string,
  size: ExtensionSettings['badgeSize'],
): HTMLElement | null {
  const host = createEl('span', { className: BADGE_HOST_CLASS });
  host.dataset.warbAddress = address;

  const badge = createEl('span', {
    className: `${BADGE_CLASS} ${BADGE_CLASS}--loading ${BADGE_CLASS}--${size}`,
    text: '…',
    attrs: { 'aria-label': 'Loading wallet reputation' },
  });
  host.appendChild(badge);

  // Insert host *after* the target node.
  if (target instanceof Text) {
    const parent = target.parentNode;
    if (!parent) return null;
    if (target.nextSibling) parent.insertBefore(host, target.nextSibling);
    else parent.appendChild(host);
  } else {
    target.insertAdjacentElement('afterend', host);
  }
  return host;
}

export function updateBadge(
  host: HTMLElement,
  report: ReputationReport,
  settings: ExtensionSettings,
  handlers: BadgeHandlers,
): void {
  clearChildren(host);
  const cls = `${BADGE_CLASS} ${BADGE_CLASS}--${report.verdict} ${BADGE_CLASS}--${settings.badgeSize}`;
  const badge = createEl('span', {
    className: cls,
    attrs: {
      role: 'button',
      tabindex: '0',
      'aria-label': `Wallet reputation: ${VERDICT_LABEL[report.verdict]}. Click for details.`,
    },
  });
  badge.appendChild(createEl('span', { className: 'warb-badge__dot' }));
  badge.appendChild(document.createTextNode(VERDICT_LABEL[report.verdict]));

  const showTooltip = (): void => {
    renderTooltipContents(report);
    const tooltip = ensureTooltip();
    tooltip.setAttribute('data-visible', 'true');
    placeTooltip(badge, settings.tooltipPosition);
  };
  const hideTooltip = (): void => {
    if (tooltipEl) tooltipEl.setAttribute('data-visible', 'false');
  };

  badge.addEventListener('mouseenter', showTooltip);
  badge.addEventListener('mouseleave', hideTooltip);
  badge.addEventListener('focus', showTooltip);
  badge.addEventListener('blur', hideTooltip);
  badge.addEventListener('click', (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    hideTooltip();
    handlers.onClick(report.address);
  });
  badge.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handlers.onClick(report.address);
    }
  });

  host.appendChild(badge);
}

export function removeAllBadges(): void {
  document.querySelectorAll(`.${BADGE_HOST_CLASS}`).forEach((n) => n.remove());
  if (tooltipEl) {
    tooltipEl.remove();
    tooltipEl = null;
  }
}
