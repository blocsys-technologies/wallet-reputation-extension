/**
 * XSS-safe DOM utilities.
 *
 * - We never use innerHTML / outerHTML / insertAdjacentHTML with strings sourced
 *   from user pages or third-party APIs.
 * - Text content is always written via textContent.
 * - Attributes are always written via setAttribute on a freshly created element.
 * - No eval / Function / inline JS used anywhere.
 */

export function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: {
    className?: string;
    text?: string;
    attrs?: Record<string, string>;
    style?: Partial<CSSStyleDeclaration>;
  } = {},
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (options.className) el.className = options.className;
  if (options.text != null) el.textContent = options.text;
  if (options.attrs) {
    for (const [k, v] of Object.entries(options.attrs)) {
      if (k.startsWith('on')) continue; // never accept event-handler attrs from data
      if (k === 'href' && !isSafeUrl(v)) continue;
      el.setAttribute(k, v);
    }
  }
  if (options.style) {
    Object.assign(el.style, options.style);
  }
  return el;
}

/** Reject javascript:, data:, vbscript: URLs. Allow http(s), mailto, relative. */
export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:')) return false;
  if (trimmed.startsWith('data:')) return false;
  if (trimmed.startsWith('vbscript:')) return false;
  return true;
}

export function clearChildren(node: Node): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}
