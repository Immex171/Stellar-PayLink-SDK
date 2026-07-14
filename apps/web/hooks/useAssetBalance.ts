'use client';

import { useState, useCallback } from 'react';
import { hasTrustline, getAssetBalance } from '@/lib/stellar/payments';
import type { Asset } from '@stellar-paylink/sdk';

export interface AssetBalanceState {
  balance: string | null;
  trustlineEstablished: boolean;
  checking: boolean;
  hasChecked: boolean;
  error: string | null;
}

const INITIAL_STATE: AssetBalanceState = {
  balance: null,
  trustlineEstablished: false,
  checking: false,
  hasChecked: false,
  error: null,
};

/**
 * Fetches an account's trustline status and balance for a given asset.
 * Used on the checkout page to warn about missing trustlines or
 * insufficient funds before the payer attempts to pay.
 */
export function useAssetBalance() {
  const [state, setState] = useState<AssetBalanceState>(INITIAL_STATE);

  const refresh = useCallback(async (publicKey: string, asset: Asset) => {
    setState((prev) => ({ ...prev, checking: true, error: null }));
    try {
      const [trustlineEstablished, balance] = await Promise.all([
        hasTrustline(publicKey, asset),
        getAssetBalance(publicKey, asset),
      ]);
      setState({ balance, trustlineEstablished, checking: false, hasChecked: true, error: null });
    } catch (err) {
      setState({
        ...INITIAL_STATE,
        hasChecked: true,
        error: err instanceof Error ? err.message : 'Failed to fetch balance.',
      });
    }
  }, []);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  return { ...state, refresh, reset };
}
