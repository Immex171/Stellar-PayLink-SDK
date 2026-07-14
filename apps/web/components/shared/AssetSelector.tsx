'use client';

import { useState } from 'react';
import { USDC_ISSUER_MAINNET, USDC_ISSUER_TESTNET, isValidStellarAddress } from '@stellar-paylink/sdk';
import { STELLAR_NETWORK } from '@/lib/stellar/config';

export interface AssetSelection {
  code: string;
  issuer?: string;
  label: string;
}

const USDC_ISSUER =
  STELLAR_NETWORK === 'mainnet' ? USDC_ISSUER_MAINNET : USDC_ISSUER_TESTNET;

export const ASSETS: AssetSelection[] = [
  { code: 'XLM', label: 'XLM — Stellar Lumens' },
  {
    code: 'USDC',
    issuer: USDC_ISSUER,
    label: `USDC — USD Coin (${STELLAR_NETWORK === 'mainnet' ? 'Mainnet' : 'Testnet'})`,
  },
];

interface AssetSelectorProps {
  value: string;
  onChange: (asset: AssetSelection) => void;
}

export function AssetSelector({ value, onChange }: AssetSelectorProps) {
  const isCustomSelected = !ASSETS.some((a) => a.code === value);
  const [customCode, setCustomCode] = useState('');
  const [customIssuer, setCustomIssuer] = useState('');
  const [customError, setCustomError] = useState('');

  function selectCustom() {
    onChange({ code: customCode, issuer: customIssuer, label: `${customCode} (custom)` });
  }

  function handleCustomCodeChange(value: string) {
    setCustomCode(value);
    setCustomError('');
    if (value && customIssuer) {
      onChange({ code: value, issuer: customIssuer, label: `${value} (custom)` });
    }
  }

  function handleCustomIssuerChange(value: string) {
    setCustomIssuer(value);
    if (value && !isValidStellarAddress(value)) {
      setCustomError('Invalid issuer address.');
      return;
    }
    setCustomError('');
    if (customCode && value) {
      onChange({ code: customCode, issuer: value, label: `${customCode} (custom)` });
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {ASSETS.map((asset) => (
          <button
            key={asset.code}
            type="button"
            onClick={() => onChange(asset)}
            className={`flex flex-col items-start p-3 rounded-xl border transition-all duration-200 text-left ${
              value === asset.code
                ? 'bg-brand-primary/10 border-brand-primary/60 text-text-primary'
                : 'bg-bg-secondary border-white/10 text-text-secondary hover:border-white/20'
            }`}
          >
            <span className="font-semibold text-sm">{asset.code}</span>
            <span className="text-xs text-text-muted mt-0.5">
              {asset.code === 'XLM' ? 'Native' : STELLAR_NETWORK === 'mainnet' ? 'Mainnet' : 'Testnet'}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={selectCustom}
          className={`flex flex-col items-start p-3 rounded-xl border transition-all duration-200 text-left ${
            isCustomSelected
              ? 'bg-brand-primary/10 border-brand-primary/60 text-text-primary'
              : 'bg-bg-secondary border-white/10 text-text-secondary hover:border-white/20'
          }`}
        >
          <span className="font-semibold text-sm">Custom</span>
          <span className="text-xs text-text-muted mt-0.5">Any asset</span>
        </button>
      </div>

      {isCustomSelected && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <input
            type="text"
            className="input-field text-sm"
            placeholder="Asset code (e.g. yUSDC)"
            maxLength={12}
            value={customCode}
            onChange={(e) => handleCustomCodeChange(e.target.value.toUpperCase())}
          />
          <input
            type="text"
            className="input-field font-mono text-xs"
            placeholder="Issuer address (G...)"
            value={customIssuer}
            onChange={(e) => handleCustomIssuerChange(e.target.value)}
          />
          {customError && (
            <p className="col-span-2 text-status-danger text-xs">{customError}</p>
          )}
        </div>
      )}
    </div>
  );
}
