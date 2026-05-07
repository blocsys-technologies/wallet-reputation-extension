import { useEffect, useState, useCallback } from 'react';
import type { EthereumAddress, ReputationReport } from '@/types';
import { sendMessage } from '@/services/messaging';
import { normalizeAddress } from '@/utils/helpers';

interface UseReputationResult {
  report: ReputationReport | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * React hook to fetch a wallet reputation report via the background worker.
 * The hook never throws — failures surface through the `error` field.
 */
export function useReputation(rawAddress: string | undefined): UseReputationResult {
  const [report, setReport] = useState<ReputationReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async (): Promise<void> => {
    const address = rawAddress ? normalizeAddress(rawAddress) : null;
    if (!address) {
      setError('Invalid Ethereum address');
      setReport(null);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await sendMessage<ReputationReport>({ type: 'GET_REPORT', address });
    if (res.ok) {
      setReport(res.data);
      setError(null);
    } else {
      setReport(null);
      setError(res.error);
    }
    setLoading(false);
  }, [rawAddress]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const refetch = useCallback(async (): Promise<void> => {
    await fetchReport();
  }, [fetchReport]);

  return { report, loading, error, refetch };
}

export type { EthereumAddress };
