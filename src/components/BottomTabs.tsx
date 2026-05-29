/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SymbolInfo, Position, Order, PineIndicator } from '../types';
import {
  Wallet,
  TrendingUp,
  FileCode,
  BookOpen,
  Filter,
  Play,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Clipboard,
  XSquare,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface BottomTabsProps {
  symbols: SymbolInfo[];
  activeSymbol: SymbolInfo;
  positions: Position[];
  onOpenPosition: (pos: Omit<Position, 'id' | 'pnl' | 'pnlPercent' | 'currentPrice' | 'timestamp'>) => void;
  onClosePosition: (id: string) => void;
  onPlaceOrder: (order: Omit<Order, 'id' | 'timestamp' | 'status'>) => void;
  orderPanelSide: 'long' | 'short' | null;
  onCloseOrderPanel: () => void;
  customPineIndicator: PineIndicator | null;
  onApplyPineIndicator: (ind: PineIndicator) => void;
}

const PINE_SCRIPTS_PRESET = `//@version=5
indicator("Golden Cross Momentum", overlay=true)

// Pine elements definitions
src = close
fast_len = input.int(9, title="Fast Length")
slow_len = input.int(21, title="Slow Length")

fast_ema = ta.ema(src, fast_len)
slow_ema = ta.ema(src, slow_len)

is_bullish = fast_ema > slow_ema

plot(fast_ema, color=color.yellow, linewidth=2)
plot(slow_ema, color=color.purple, linewidth=2)

// Trigger diagnostic signals
plotshape(ta.crossover(fast_ema, slow_ema), title="Golden Buy", location=location.belowbar, color=color.green, size=size.small)
`;

export const BottomTabs: React.FC<BottomTabsProps> = ({
  symbols,
  activeSymbol,
  positions,
  onOpenPosition,
  onClosePosition,
  onPlaceOrder,
  orderPanelSide,
  onCloseOrderPanel,
  customPineIndicator,
  onApplyPineIndicator,
}) => {
  const [activeTab, setActiveTab] = useState<'positions' | 'screener' | 'pine' | 'notepad'>('positions');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Auto-expand bottom bar when broker leverage order is triggered
  useEffect(() => {
    if (orderPanelSide) {
      setIsExpanded(true);
    }
  }, [orderPanelSide]);

  // Virtual broker capital
  const [balance, setBalance] = useState<number>(10000); // $10,000 USD Starting
  const [leverage, setLeverage] = useState<number>(10); // 10x default
  const [sizeInput, setSizeInput] = useState<string>('1000'); // $1,000 USD size
  const [tpInput, setTpInput] = useState<string>('');
  const [slInput, setSlInput] = useState<string>('');

  // Screener state
  const [screenerKeyword, setScreenerKeyword] = useState<string>('');
  const [screenerCategory, setScreenerCategory] = useState<'All' | 'Crypto' | 'Stock' | 'Forex'>('All');
  const [sortBy, setSortBy] = useState<'change' | 'volume' | 'price'>('change');

  // Pine Editor state
  const [pineCode, setPineCode] = useState<string>(PINE_SCRIPTS_PRESET);
  const [pineLogs, setPineLogs] = useState<string[]>(['Pine Compiler v5.0 ready.', 'Loaded Golden Cross Momentum preset.']);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);

  // Text Notepad state
  const [notepadText, setNotepadText] = useState<string>(() => {
    return localStorage.getItem('tradingview_ notepad') || '// My Professional Trading Log Diary\n- May 2026: Apple Inc reveals iOS 20 generative core models. Watching AAPL SMA Support closely.\n- Set alarms on Solana breakouts above $180.';
  });

  // Save notepad to cache
  useEffect(() => {
    localStorage.setItem('tradingview_ notepad', notepadText);
  }, [notepadText]);

  // Handle opening leveraged order
  const handleOpenLeveragedExecution = (side: 'long' | 'short') => {
    const numSize = parseFloat(sizeInput);
    if (isNaN(numSize) || numSize <= 0 || numSize > balance * leverage) {
      alert(`Invalid Position Margin size. Max buying power with current ${leverage}x leverage is $${(balance * leverage).toLocaleString()}`);
      return;
    }

    const tpValue = parseFloat(tpInput);
    const slValue = parseFloat(slInput);

    onOpenPosition({
      symbolId: activeSymbol.id,
      symbolName: activeSymbol.name,
      type: side,
      entryPrice: activeSymbol.currentPrice,
      size: numSize,
      leverage,
      takeProfit: isNaN(tpValue) ? undefined : tpValue,
      stopLoss: isNaN(slValue) ? undefined : slValue,
    });

    // Reduce balance by required collateral margin
    const marginCollateral = numSize / leverage;
    setBalance((p) => Number((p - marginCollateral).toFixed(2)));

    // Clear controls
    setTpInput('');
    setSlInput('');
    onCloseOrderPanel();
  };

  // Compile Pine indicator mock script
  const handleCompilePineScript = () => {
    setIsCompiling(true);
    setPineLogs((p) => [...p, `[${new Date().toLocaleTimeString()}] Introspecting Pine compiler dependencies...`]);

    setTimeout(() => {
      setPineLogs((p) => [
        ...p,
        `[${new Date().toLocaleTimeString()}] compilation target: Standard TradingView Pine Script v5`,
        `[${new Date().toLocaleTimeString()}] Parsed inputs successfully. Length parameter values identified.`,
        `[${new Date().toLocaleTimeString()}] Golden Cross crossover signals generated.`,
        `[${new Date().toLocaleTimeString()}] Core Indicator applied successfully on Candlestick overlays. STATUS: GREEN ✔`,
      ]);
      setIsCompiling(false);

      // Register indicator with master applet
      onApplyPineIndicator({
        id: 'gold-cross-pine',
        name: 'Pine: Golden Cross',
        code: pineCode,
        isActive: true,
      });
    }, 1200);
  };

  // Safe calculate buying power
  const buyingPower = balance * leverage;

  // Filter screener row lines
  const screenedRows = symbols.filter((s) => {
    const sMathQuery = s.name.toLowerCase().includes(screenerKeyword.toLowerCase()) || s.fullName.toLowerCase().includes(screenerKeyword.toLowerCase());
    const matchesCat = screenerCategory === 'All' || s.category === screenerCategory;
    return sMathQuery && matchesCat;
  });

  const sortedScreenedRows = [...screenedRows].sort((a, b) => {
    if (sortBy === 'change') return b.changePercent - a.changePercent;
    if (sortBy === 'volume') return b.volume - a.volume;
    if (sortBy === 'price') return b.currentPrice - a.currentPrice;
    return 0;
  });

  return (
    <div className={`transition-all duration-200 ease-in-out bg-[#1c2030] border-t border-[#2a2e39] flex flex-col font-sans select-none overflow-hidden z-20 shrink-0 ${isExpanded ? 'h-[280px]' : 'h-[35px]'}`}>
      
      {/* 1. Header ribbon Tab Selector buttons */}
      <div className="h-[35px] bg-[#1c2030] border-b border-[#2a2e39] flex items-center justify-between px-4 text-xs shrink-0 select-none">
        <div className="flex space-x-1 md:space-x-4 h-full">
          {[
            { id: 'positions', label: 'Broker Positions', icon: Wallet },
            { id: 'screener', label: 'Technical Screener', icon: TrendingUp },
            { id: 'pine', label: 'Pine Script Compiler', icon: FileCode },
            { id: 'notepad', label: 'Trading Diary Notes', icon: BookOpen },
          ].map((tb) => {
            const Icon = tb.icon;
            const isSel = activeTab === tb.id;
            return (
              <button
                key={tb.id}
                id={`bottom-tab-btn-${tb.id}`}
                onClick={() => {
                  if (activeTab === tb.id && isExpanded) {
                    setIsExpanded(false);
                  } else {
                    setActiveTab(tb.id as any);
                    setIsExpanded(true);
                  }
                }}
                className={`flex items-center space-x-1.5 px-3 h-full font-bold transition-all duration-100 border-b-2 hover:text-white ${
                  isSel && isExpanded
                    ? 'text-white border-[#2962ff] bg-[#2a2e39]/30 font-black'
                    : 'text-[#787b86] border-transparent hover:bg-[#2a2e39]/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{tb.label}</span>
                {tb.id === 'positions' && positions.length > 0 && (
                  <span className="bg-blue-600/20 text-[#2962ff] font-black rounded-full px-1.5 py-0.2 text-[9px] border border-blue-500/20">
                    {positions.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Balance and leverage stats */}
        <div className="flex items-center space-x-4 text-[11px] text-[#787b86] font-mono select-none">
          <div className="flex items-center space-x-1.5">
            <span className="text-[#787b86] hidden md:inline">Virtual Net Balance:</span>
            <span className="font-bold text-slate-100 bg-[#131722] rounded px-1.5 py-0.5 border border-[#2a2e39]">
              ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[#2a2e39] hidden md:inline">|</span>
          <div className="hidden md:flex items-center space-x-1">
            <span className="text-[#787b86]">Leverage Limit:</span>
            <span className="font-bold text-slate-350">{leverage}x</span>
          </div>

          <div className="h-4 w-px bg-[#2a2e39] mx-1" />

          {/* Minimize/Maximize visual chevron */}
          <button
            id="toggle-expand-bottom-dock-btn"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-[#787b86] hover:text-white hover:bg-[#2a2e39] rounded transition-colors cursor-pointer"
            title={isExpanded ? "Minimize panel" : "Maximize panel"}
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. active Canvas Panel Area */}
      <div className="flex-grow overflow-hidden relative">
        
        {/* VIEW CODE: leverage broker panel overlay */}
        {orderPanelSide && (
          <div className="absolute inset-x-0 bottom-0 top-0 bg-slate-950/95 border-b border-slate-900 z-50 p-4 flex flex-col justify-between font-sans">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <span className="text-xs font-bold text-slate-100 flex items-center space-x-2">
                <span className={`w-2.5 h-2.5 rounded-full ${orderPanelSide === 'long' ? 'bg-emerald-500' : 'bg-rose-500'} animate-ping`} />
                <span>Broker Leverage Execution: {orderPanelSide === 'long' ? 'Buy Long' : 'Sell Short'} ({activeSymbol.name})</span>
              </span>
              <button
                id="close-order-panel-btn"
                onClick={onCloseOrderPanel}
                className="text-slate-500 hover:text-slate-200 transition-colors"
              >
                <XSquare className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-3 text-xs">
              {/* Size margin slider */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">Margin Size ($)</label>
                <input
                  id="broker-order-size-input"
                  type="number"
                  value={sizeInput}
                  onChange={(e) => setSizeInput(e.target.value)}
                  className="w-full bg-slate-90s bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                />
                <span className="text-[9px] text-slate-500">Margin Collateral: ${(parseFloat(sizeInput || '0') / leverage).toFixed(1)} USD</span>
              </div>

              {/* Leverage Selector input */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">Leverage ratio</label>
                <select
                  id="broker-leverage-select"
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-300 font-mono focus:outline-none focus:border-blue-500"
                >
                  <option value={1}>1x (No Leverage)</option>
                  <option value={5}>5x Leverage</option>
                  <option value={10}>10x Default</option>
                  <option value={20}>20x Aggressive</option>
                  <option value={50}>50x Risk Speculator</option>
                </select>
                <span className="text-[9px] text-slate-500">Buying Power: ${(balance * leverage).toLocaleString()}</span>
              </div>

              {/* Take profit boundary */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">Take Profit (TP)</label>
                <input
                  id="broker-tp-input"
                  type="number"
                  step="any"
                  placeholder="Target Price level"
                  value={tpInput}
                  onChange={(e) => setTpInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-100 font-mono focus:outline-none"
                />
              </div>

              {/* Stop loss boundary */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">Stop Loss (SL)</label>
                <input
                  id="broker-sl-input"
                  type="number"
                  step="any"
                  placeholder="Trigger Price level"
                  value={slInput}
                  onChange={(e) => setSlInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-100 pdf-mono focus:outline-none"
                />
              </div>
            </div>

            {/* Execute execution button */}
            <button
              id="execute-leveraged-order-btn"
              onClick={() => handleOpenLeveragedExecution(orderPanelSide)}
              className={`w-full py-2.5 rounded-lg font-bold text-white text-xs ${
                orderPanelSide === 'long' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/10' : 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/10'
              } shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer`}
            >
              <span>Place {orderPanelSide === 'long' ? 'Long Buying Margin' : 'Short Selling Margin'} Order</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB CANVAS: positions */}
        {activeTab === 'positions' && (
          <div className="w-full h-full p-4 overflow-y-auto no-scrollbar">
            {positions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-6 text-slate-500 space-y-2">
                <Wallet className="w-8 h-8 text-slate-600" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-400">Zero active Leverage positions</p>
                  <p className="text-[10px] text-slate-600 max-w-xs leading-relaxed">
                    Click "Buy / Long" or "Sell / Short" in watchlists or buttons to initiate a high-leverage margin slot setup.
                  </p>
                </div>
              </div>
            ) : (
              <div className="w-full min-w-[500px] border border-slate-900 rounded-lg overflow-hidden">
                <table className="w-full text-[11px] text-left text-slate-400 divide-y divide-slate-900 font-sans">
                  <thead className="bg-[#090d16] text-[9px] uppercase tracking-wider text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2">Symbol</th>
                      <th className="px-3 py-2">Side</th>
                      <th className="px-3 py-2">Leverage</th>
                      <th className="px-3 py-2">Entry Price</th>
                      <th className="px-3 py-2">Index Price</th>
                      <th className="px-3 py-2 text-right">Margin Size</th>
                      <th className="px-3 py-2 text-right">Profit / Loss (PnL)</th>
                      <th className="px-3 py-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 bg-slate-950/50">
                    {positions.map((pos) => {
                      const isLong = pos.type === 'long';
                      const isProfit = pos.pnl >= 0;

                      return (
                        <tr key={pos.id} className="hover:bg-slate-900/40">
                          <td className="px-3 py-2.5 font-bold text-slate-200">{pos.symbolName}</td>
                          <td className="px-3 py-2.5 font-bold">
                            <span className={isLong ? 'text-emerald-400' : 'text-rose-455'}>
                              {isLong ? 'LONG BUY' : 'SHORT SELL'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono font-medium text-slate-400">{pos.leverage}x</td>
                          <td className="px-3 py-2.5 font-mono text-slate-350">{pos.entryPrice}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-350">{pos.currentPrice}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-200">${pos.size.toLocaleString()}</td>
                          <td className={`px-3 py-2.5 text-right font-mono font-black ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isProfit ? '+' : ''}${pos.pnl.toFixed(2)} ({isProfit ? '+' : ''}{pos.pnlPercent.toFixed(2)}%)
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <button
                              id={`close-position-btn-${pos.id}`}
                              onClick={() => {
                                // Return collateral + Margin result to wallet balance
                                const finalRelease = (pos.size / pos.leverage) + pos.pnl;
                                setBalance((p) => Number((p + finalRelease).toFixed(2)));
                                onClosePosition(pos.id);
                              }}
                              className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-505/30 text-[9px] font-bold transition-all border border-rose-500/10 cursor-pointer"
                            >
                              Close Trade
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB CANVAS: tech screener */}
        {activeTab === 'screener' && (
          <div className="w-full h-full p-3 flex flex-col space-y-3 sm:no-scrollbar overflow-y-auto">
            {/* Filter toolstrip */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-900 pb-2.5">
              <div className="flex items-center space-x-2">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <input
                  id="screener-search-input"
                  type="text"
                  placeholder="Screen assets..."
                  value={screenerKeyword}
                  onChange={(e) => setScreenerKeyword(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex space-x-2 text-[10px]">
                {['All', 'Crypto', 'Stock', 'Forex'].map((cat) => (
                  <button
                    key={cat}
                    id={`screener-cat-filter-${cat}`}
                    onClick={() => setScreenerCategory(cat as any)}
                    className={`px-2 py-0.5 rounded font-bold ${
                      screenerCategory === cat ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Screener grid */}
            <div className="flex-grow overflow-y-auto no-scrollbar max-h-40">
              <div className="border border-slate-900 rounded-lg overflow-hidden">
                <table className="w-full text-[10px] text-left text-slate-400 divide-y divide-slate-900 font-mono">
                  <thead className="bg-[#090d16] text-[8px] uppercase tracking-wider text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-1.5">Asset name</th>
                      <th className="px-3 py-1.5 text-right">Price Value</th>
                      <th className="px-3 py-1.5 text-right">Change 24h</th>
                      <th className="px-3 py-1.5 text-center">Technical score</th>
                      <th className="px-3 py-1.5 text-right">Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 bg-slate-950/50">
                    {sortedScreenedRows.map((s) => {
                      const isUp = s.changePercent >= 0;
                      // Mock indicator rating threshold
                      let rtg = 'Hold';
                      if (s.changePercent > 2.5) rtg = 'Strong Buy';
                      else if (s.changePercent > 0) rtg = 'Buy';
                      else if (s.changePercent < -2.5) rtg = 'Strong Sell';
                      else if (s.changePercent < 0) rtg = 'Sell';

                      return (
                        <tr key={s.id} className="hover:bg-slate-900/40">
                          <td className="px-3 py-1.5 font-bold text-slate-200">{s.name}</td>
                          <td className="px-3 py-1.5 text-right">{s.currentPrice.toLocaleString()}</td>
                          <td className={`px-3 py-1.5 text-right font-bold ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {isUp ? '+' : ''}{s.changePercent.toFixed(2)}%
                          </td>
                          <td className="px-3 py-1.5 text-center">
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              rtg.includes('Buy') ? 'bg-emerald-950/40 text-emerald-400' : rtg.includes('Sell') ? 'bg-rose-955/40 text-rose-400' : 'bg-slate-900 text-slate-400'
                            }`}>
                              {rtg}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-500">{s.volume.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB CANVAS: pine script editor */}
        {activeTab === 'pine' && (
          <div className="w-full h-full p-3 flex divide-x divide-slate-900 overflow-hidden">
            {/* Editor Textarea */}
            <div className="w-2/3 h-full pr-3 flex flex-col space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-bold font-mono">PineEditor Code:</span>
                <span className="text-[10px] text-slate-600">v5.0 Compiler applied overlays</span>
              </div>
              <textarea
                id="pine-code-editor-textarea"
                value={pineCode}
                onChange={(e) => setPineCode(e.target.value)}
                spellCheck="false"
                className="w-full flex-grow bg-slate-900/60 border border-slate-900 rounded p-2.5 text-[10px] font-mono text-emerald-400 placeholder-emerald-600 focus:outline-none focus:border-slate-800"
              />
            </div>

            {/* Diagnostic Terminal Logs */}
            <div className="w-1/3 h-full pl-3 flex flex-col space-y-2 text-[10px]">
              <span className="text-slate-400 font-bold font-mono">Diagnostic Output Logs</span>
              <div className="flex-grow bg-slate-950 border border-slate-900 rounded p-2 font-mono text-[9px] text-slate-400 space-y-1 overflow-y-auto no-scrollbar">
                {pineLogs.map((log, idx) => (
                  <p key={`log-${idx}`} className="leading-relaxed">
                    {log}
                  </p>
                ))}
              </div>

              <div className="flex space-x-2">
                <button
                  id="compile-pine-script-btn"
                  onClick={handleCompilePineScript}
                  disabled={isCompiling}
                  className="flex-1 py-1 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded text-white font-bold text-[10px] flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>{isCompiling ? 'Running Diagnostic...' : 'Compile & Apply Indicator'}</span>
                </button>

                <button
                  id="reset-pine-editor-btn"
                  onClick={() => {
                    setPineCode(PINE_SCRIPTS_PRESET);
                    setPineLogs(['Loaded preset template. Apply compilations overlay.']);
                  }}
                  className="p-1 px-2 bg-slate-900 hover:bg-slate-800 rounded text-slate-450 border border-slate-800"
                  title="Reset Presets"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB CANVAS: personal trading diary notepad */}
        {activeTab === 'notepad' && (
          <div className="w-full h-full p-4 flex flex-col space-y-2 h-full">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-bold flex items-center space-x-1.5">
                <Clipboard className="w-3.5 h-3.5" />
                <span>Traders Notebook journal (Persisted Autocache)</span>
              </span>
              <span>Saved offline</span>
            </div>

            <textarea
              id="trading-notepad-textarea"
              value={notepadText}
              onChange={(e) => setNotepadText(e.target.value)}
              placeholder="Record support breakdowns, leverage sizes or setups here..."
              className="w-full flex-grow bg-slate-900 border border-slate-900 rounded-lg p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-blue-500/30"
            />
          </div>
        )}
      </div>
    </div>
  );
};
