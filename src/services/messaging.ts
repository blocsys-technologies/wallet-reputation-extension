import type { RuntimeMessage, RuntimeResponse } from '@/types';
import { errorMessage, isExtensionContext } from '@/utils/helpers';

/**
 * Strongly-typed wrapper around chrome.runtime.sendMessage.
 * Resolves with `{ ok: true, data }` or `{ ok: false, error }` — never throws.
 */
export async function sendMessage<T = unknown>(
  msg: RuntimeMessage,
): Promise<RuntimeResponse<T>> {
  if (!isExtensionContext()) {
    return { ok: false, error: 'Not in extension context' };
  }
  try {
    const res = await chrome.runtime.sendMessage(msg);
    if (res && typeof res === 'object' && 'ok' in res) {
      return res as RuntimeResponse<T>;
    }
    return { ok: false, error: 'Invalid response from background' };
  } catch (e) {
    return { ok: false, error: errorMessage(e) };
  }
}

export type MessageHandler = (
  msg: RuntimeMessage,
  sender: chrome.runtime.MessageSender,
) => Promise<RuntimeResponse<unknown>>;

/**
 * Register a typed listener that always returns a structured response.
 * Returns the unsubscribe function.
 */
export function onMessage(handler: MessageHandler): () => void {
  const listener = (
    msg: unknown,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: RuntimeResponse<unknown>) => void,
  ): boolean => {
    if (!msg || typeof msg !== 'object' || !('type' in msg)) {
      sendResponse({ ok: false, error: 'Bad message shape' });
      return false;
    }
    handler(msg as RuntimeMessage, sender)
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: errorMessage(e) }));
    return true; // keep the channel open for async response
  };
  chrome.runtime.onMessage.addListener(listener);
  return () => chrome.runtime.onMessage.removeListener(listener);
}
