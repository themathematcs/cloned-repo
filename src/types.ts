/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MarketCategory = 'Crypto' | 'Stock' | 'Forex' | 'Index';

export interface Candle {
  time: string; // ISO string or timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  // Dynamic indicator calculations
  sma?: number;
  ema?: number;
  middleBB?: number;
  upperBB?: number;
  lowerBB?: number;
  rsi?: number;
  macd?: number;
  macdSignal?: number;
  macdHist?: number;
}

export interface SymbolInfo {
  id: string;
  name: string;
  fullName: string;
  category: MarketCategory;
  basePrice: number;
  currentPrice: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  bid: number;
  ask: number;
  spread: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';

export type DrawingType = 'none' | 'trendline' | 'horizontal' | 'rectangle' | 'text' | 'brush' | 'measure';

export interface CoordinatePoint {
  time: string; // Keyed to candlestick time so drawing stays aligned to chart items
  price: number;
}

export interface Drawing {
  id: string;
  type: DrawingType;
  points: CoordinatePoint[];
  color: string;
  width: number;
  text?: string;
}

export interface NewsArticle {
  id: string;
  symbolId?: string;
  title: string;
  source: string;
  summary: string;
  time: string;
  category: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}

export interface Position {
  id: string;
  symbolId: string;
  symbolName: string;
  type: 'long' | 'short';
  entryPrice: number;
  currentPrice: number;
  size: number; // in quote currency, e.g., $1000
  leverage: number;
  pnl: number;
  pnlPercent: number;
  takeProfit?: number;
  stopLoss?: number;
  timestamp: string;
}

export interface Order {
  id: string;
  symbolId: string;
  symbolName: string;
  type: 'limit' | 'market';
  side: 'buy' | 'sell' | 'long' | 'short';
  price: number;
  size: number;
  timestamp: string;
  status: 'pending' | 'filled' | 'cancelled';
}

export interface OrderBookItem {
  price: number;
  size: number;
  total: number;
}

export interface IndicatorSettings {
  showSma: boolean;
  smaLength: number;
  showEma: boolean;
  emaLength: number;
  showBb: boolean;
  bbLength: number;
  bbStdDev: number;
  showRsi: boolean;
  rsiLength: number;
  showMacd: boolean;
}

export interface PineIndicator {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  error?: string;
}

export interface AIAnalysisResult {
  symbolId: string;
  timeframe: string;
  timestamp: string;
  trend: 'bulish' | 'bearish' | 'neutral' | 'highly-bullish' | 'highly-bearish';
  technicalRating: string; // "Strong Buy", "Buy", "Hold", "Sell" etc.
  keyMetrics: {
    support: string;
    resistance: string;
    rsiCondition: string;
    patternDetected: string;
  };
  summary: string;
  newsGrounding: string[];
}
