/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SymbolInfo, Candle, Timeframe, AIAnalysisResult } from '../types';
import { Sparkles, Brain, Compass, HelpCircle, Activity, Globe, Loader2, ArrowUpRight } from 'lucide-react';

interface AIAnalystPanelProps {
  activeSymbol: SymbolInfo;
  timeframe: Timeframe;
  visibleCandles: Candle[];
}

export const AIAnalystPanel: React.FC<AIAnalystPanelProps> = ({
  activeSymbol,
  timeframe,
  visibleCandles,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [errorStr, setErrorStr] = useState<string | null>(null);

  const handleTriggerAnalysis = async () => {
    setLoading(true);
    setErrorStr(null);

    // Formulate compact summaries of candles and metrics
    const lastCandle = visibleCandles[visibleCandles.length - 1];
    const prevCandles = visibleCandles.slice(-5);
    const candleOverview = prevCandles.map((c) => `[HL bounds: ${c.high}-${c.low}, Close: ${c.close}]`).join('; ');
    
    let indicatorsOverview = 'Default technical configurations';
    if (lastCandle) {
      indicatorsOverview = `Last Close: ${lastCandle.close}, SMA: ${lastCandle.sma || 'N/A'}, EMA: ${lastCandle.ema || 'N/A'}, RSI: ${lastCandle.rsi ? lastCandle.rsi.toFixed(1) : 'N/A'}, MACD Hist: ${lastCandle.macdHist ? lastCandle.macdHist.toFixed(2) : 'N/A'}`;
    }

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbolId: activeSymbol.id,
          fullName: activeSymbol.fullName,
          currentPrice: activeSymbol.currentPrice,
          timeframe,
          candleOverview,
          indicatorsOverview,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Server responded with an error generating technical reports.');
      }

      setAnalysis({
        symbolId: activeSymbol.id,
        timeframe,
        timestamp: new Date().toISOString(),
        trend: data.trend || 'neutral',
        technicalRating: data.technicalRating || 'Hold',
        keyMetrics: data.keyMetrics || {
          support: 'Pivot Support',
          resistance: 'High Resistance',
          rsiCondition: 'Neutral momentum',
          patternDetected: 'Consolidation channels',
        },
        summary: data.summary || 'Summary loaded.',
        newsGrounding: data.newsGrounding || [],
      });
    } catch (err: any) {
      console.error(err);
      setErrorStr(err.message || 'Check your Gemini core configurations.');
    } finally {
      setLoading(false);
    }
  };

  // Helper colors for trend
  const getTrendBadgeStyle = (tr?: string) => {
    const t = tr?.toLowerCase() || '';
    if (t.includes('highly-bullish') || t.includes('strong buy') || t.includes('highly bullish')) {
      return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30';
    }
    if (t.includes('bullish') || t.includes('buy')) {
      return 'bg-green-950/40 text-green-300 border-green-700/20';
    }
    if (t.includes('highly-bearish') || t.includes('strong sell') || t.includes('highly bearish')) {
      return 'bg-rose-950/80 text-rose-300 border-rose-500/30';
    }
    if (t.includes('bearish') || t.includes('sell')) {
      return 'bg-red-950/40 text-red-300 border-red-700/20';
    }
    return 'bg-slate-900 border-slate-800 text-slate-300';
  };

  return (
    <div className="w-full bg-slate-950/95 border-b border-slate-900 font-sans p-4 flex flex-col space-y-4 select-none min-h-[300px]">
      <div className="flex items-center justify-between border-b border-slate-900 pb-3">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
          <h3 className="text-xs font-bold tracking-wider text-slate-100 uppercase">
            Gemini AI Technical Analyst
          </h3>
        </div>
        <div className="flex items-center space-x-1 text-[9px] bg-slate-900 px-2 py-0.5 rounded text-slate-400 border border-slate-800">
          <Globe className="w-2.5 h-2.5 text-blue-500" />
          <span>Grounding Active</span>
        </div>
      </div>

      {!analysis && !loading && (
        <div className="flex flex-col items-center justify-center py-8 text-center px-4 space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-slate-500 border border-slate-800">
            <Brain className="w-6 h-6 text-blue-400" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-200">Request High-Grade AI Analysis</p>
            <p className="text-[10px] text-slate-500 max-w-xs leading-relaxed">
              Synthesize live candlesticks with real-time news search grounding and indicators alignment (RSI, Bollinger Bands, MACD).
            </p>
          </div>
          <button
            id="trigger-ai-analysis-btn"
            onClick={handleTriggerAnalysis}
            className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generate Report ({activeSymbol.name})</span>
          </button>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 text-center">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-200">Querying Gemini 3.5 Flash...</p>
            <p className="text-[10px] text-slate-500 font-mono">Conducting web search for recent news and backtesting indicators...</p>
          </div>
        </div>
      )}

      {errorStr && (
        <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-lg text-slate-300 text-xs space-y-2">
          <p className="font-semibold text-rose-400">Analysis Halted</p>
          <p className="text-[10px] text-slate-400 leading-relaxed">{errorStr}</p>
          <button
            id="retry-ai-analysis-btn"
            onClick={handleTriggerAnalysis}
            className="w-full py-1.5 bg-rose-900/60 hover:bg-rose-900 rounded text-[10px] font-bold text-rose-200 transition-colors"
          >
            Retry Strategy Extraction
          </button>
        </div>
      )}

      {analysis && !loading && (
        <div className="space-y-4 text-xs">
          
          {/* Rating Summary Gauge */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-900/40 p-2.5 rounded-lg border border-slate-900 flex flex-col justify-between">
              <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Consensus Bias</span>
              <span className={`text-xs font-bold px-1.5 py-0.5 mt-1 rounded border text-center ${getTrendBadgeStyle(analysis.technicalRating)}`}>
                {analysis.technicalRating}
              </span>
            </div>
            <div className="bg-slate-900/40 p-2.5 rounded-lg border border-slate-900 flex flex-col justify-between">
              <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Detected Pattern</span>
              <span className="text-[10px] text-slate-200 font-medium truncate mt-1">
                {analysis.keyMetrics.patternDetected}
              </span>
            </div>
          </div>

          {/* Core Support / Resistance boundaries */}
          <div className="bg-slate-900/30 p-3 rounded-lg border border-slate-900 space-y-2">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold block pb-1 border-b border-slate-900/50">Core S/R Pivots</span>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
              <div>
                <span className="text-[9px] text-slate-500 block">Support</span>
                <span className="font-mono text-emerald-400 font-semibold">{analysis.keyMetrics.support}</span>
              </div>
              <div className="border-x border-slate-900">
                <span className="text-[9px] text-slate-500 block">RSI Status</span>
                <span className="font-mono text-slate-300 font-semibold truncate block px-1">{analysis.keyMetrics.rsiCondition}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 block">Resistance</span>
                <span className="font-mono text-rose-400 font-semibold">{analysis.keyMetrics.resistance}</span>
              </div>
            </div>
          </div>

          {/* Strategic Overview Statement */}
          <div className="space-y-1">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">AI Strategy Briefing</span>
            <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/20 p-2 rounded border border-slate-900">
              {analysis.summary}
            </p>
          </div>

          {/* Search citations and news references */}
          {analysis.newsGrounding.length > 0 && (
            <div className="space-y-1 text-[10px]">
              <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold block">Grounded News References</span>
              <div className="grid gap-1.5 pt-1">
                {analysis.newsGrounding.slice(0, 3).map((item, id) => (
                  <div
                    key={`cit-${id}`}
                    className="p-1 px-2 rounded bg-slate-900/60 text-[9px] text-slate-400 flex items-center justify-between hover:bg-slate-900 border border-slate-900 whitespace-nowrap overflow-hidden text-ellipsis"
                  >
                    <div className="flex items-center space-x-1.5 text-ellipsis overflow-hidden">
                      <Globe className="w-2.5 h-2.5 text-blue-400 flex-shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                    <ArrowUpRight className="w-2.5 h-2.5 text-slate-500 flex-shrink-0 ml-1.5" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reset button */}
          <button
            id="clear-ai-analysis-btn"
            onClick={() => setAnalysis(null)}
            className="w-full py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-[9px] font-bold text-slate-400 hover:text-slate-200 transition-colors"
          >
            Reset Analysis View
          </button>
        </div>
      )}
    </div>
  );
};
