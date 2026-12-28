export const MS_LIVE_CONFIG = {
  refreshMs: 60000,
  fallbackCryptoUsd: {
    USDT: 1.0, USDC: 1.0, BTC: 96000, ETH: 3400,
    TON: 5.6, SOL: 210, BNB: 710, TRX: 0.26
  },
  fallbackFxFromUsd: {
    USD: 1, UZS: 12900, RUB: 102, KZT: 515, BYN: 3.3,
    KGS: 87, TJS: 10.9, AMD: 396, AZN: 1.7, MDL: 18.1
  },
  coinIds: {
    USDT: 'tether', USDC: 'usd-coin', BTC: 'bitcoin', ETH: 'ethereum',
    TON: 'the-open-network', SOL: 'solana', BNB: 'binancecoin', TRX: 'tron'
  }
};

export async function fetchLiveRates() {
  const result = {
    cryptoUsd: { ...MS_LIVE_CONFIG.fallbackCryptoUsd },
    fxFromUsd: { ...MS_LIVE_CONFIG.fallbackFxFromUsd },
    updatedAt: null,
    source: 'fallback'
  };

  try {
    const ids = Object.values(MS_LIVE_CONFIG.coinIds).join(',');
    const [cryptoRes, fxRes] = await Promise.allSettled([
      fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`, { cache: 'no-store' }),
      fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' })
    ]);

    let liveUsed = false;
    if (cryptoRes.status === 'fulfilled' && cryptoRes.value.ok) {
      const data = await cryptoRes.value.json();
      for (const [sym, cgId] of Object.entries(MS_LIVE_CONFIG.coinIds)) {
        if (data[cgId] && typeof data[cgId].usd === 'number') {
          result.cryptoUsd[sym] = data[cgId].usd;
          liveUsed = true;
        }
      }
    }
    if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fxData = await fxRes.value.json();
      if (fxData && fxData.rates) {
        for (const code of Object.keys(result.fxFromUsd)) {
          if (typeof fxData.rates[code] === 'number') {
            result.fxFromUsd[code] = fxData.rates[code];
            liveUsed = true;
          }
        }
      }
    }
    if (liveUsed) {
      result.updatedAt = new Date().toISOString();
      result.source = 'live';
      localStorage.setItem('ms_wallet_live_rates_v1', JSON.stringify(result));
    }
  } catch (_) {
    const cached = localStorage.getItem('ms_wallet_live_rates_v1');
    if (cached) return JSON.parse(cached);
  }
  return result;
}
