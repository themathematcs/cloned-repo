/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { SymbolInfo, Candle, Timeframe, Drawing, DrawingType, Position, Order, IndicatorSettings, PineIndicator } from './types';
import { INITIAL_SYMBOLS, generateCandles, computeIndicators, mockTickUpdate } from './data/marketData';
import { TickerRibbon } from './components/TickerRibbon';
import { DrawingToolbar } from './components/DrawingToolbar';
import { ChartContainer } from './components/ChartContainer';
import { AIAnalystPanel } from './components/AIAnalystPanel';
import { Sidebar } from './components/Sidebar';
import { BottomTabs } from './components/BottomTabs';
import { LineChart, BarChart2, TrendingUp, Cpu, Info } from 'lucide-react';

export default function App() {
  // Master symbols state initialized with simulation blueprints
  const [symbols, setSymbols] = useState<SymbolInfo[]>(INITIAL_SYMBOLS);
  const [selectedSymbolId, setSelectedSymbolId] = useState<string>('BTCUSD');
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');

  // Interactive drawings
  const [activeTool, setActiveTool] = useState<DrawingType>('none');
  const [selectedColor, setSelectedColor] = useState<string>('#f59e0b'); // Amber
  const [drawings, setDrawings] = useState<Drawing[]>([]);

  // Watchlist tracker
  const [watchlistIds, setWatchlistIds] = useState<string[]>(['BTCUSD', 'AAPL', 'TSLA', 'SOLUSD', 'EURUSD']);

  // Leveraged positions
  const [positions, setPositions] = useState<Position[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderPanelSide, setOrderPanelSide] = useState<'long' | 'short' | null>(null);

  // Indicators configurations
  const [indicatorSettings, setIndicatorSettings] = useState<IndicatorSettings>({
    showSma: true,
    smaLength: 9,
    showEma: false,
    emaLength: 21,
    showBb: true,
    bbLength: 20,
    bbStdDev: 2,
    showRsi: true,
    rsiLength: 14,
    showMacd: false,
  });

  // Pine Indicator Script compiler integration
  const [customPineIndicator, setCustomPineIndicator] = useState<PineIndicator | null>(null);

  // Candlestick historical dataset cache
  const [candles, setCandles] = useState<Candle[]>([]);

  // Active Symbol Definition derived from symbols array
  const activeSymbol = symbols.find((s) => s.id === selectedSymbolId) || symbols[0];

  // Load baseline candles whenever active index or timeframe changes
  useEffect(() => {
    const historicalHistory = generateCandles(selectedSymbolId, timeframe, 120);
    const withIndicators = computeIndicators(historicalHistory, indicatorSettings);
    setCandles(withIndicators);
  }, [selectedSymbolId, timeframe, indicatorSettings.smaLength, indicatorSettings.emaLength, indicatorSettings.bbLength, indicatorSettings.bbStdDev, indicatorSettings.rsiLength]);

  // Simulated background ticker updates (simulates real-time market data ticks feed)
  useEffect(() => {
    const tickerFetchInterval = setInterval(() => {
      setSymbols((prevSymbols) => {
        const activeIdx = prevSymbols.findIndex((s) => s.id === selectedSymbolId);
        const targetIdx = activeIdx !== -1 ? activeIdx : 0;

        // Tick the active symbol 4 times per second to simulate real-time WebSocket market fluctuations
        const tickedSymbol = mockTickUpdate(prevSymbols[targetIdx]);

        // Occasionally tick another symbol to keep watchlists ticking dynamically
        const shouldTickAnother = Math.random() < 0.35;
        let finalSymbols = prevSymbols.map((s, idx) => (idx === targetIdx ? tickedSymbol : s));

        if (shouldTickAnother) {
          const randIdx = Math.floor(Math.random() * prevSymbols.length);
          if (randIdx !== targetIdx) {
            const secondaryTicked = mockTickUpdate(prevSymbols[randIdx]);
            finalSymbols = finalSymbols.map((s, idx) => (idx === randIdx ? secondaryTicked : s));
          }
        }

        // Instantly push micro-price fluctuations into chart's active candle
        setCandles((prevCandles) => {
          if (prevCandles.length === 0) return prevCandles;
          const updatedCandles = [...prevCandles];
          const lastIdx = updatedCandles.length - 1;
          const lastCandle = updatedCandles[lastIdx];

          const tickPrice = tickedSymbol.currentPrice;
          const highVal = Math.max(lastCandle.high, tickPrice);
          const lowVal = Math.min(lastCandle.low, tickPrice);

          updatedCandles[lastIdx] = {
            ...lastCandle,
            close: tickPrice,
            high: highVal,
            low: lowVal,
            volume: lastCandle.volume + Math.floor(Math.random() * 4) + 1,
          };

          return computeIndicators(updatedCandles, indicatorSettings);
        });

        return finalSymbols;
      });
    }, 250); // 4 ticks/sec WebSocket feed

    return () => clearInterval(tickerFetchInterval);
  }, [selectedSymbolId, indicatorSettings]);

  // Real-time leveraged position PnL calculations based on ticker fluctuations
  useEffect(() => {
    setPositions((prevPositions) =>
      prevPositions.map((pos) => {
        const matchingSym = symbols.find((s) => s.id === pos.symbolId);
        if (!matchingSym) return pos;

        const currentP = matchingSym.currentPrice;
        const entryP = pos.entryPrice;
        const sizeVal = pos.size;
        const lev = pos.leverage;

        // Long leverage margin Profit math: ((currentPrice - entryPrice) / entryPrice) * size * leverage
        // Short leverage margin Profit math: ((entryPrice - currentPrice) / entryPrice) * size * leverage
        const priceChgPct = (currentP - entryP) / entryP;
        const directionFactor = pos.type === 'long' ? 1 : -1;
        const currentPnl = priceChgPct * sizeVal * lev * directionFactor;
        const currentPnlPercent = priceChgPct * lev * 100 * directionFactor;

        return {
          ...pos,
          currentPrice: currentP,
          pnl: Number(currentPnl.toFixed(2)),
          pnlPercent: Number(currentPnlPercent.toFixed(2)),
        };
      })
    );
  }, [symbols]);

  // Handle Watchlist modifications
  const handleToggleWatchlist = (id: string) => {
    setWatchlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Positions execution callbacks
  const handleOpenPosition = (newPos: Omit<Position, 'id' | 'pnl' | 'pnlPercent' | 'currentPrice' | 'timestamp'>) => {
    const pos: Position = {
      ...newPos,
      id: 'trade-' + Date.now(),
      currentPrice: activeSymbol.currentPrice,
      pnl: 0,
      pnlPercent: 0,
      timestamp: new Date().toISOString(),
    };
    setPositions((p) => [pos, ...p]);
  };

  const handleClosePosition = (id: string) => {
    setPositions((p) => p.filter((x) => x.id !== id));
  };

  // Orders callbacks
  const handlePlaceOrder = (newOrder: Omit<Order, 'id' | 'timestamp' | 'status'>) => {
    const o: Order = {
      ...newOrder,
      id: 'order-' + Date.now(),
      timestamp: new Date().toISOString(),
      status: 'pending',
    };
    setOrders((prev) => [o, ...prev]);
  };

  // Pine Script register callback
  const handleApplyPineIndicator = (ind: PineIndicator) => {
    setCustomPineIndicator(ind);
    // Overlay mock triggers: let's toggle EMA indicator overlay in chart as a beautiful visual simulation of Golden Cross Compile!
    setIndicatorSettings((prev) => ({
      ...prev,
      showSma: true,
      smaLength: 9,
      showEma: true,
      emaLength: 21,
    }));
  };

  return (
    <div className="h-screen bg-[#131722] text-[#d1d4dc] flex flex-col font-sans select-none overflow-hidden relative">
      
      {/* Top running ticker streamer */}
      <TickerRibbon
        symbols={symbols}
        selectedSymbolId={selectedSymbolId}
        onSelectSymbol={(id) => {
          setSelectedSymbolId(id);
          setActiveTool('none');
        }}
      />

      {/* Main Trading Dashboard Header navigation bar */}
      <header className="h-14 border-b border-[#2a2e39] bg-[#1c2030] flex items-center justify-between px-6 z-10 selection:bg-none">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded bg-[#2962ff] flex items-center justify-center shadow-lg shadow-blue-500/10">
            <LineChart className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold tracking-tight text-white uppercase" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif' }}>TradingView</span>
              <span className="text-[9px] bg-[#2962ff]/10 text-[#2962ff] border border-[#2a2e39] rounded px-1.5 py-0.2 font-black uppercase font-mono tracking-wider">Clone</span>
            </div>
            <span className="text-[9px] text-[#787b86] font-medium tracking-wide">Professional Financial Workspace</span>
          </div>
        </div>

        {/* Timeframe selector header strip with flat uniform buttons */}
        <div className="flex items-center space-x-0.5 border border-[#2a2e39] bg-[#131722]/50 p-1 rounded select-none">
          {[
            { value: '1m', label: '1m' },
            { value: '5m', label: '5m' },
            { value: '15m', label: '15m' },
            { value: '1h', label: '1H' },
            { value: '4h', label: '4H' },
            { value: '1D', label: '1D' },
            { value: '1W', label: '1W' },
          ].map((tf) => (
            <button
              key={tf.value}
              id={`tf-btn-${tf.value}`}
              onClick={() => {
                setTimeframe(tf.value as Timeframe);
                setActiveTool('none');
              }}
              className={`px-3 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer border-none ${
                timeframe === tf.value
                  ? 'bg-[#2962ff] text-white font-black'
                  : 'text-[#787b86] hover:bg-[#2a2e39]/20 hover:text-white'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        {/* Clean, authentic negative space balance in header */}
        <div className="hidden lg:flex items-center space-x-3">
          <span className="text-[10px] text-[#787b86] font-mono">
            Feed: Realtime Simulation (UTC)
          </span>
        </div>
      </header>

      {/* Main Workspace Frame container */}
      <div className="flex-grow flex overflow-hidden w-full relative">
        
        {/* Leftmost drawing tools bar */}
        <DrawingToolbar
          activeTool={activeTool}
          onSelectTool={(tool) => setActiveTool(tool)}
          selectedColor={selectedColor}
          onSelectColor={(color) => setSelectedColor(color)}
          onClearDrawings={() => setDrawings([])}
        />

        {/* Dynamic center layout partition: Chart + Bottom Tabs */}
        <div className="flex-grow flex flex-col overflow-hidden relative border-r border-[#2a2e39] h-full">
          
          {/* Main Visualizer viewport */}
          <ChartContainer
            candles={candles}
            symbolId={selectedSymbolId}
            timeframe={timeframe}
            activeTool={activeTool}
            selectedColor={selectedColor}
            drawings={drawings}
            onAddDrawing={(newDraw) => setDrawings((prev) => [newDraw, ...prev])}
            indicatorSettings={indicatorSettings}
            setIndicatorSettings={setIndicatorSettings}
          />

          {/* Bottom tabs dock (brokerage positions, script compilers, notes) */}
          <BottomTabs
            symbols={symbols}
            activeSymbol={activeSymbol}
            positions={positions}
            onOpenPosition={handleOpenPosition}
            onClosePosition={handleClosePosition}
            onPlaceOrder={handlePlaceOrder}
            orderPanelSide={orderPanelSide}
            onCloseOrderPanel={() => setOrderPanelSide(null)}
            customPineIndicator={customPineIndicator}
            onApplyPineIndicator={handleApplyPineIndicator}
          />
        </div>

        {/* Rightmost column partition: Watchlists / Ticker controls + AI Strategist */}
        <div className="w-80 flex flex-col divide-y divide-[#2a2e39] overflow-y-auto no-scrollbar h-full bg-[#1c2030] shrink-0">
          
          {/* Watchlists, catalysts, news, alarms tabs */}
          <Sidebar
            symbols={symbols}
            selectedSymbolId={selectedSymbolId}
            onSelectSymbol={(id) => {
              setSelectedSymbolId(id);
              setActiveTool('none');
            }}
            watchlistIds={watchlistIds}
            onToggleWatchlist={handleToggleWatchlist}
            onOpenOrderPanel={(side) => setOrderPanelSide(side)}
          />

          {/* Dedicated Copilot AI panel */}
          <AIAnalystPanel
            activeSymbol={activeSymbol}
            timeframe={timeframe}
            visibleCandles={candles}
          />
        </div>
      </div>
    </div>
  );
}
