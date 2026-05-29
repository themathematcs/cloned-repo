/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SymbolInfo, Candle, Timeframe } from '../types';

// Constants for initial tickers
export const INITIAL_SYMBOLS: SymbolInfo[] = [
  {
    id: 'BTCUSD',
    name: 'BTCUSD',
    fullName: 'Bitcoin / U.S. Dollar',
    category: 'Crypto',
    basePrice: 87500,
    currentPrice: 88450.25,
    change: 950.25,
    changePercent: 1.08,
    volume: 541092,
    high: 89120.0,
    low: 86900.5,
    bid: 88448.5,
    ask: 88452.0,
    spread: 3.5,
  },
  {
    id: 'ETHUSD',
    name: 'ETHUSD',
    fullName: 'Ethereum / U.S. Dollar',
    category: 'Crypto',
    basePrice: 3250,
    currentPrice: 3192.4,
    change: -57.6,
    changePercent: -1.77,
    volume: 890250,
    high: 3290.0,
    low: 3150.0,
    bid: 3192.1,
    ask: 3192.7,
    spread: 0.6,
  },
  {
    id: 'SOLUSD',
    name: 'SOLUSD',
    fullName: 'Solana / U.S. Dollar',
    category: 'Crypto',
    basePrice: 165.5,
    currentPrice: 178.65,
    change: 13.15,
    changePercent: 7.95,
    volume: 2450112,
    high: 181.2,
    low: 162.1,
    bid: 178.6,
    ask: 178.7,
    spread: 0.1,
  },
  {
    id: 'AAPL',
    name: 'AAPL',
    fullName: 'Apple Inc.',
    category: 'Stock',
    basePrice: 182.4,
    currentPrice: 180.95,
    change: -1.45,
    changePercent: -0.79,
    volume: 1254300,
    high: 183.1,
    low: 179.8,
    bid: 180.9,
    ask: 181.0,
    spread: 0.1,
  },
  {
    id: 'TSLA',
    name: 'TSLA',
    fullName: 'Tesla, Inc.',
    category: 'Stock',
    basePrice: 220.0,
    currentPrice: 228.45,
    change: 8.45,
    changePercent: 3.84,
    volume: 4509100,
    high: 231.5,
    low: 218.0,
    bid: 228.4,
    ask: 228.5,
    spread: 0.1,
  },
  {
    id: 'NVDA',
    name: 'NVDA',
    fullName: 'NVIDIA Corporation',
    category: 'Stock',
    basePrice: 850.0,
    currentPrice: 878.9,
    change: 28.9,
    changePercent: 3.4,
    volume: 6812000,
    high: 885.0,
    low: 846.1,
    bid: 878.8,
    ask: 879.0,
    spread: 0.2,
  },
  {
    id: 'EURUSD',
    name: 'EURUSD',
    fullName: 'Euro / U.S. Dollar',
    category: 'Forex',
    basePrice: 1.085,
    currentPrice: 1.08241,
    change: -0.00259,
    changePercent: -0.24,
    volume: 14500000,
    high: 1.0885,
    low: 1.0812,
    bid: 1.08238,
    ask: 1.08244,
    spread: 0.00006,
  },
  {
    id: 'USDJPY',
    name: 'USDJPY',
    fullName: 'U.S. Dollar / Japanese Yen',
    category: 'Forex',
    basePrice: 154.5,
    currentPrice: 155.12,
    change: 0.62,
    changePercent: 0.4,
    volume: 12200000,
    high: 155.6,
    low: 154.2,
    bid: 155.11,
    ask: 155.13,
    spread: 0.02,
  },
  {
    id: 'SPX',
    name: 'SPX',
    fullName: 'S&P 500 Index',
    category: 'Index',
    basePrice: 5120,
    currentPrice: 5152.8,
    change: 32.8,
    changePercent: 0.64,
    volume: 2450000,
    high: 5165.0,
    low: 5105.0,
    bid: 5152.5,
    ask: 5153.1,
    spread: 0.6,
  },
  {
    id: 'IXIC',
    name: 'IXIC',
    fullName: 'NASDAQ Composite',
    category: 'Index',
    basePrice: 16100,
    currentPrice: 16298.5,
    change: 198.5,
    changePercent: 1.23,
    volume: 3820000,
    high: 16350.0,
    low: 16050.0,
    bid: 16297.0,
    ask: 16300.0,
    spread: 3.0,
  },
];

// Seed news articles matching standard trends
export const NEWS_DATABASE = [
  {
    id: 'n1',
    symbolId: 'BTCUSD',
    title: 'Institutional Inflow to Spot Bitcoin ETFs Hits New Record High',
    source: 'CoinDesk',
    summary: 'Spot Bitcoin ETFs registered an inflow of over $1.2 billion yesterday, marking a major milestone for market structure, led by BlackRock and Fidelity products.',
    time: '2026-05-29T10:15:00Z',
    category: 'Crypto',
    sentiment: 'bullish' as const,
  },
  {
    id: 'n2',
    symbolId: 'BTCUSD',
    title: 'SEC Investigates Decentralized Token Staking Pools',
    source: 'Bloomberg',
    summary: 'The SEC is reportedly opening inquiries into decentralized token pools, causing minor structural pullbacks in global liquidity pairs.',
    time: '2026-05-29T08:30:00Z',
    category: 'Crypto',
    sentiment: 'bearish' as const,
  },
  {
    id: 'n3',
    symbolId: 'AAPL',
    title: 'Apple Unveils On-Device Generative AI Suite in iOS 20 Developer Preview',
    source: 'TechCrunch',
    summary: 'In an private briefing, Apple showcased on-device custom Gemini-powered features operating at extreme speed without remote latency, driving stock up in pre-market.',
    time: '2026-05-29T11:00:00Z',
    category: 'Stock',
    sentiment: 'bullish' as const,
  },
  {
    id: 'n4',
    symbolId: 'TSLA',
    title: 'Tesla Fully Autonomous CyberCab Set for European Public Pilot Approvals',
    source: 'Reuters',
    summary: 'Three European transportation ministries have fast-tracked pilot program licenses for Tesla Robotaxi/CyberCabs in designated smart lanes starting this autumn.',
    time: '2026-05-29T09:45:00Z',
    category: 'Stock',
    sentiment: 'bullish' as const,
  },
  {
    id: 'n5',
    symbolId: 'NVDA',
    title: 'NVIDIA Announces B300 Ultra AI Cores Built on Hyper-dense Lithography',
    source: 'Wired',
    summary: 'NVIDIA CEO Jensen Huang announced the massive-scale B300 Super-Cluster, offering a 10x throughput enhancement for LLM model-parallel training instances.',
    time: '2026-05-29T11:20:00Z',
    category: 'Stock',
    sentiment: 'bullish' as const,
  },
];

// Helper helper function to generate historical candles for any symbol
export function generateCandles(symbolId: string, timeframe: Timeframe, count: number = 120): Candle[] {
  const symbol = INITIAL_SYMBOLS.find((s) => s.id === symbolId) || INITIAL_SYMBOLS[0];
  const list: Candle[] = [];

  // Determine standard time step in minutes/hours/days
  let timeStepMinutes = 1;
  if (timeframe === '5m') timeStepMinutes = 5;
  if (timeframe === '15m') timeStepMinutes = 15;
  if (timeframe === '1h') timeStepMinutes = 60;
  if (timeframe === '4h') timeStepMinutes = 240;
  if (timeframe === '1D') timeStepMinutes = 1440;
  if (timeframe === '1W') timeStepMinutes = 10080;

  const now = new Date();
  let currentPrice = symbol.basePrice;

  // Let's create an elegant pseudo-random generator with drift
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * timeStepMinutes * 60000);
    const timeStr = date.toISOString();

    // Random walk factors
    const randomV = (Math.random() - 0.48) * 0.015; // light upward drift overall
    const change = currentPrice * randomV;
    const open = currentPrice;
    const close = currentPrice + change;

    // Build realistic wick bounds
    const maxHigh = Math.max(open, close) + Math.random() * currentPrice * 0.008;
    const minLow = Math.min(open, close) - Math.random() * currentPrice * 0.008;

    const volume = Math.floor((Math.random() * 80000 + 40000) * (symbol.category === 'Crypto' ? 0.8 : 1.5));

    list.push({
      time: timeStr,
      open: Number(open.toFixed(symbol.category === 'Forex' ? 5 : 2)),
      high: Number(maxHigh.toFixed(symbol.category === 'Forex' ? 5 : 2)),
      low: Number(minLow.toFixed(symbol.category === 'Forex' ? 5 : 2)),
      close: Number(close.toFixed(symbol.category === 'Forex' ? 5 : 2)),
      volume,
    });

    currentPrice = close;
  }

  return list;
}

// Technical indicator calculations on a series
export function computeIndicators(
  candles: Candle[],
  options: {
    smaLength: number;
    emaLength: number;
    bbLength: number;
    bbStdDev: number;
    rsiLength: number;
  }
): Candle[] {
  const result = [...candles];
  const len = result.length;

  // 1. SMA (Simple Moving Average)
  for (let i = 0; i < len; i++) {
    if (i >= options.smaLength - 1) {
      let sum = 0;
      for (let j = 0; j < options.smaLength; j++) {
        sum += result[i - j].close;
      }
      result[i].sma = sum / options.smaLength;
    }
  }

  // 2. EMA (Exponential Moving Average)
  const k = 2 / (options.emaLength + 1);
  for (let i = 0; i < len; i++) {
    if (i === 0) {
      result[i].ema = result[i].close;
    } else {
      const prevEma = result[i - 1].ema ?? result[i - 1].close;
      result[i].ema = result[i].close * k + prevEma * (1 - k);
    }
  }

  // 3. Bollinger Bands
  for (let i = 0; i < len; i++) {
    if (i >= options.bbLength - 1) {
      // Mean
      let sum = 0;
      for (let j = 0; j < options.bbLength; j++) {
        sum += result[i - j].close;
      }
      const mean = sum / options.bbLength;

      // Variance
      let varianceSum = 0;
      for (let j = 0; j < options.bbLength; j++) {
        varianceSum += Math.pow(result[i - j].close - mean, 2);
      }
      const stdDev = Math.sqrt(varianceSum / options.bbLength);

      result[i].middleBB = mean;
      result[i].upperBB = mean + options.bbStdDev * stdDev;
      result[i].lowerBB = mean - options.bbStdDev * stdDev;
    }
  }

  // 4. RSI (Relative Strength Index)
  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 1; i < len; i++) {
    const diff = result[i].close - result[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;

    if (i <= options.rsiLength) {
      avgGain += gain;
      avgLoss += loss;
      if (i === options.rsiLength) {
        avgGain /= options.rsiLength;
        avgLoss /= options.rsiLength;
        result[i].rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
      }
    } else {
      avgGain = (avgGain * (options.rsiLength - 1) + gain) / options.rsiLength;
      avgLoss = (avgLoss * (options.rsiLength - 1) + loss) / options.rsiLength;
      result[i].rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    }
  }

  // 5. MACD (12, 26, 9)
  const k12 = 2 / (12 + 1);
  const k26 = 2 / (26 + 1);
  const k9 = 2 / (9 + 1);

  // Initialize arrays to help calculate intermediate values
  const ema12Arr: number[] = [];
  const ema26Arr: number[] = [];
  const macdLineArr: number[] = [];
  const signalLineArr: number[] = [];

  for (let i = 0; i < len; i++) {
    // EMA 12
    if (i === 0) {
      ema12Arr[i] = result[i].close;
    } else {
      ema12Arr[i] = result[i].close * k12 + ema12Arr[i - 1] * (1 - k12);
    }

    // EMA 26
    if (i === 0) {
      ema26Arr[i] = result[i].close;
    } else {
      ema26Arr[i] = result[i].close * k26 + ema26Arr[i - 1] * (1 - k26);
    }

    // MACD Line
    macdLineArr[i] = ema12Arr[i] - ema26Arr[i];
    result[i].macd = macdLineArr[i];

    // Signal Line (EMA 9 of MACD Line)
    if (i === 0) {
      signalLineArr[i] = macdLineArr[i];
    } else {
      signalLineArr[i] = macdLineArr[i] * k9 + signalLineArr[i - 1] * (1 - k9);
    }
    result[i].macdSignal = signalLineArr[i];

    // MACD Histogram
    result[i].macdHist = macdLineArr[i] - signalLineArr[i];
  }

  return result;
}

// Generate real-time updates for ticks
export function mockTickUpdate(symbol: SymbolInfo): SymbolInfo {
  const volatilies: Record<string, number> = {
    Crypto: 0.002, // 0.2% ticks
    Stock: 0.0006, // 0.06% ticks
    Forex: 0.0001,
    Index: 0.0002,
  };

  const vol = volatilies[symbol.category] || 0.001;
  const changePercent = (Math.random() - 0.49) * vol; // slightly slanted upwards
  const tickChg = symbol.currentPrice * changePercent;
  const nextPrice = Math.max(0.00001, symbol.currentPrice + tickChg);
  const diffFromBase = nextPrice - symbol.basePrice;
  const spreadMultiplier = symbol.category === 'Crypto' ? 4 : symbol.category === 'Forex' ? 0.00008 : 0.1;

  return {
    ...symbol,
    currentPrice: Number(nextPrice.toFixed(symbol.category === 'Forex' ? 5 : 2)),
    change: Number(diffFromBase.toFixed(symbol.category === 'Forex' ? 5 : 2)),
    changePercent: Number(((diffFromBase / symbol.basePrice) * 100).toFixed(2)),
    high: Number(Math.max(symbol.high, nextPrice).toFixed(symbol.category === 'Forex' ? 5 : 2)),
    low: Number(Math.min(symbol.low, nextPrice).toFixed(symbol.category === 'Forex' ? 5 : 2)),
    bid: Number((nextPrice - spreadMultiplier / 2).toFixed(symbol.category === 'Forex' ? 5 : 2)),
    ask: Number((nextPrice + spreadMultiplier / 2).toFixed(symbol.category === 'Forex' ? 5 : 2)),
    volume: symbol.volume + Math.floor(Math.random() * 20 + 5),
  };
}
