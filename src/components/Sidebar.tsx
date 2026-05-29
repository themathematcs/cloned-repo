/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SymbolInfo, NewsArticle, OrderBookItem } from '../types';
import {
  List,
  Search,
  Plus,
  X,
  Bell,
  Newspaper,
  Calculator,
  TrendingUp,
  Flame,
  ArrowRightLeft,
  Volume2,
} from 'lucide-react';
import { NEWS_DATABASE } from '../data/marketData';

interface SidebarProps {
  symbols: SymbolInfo[];
  selectedSymbolId: string;
  onSelectSymbol: (id: string) => void;
  watchlistIds: string[];
  onToggleWatchlist: (id: string) => void;
  onOpenOrderPanel: (side: 'long' | 'short') => void;
}

interface AlertTrigger {
  id: string;
  symbolId: string;
  price: number;
  condition: 'above' | 'below';
  isActive: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  symbols,
  selectedSymbolId,
  onSelectSymbol,
  watchlistIds,
  onToggleWatchlist,
  onOpenOrderPanel,
}) => {
  const [activeTab, setActiveTab] = useState<'watchlist' | 'orderbook' | 'news' | 'alerts'>('watchlist');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'All' | 'Crypto' | 'Stock' | 'Forex' | 'Index'>('All');
  
  // Custom Alert state
  const [alerts, setAlerts] = useState<AlertTrigger[]>([]);
  const [alertPrice, setAlertPrice] = useState<string>('');
  const [alertCond, setAlertCond] = useState<'above' | 'below'>('above');
  const [firedAlerts, setFiredAlerts] = useState<string[]>([]);

  // Selected symbol definition
  const symbol = symbols.find((s) => s.id === selectedSymbolId) || symbols[0];

  // News matching active symbol
  const symbolNews = NEWS_DATABASE.filter((n) => n.symbolId === symbol.id);
  const generalNews = NEWS_DATABASE.filter((n) => !n.symbolId || n.symbolId !== symbol.id);
  const displayedNews = [...symbolNews, ...generalNews];

  // 1. Simulated Dynamic Order Book (updated whenever symbol changes or ticks)
  const [bids, setBids] = useState<OrderBookItem[]>([]);
  const [asks, setAsks] = useState<OrderBookItem[]>([]);

  // Alert check logic whenever prices tick
  useEffect(() => {
    alerts.forEach((al) => {
      if (al.symbolId === symbol.id && al.isActive) {
        const isTriggered =
          (al.condition === 'above' && symbol.currentPrice >= al.price) ||
          (al.condition === 'below' && symbol.currentPrice <= al.price);

        if (isTriggered) {
          // Fire alert
          setFiredAlerts((prev) => [...prev, `${al.symbolId} crossed ${al.condition} target: $${al.price}`]);
          // Mark inactive
          setAlerts((prev) => prev.map((item) => (item.id === al.id ? { ...item, isActive: false } : item)));
        }
      }
    });
  }, [symbol.currentPrice, alerts, symbol.id]);

  useEffect(() => {
    // Re-generate orderbook rows for selected ticker
    const generateOrderBook = () => {
      const isForex = symbol.category === 'Forex';
      const spread = symbol.spread;
      const baseBid = isForex ? symbol.currentPrice - spread / 2 : symbol.currentPrice - spread / 2;
      const baseAsk = isForex ? symbol.currentPrice + spread / 2 : symbol.currentPrice + spread / 2;

      const increment = isForex ? 0.0001 : symbol.category === 'Crypto' ? 1.5 : 0.15;
      const precisionMultiplier = isForex ? 100000 : 100;

      const newBids: OrderBookItem[] = [];
      const newAsks: OrderBookItem[] = [];

      let runningBidTotal = 0;
      let runningAskTotal = 0;

      for (let i = 0; i < 7; i++) {
        const bPrice = baseBid - i * increment;
        const aPrice = baseAsk + i * increment;

        // Bids sizes
        const bSize = Math.random() * (symbol.category === 'Crypto' ? 3.5 : 250) + 12;
        const aSize = Math.random() * (symbol.category === 'Crypto' ? 3.5 : 250) + 12;

        runningBidTotal += bSize;
        runningAskTotal += aSize;

        newBids.push({
          price: Number(bPrice.toFixed(isForex ? 5 : 2)),
          size: Number(bSize.toFixed(symbol.category === 'Crypto' ? 4 : 1)),
          total: Number(runningBidTotal.toFixed(1)),
        });

        newAsks.push({
          price: Number(aPrice.toFixed(isForex ? 5 : 2)),
          size: Number(aSize.toFixed(symbol.category === 'Crypto' ? 4 : 1)),
          total: Number(runningAskTotal.toFixed(1)),
        });
      }

      setBids(newBids);
      // Asks show high prices first for standard order book depth visuals
      setAsks(newAsks.reverse());
    };

    generateOrderBook();
    const interval = setInterval(generateOrderBook, 900);
    return () => clearInterval(interval);
  }, [symbol.id, symbol.currentPrice, symbol.spread]);

  // Filters search list
  const filteredSearchList = symbols.filter((sym) => {
    const matchesSearch =
      sym.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sym.fullName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = activeFilter === 'All' || sym.category === activeFilter;
    return matchesSearch && matchesCat;
  });

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = parseFloat(alertPrice);
    if (isNaN(numPrice) || numPrice <= 0) return;

    const newA: AlertTrigger = {
      id: 'alert-' + Date.now(),
      symbolId: symbol.id,
      price: numPrice,
      condition: alertCond,
      isActive: true,
    };

    setAlerts((prev) => [newA, ...prev]);
    setAlertPrice('');
  };

  const handleRemoveAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="w-80 border-l border-[#2a2e39] bg-[#1c2030] flex flex-col h-full font-sans select-none overflow-hidden z-10">
      
      {/* 1. Ticker Header Summary */}
      <div className="p-4 border-b border-[#2a2e39] space-y-3 bg-[#131722]/20">
        <div className="flex items-start justify-between">
          <div className="flex flex-col space-y-0.5">
            <span className="text-sm font-bold text-slate-100">{symbol.name}</span>
            <span className="text-[10px] text-[#787b86] font-semibold truncate max-w-[190px]">
              {symbol.fullName}
            </span>
          </div>
          
          <button
            id={`toggle-watchlist-btn-${symbol.id}`}
            onClick={() => onToggleWatchlist(symbol.id)}
            title={watchlistIds.includes(symbol.id) ? 'Remove Watchlist' : 'Add Watchlist'}
            className={`p-1.5 rounded border text-xs font-bold transition-colors cursor-pointer ${
              watchlistIds.includes(symbol.id)
                ? 'bg-[#2962ff]/10 border-[#2962ff]/30 text-[#2962ff] hover:bg-[#2962ff]/20'
                : 'bg-[#131722] border-[#2a2e39] text-[#787b86] hover:text-white'
            }`}
          >
            {watchlistIds.includes(symbol.id) ? '★ Fav' : '☆ Watch'}
          </button>
        </div>

        <div className="flex items-baseline space-x-2">
          <span className="text-xl font-mono font-black text-slate-50 tracking-tight">
            {symbol.category === 'Forex' ? symbol.currentPrice.toFixed(5) : symbol.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span
            className={`font-mono text-xs font-bold ${
              symbol.change >= 0 ? 'text-[#10b981]' : 'text-[#f43f5e]'
            }`}
          >
            {symbol.change >= 0 ? '+' : ''}
            {symbol.changePercent.toFixed(2)}%
          </span>
        </div>

        {/* Dynamic Spread progress slider */}
        <div className="space-y-1">
          <div className="flex justify-between text-[9px] text-[#787b86] uppercase tracking-widest font-bold">
            <span>Bid: {symbol.category === 'Forex' ? symbol.bid.toFixed(5) : symbol.bid.toLocaleString()}</span>
            <span>Ask: {symbol.category === 'Forex' ? symbol.ask.toFixed(5) : symbol.ask.toLocaleString()}</span>
          </div>
          <div className="h-1 bg-[#131722] rounded-full overflow-hidden flex">
            <div className="w-1/2 bg-[#f23645]/70" />
            <div className="w-1/2 bg-[#089981]/70" />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-[#787b86] pt-0.5">
            <span>Low: {symbol.low}</span>
            <span>Spread ({symbol.spread})</span>
            <span>High: {symbol.high}</span>
          </div>
        </div>

        {/* Quick order execution keys using exact TradingView green and red */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            id="order-panel-trigger-bid"
            onClick={() => onOpenOrderPanel('long')}
            className="py-1.5 rounded bg-[#089981] hover:bg-[#078670] active:scale-98 transition-all text-white text-[10px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 cursor-pointer border-none"
          >
            <TrendingUp className="w-3 h-3 text-white" />
            <span>Buy / Long</span>
          </button>
          
          <button
            id="order-panel-trigger-ask"
            onClick={() => onOpenOrderPanel('short')}
            className="py-1.5 rounded bg-[#f23645] hover:bg-[#df2c3a] active:scale-98 transition-all text-white text-[10px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 cursor-pointer border-none"
          >
            <ArrowRightLeft className="w-3 h-3 text-white" />
            <span>Sell / Short</span>
          </button>
        </div>
      </div>

      {/* 2. Side Panel Tabs Header */}
      <div className="h-9 bg-[#1c2030] border-b border-[#2a2e39] flex text-xs select-none relative font-medium text-[#787b86]">
        {[
          { id: 'watchlist', label: 'Watchlist', icon: List },
          { id: 'orderbook', label: 'DepthBook', icon: Calculator },
          { id: 'news', label: 'Catalysts', icon: Newspaper },
          { id: 'alerts', label: 'Alerts', icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSel = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`sidebar-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center space-x-1.5 hover:text-white transition-colors cursor-pointer border-none bg-transparent ${
                isSel ? 'border-b-2 border-[#2962ff] text-white bg-[#131722]/40 font-bold' : ''
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden leading-none xl:inline text-[10px] uppercase font-bold tracking-wider">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Fired Alert Toasts */}
      {firedAlerts.length > 0 && (
        <div className="bg-blue-900/90 text-white text-[10px] border-b border-blue-600 p-2 font-mono flex flex-col space-y-1 relative max-h-24 overflow-y-auto no-scrollbar animate-bounce">
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider flex items-center space-x-1">
              <Bell className="w-3 h-3 animate-ring shrink-0" />
              <span>Alert Triggered!</span>
            </span>
            <button onClick={() => setFiredAlerts([])} className="text-blue-300 hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
          {firedAlerts.map((msg, idx) => (
            <p key={`fired-${idx}`} className="text-[9px] leading-tight text-blue-100">
              {msg}
            </p>
          ))}
        </div>
      )}

      {/* 3. Tab Canvas Sections */}
      <div className="flex-grow overflow-y-auto select-none no-scrollbar">
        
        {/* TAB: Watchlist */}
        {activeTab === 'watchlist' && (
          <div className="flex flex-col h-full space-y-3 p-3">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-[#787b86]" />
              <input
                id="search-watchlist-input"
                type="text"
                placeholder="Search symbol list..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#131722] border border-[#2a2e39] rounded pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-[#787b86] focus:outline-none focus:border-[#2962ff]/60"
              />
            </div>

            {/* Quick Category filter tags */}
            <div className="flex flex-wrap gap-1 ">
              {['All', 'Crypto', 'Stock', 'Forex', 'Index'].map((cat) => (
                <button
                  key={cat}
                  id={`filter-tag-${cat}`}
                  onClick={() => setActiveFilter(cat as any)}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider hover:bg-[#2a2e39]/50 transition-colors cursor-pointer border-none ${
                    activeFilter === cat
                      ? 'bg-[#2962ff]/20 border border-[#2962ff]/40 text-blue-400 font-extrabold'
                      : 'bg-[#131722] text-[#787b86] border border-[#2a2e39]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Watchlisted/Filtered Items */}
            <div className="space-y-1 overflow-y-auto max-h-[360px] no-scrollbar">
              {filteredSearchList.map((sym) => {
                const isWatch = watchlistIds.includes(sym.id);
                const isUp = sym.change >= 0;
                const isSelected = selectedSymbolId === sym.id;

                return (
                  <div
                    key={sym.id}
                    id={`watchlist-item-row-${sym.id}`}
                    onClick={() => onSelectSymbol(sym.id)}
                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors group ${
                      isSelected
                        ? 'bg-[#131722] border-l-2 border-[#2962ff]'
                        : 'hover:bg-[#131722]/40'
                    }`}
                  >
                    <div className="flex flex-col space-y-0.5">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-bold text-slate-100">{sym.name}</span>
                        <span className="text-[8px] bg-[#131722] px-1 py-0.2 rounded text-[#787b86] uppercase font-mono tracking-wider font-extrabold border border-[#2a2e39]">
                          {sym.category}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#787b86] truncate max-w-[130px]">
                        {sym.fullName}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="flex flex-col items-end">
                        <span className="text-xs font-mono font-semibold text-slate-250">
                          {sym.category === 'Forex' ? sym.currentPrice.toFixed(4) : sym.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                        <span className={`text-[9px] font-mono ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isUp ? '+' : ''}
                          {sym.changePercent.toFixed(2)}%
                        </span>
                      </div>

                      {/* Add/remove watchlist trigger inside search results */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(sym.id);
                        }}
                        className="opacity-20 group-hover:opacity-100 p-1 hover:text-white text-slate-500 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: depth book */}
        {activeTab === 'orderbook' && (
          <div className="p-3 text-xs space-y-3 font-mono">
            <div className="flex justify-between font-bold text-[9px] text-slate-500 uppercase tracking-wider border-b border-slate-900 pb-1.5 mb-1">
              <span>Sell Matrix</span>
              <span>Size ({symbol.category === 'Crypto' ? 'Unit' : 'K'})</span>
              <span>Total cumulative</span>
            </div>

            {/* Asks (Sells) depth charts */}
            <div className="space-y-1">
              {asks.map((ask, idx) => (
                <div
                  key={`ask-${idx}`}
                  className="flex justify-between items-center relative text-[11px]"
                >
                  <div className="absolute right-0 top-0 bottom-0 bg-rose-950/20 z-0" style={{ width: `${(ask.size / 250) * 100}%` }} />
                  <span className="text-rose-400 font-semibold z-10">{ask.price}</span>
                  <span className="text-slate-400 text-right z-10">{ask.size}</span>
                  <span className="text-slate-600 text-right z-10">{ask.total}</span>
                </div>
              ))}
            </div>

            {/* High-contrast spread bar */}
            <div className="py-2 border-y border-slate-900 flex justify-between items-center bg-slate-900/10 px-2 text-[11px]">
              <span className="text-slate-400 font-bold block">Spread:</span>
              <span className="text-slate-100 font-black">{symbol.spread}</span>
              <span className="text-emerald-400 font-black">{symbol.category === 'Forex' ? symbol.currentPrice.toFixed(5) : symbol.currentPrice.toLocaleString()}</span>
            </div>

            {/* Bids (Buys) depth charts */}
            <div className="space-y-1">
              {bids.map((bid, idx) => (
                <div
                  key={`bid-${idx}`}
                  className="flex justify-between items-center relative text-[11px]"
                >
                  <div className="absolute right-0 top-0 bottom-0 bg-emerald-950/20 z-0" style={{ width: `${(bid.size / 250) * 100}%` }} />
                  <span className="text-emerald-400 font-semibold z-10">{bid.price}</span>
                  <span className="text-slate-400 text-right z-10">{bid.size}</span>
                  <span className="text-slate-600 text-right z-10">{bid.total}</span>
                </div>
              ))}
            </div>
            
            <div className="text-[8px] uppercase tracking-widest font-bold text-slate-500 text-center flex items-center justify-center space-x-1.5 bg-slate-900/20 py-1 border border-slate-900 rounded">
              <Volume2 className="w-3 h-3 text-slate-400 animate-pulse" />
              <span>Matching Core engine ticks...</span>
            </div>
          </div>
        )}

        {/* TAB: news sentiment */}
        {activeTab === 'news' && (
          <div className="p-3 space-y-3">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">
              Symbol catalysts & sentiment
            </span>
            <div className="space-y-2 max-h-[380px] overflow-y-auto no-scrollbar">
              {displayedNews.map((news) => {
                const isBull = news.sentiment === 'bullish';
                const isBear = news.sentiment === 'bearish';

                return (
                  <div
                    key={news.id}
                    id={`news-row-${news.id}`}
                    className="p-2.5 rounded-lg border border-slate-900 bg-slate-900/20 hover:bg-slate-900/40 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-blue-400 font-bold tracking-wide uppercase font-mono text-[9px]">
                        {news.source}
                      </span>
                      <span
                        className={`text-[8px] font-bold uppercase tracking-wider px-1 py-0.2 rounded border ${
                          isBull
                            ? 'bg-emerald-950/40 text-emerald-400 border-emerald-950'
                            : isBear
                            ? 'bg-rose-955/40 text-rose-400 border-rose-955'
                            : 'bg-slate-800 text-slate-350 border-slate-700'
                        }`}
                      >
                        {news.sentiment}
                      </span>
                    </div>

                    <p className="text-[11px] font-semibold text-slate-100 leading-tight">
                      {news.title}
                    </p>
                    <p className="text-[10px] text-slate-400 leading-snug">
                      {news.summary}
                    </p>
                    <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-900/20 font-mono">
                      <span>{news.category}</span>
                      <span>{new Date(news.time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: alerts */}
        {activeTab === 'alerts' && (
          <div className="p-3 space-y-4">
            <form onSubmit={handleAddAlert} className="space-y-2 bg-slate-900/30 p-2.5 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-300 font-bold block uppercase tracking-wide">
                Set active Trigger Price
              </span>
              
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id="alert-above-btn"
                  type="button"
                  onClick={() => setAlertCond('above')}
                  className={`py-1 text-[10px] rounded font-bold uppercase ${
                    alertCond === 'above' ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  Crosses Above
                </button>
                <button
                  id="alert-below-btn"
                  type="button"
                  onClick={() => setAlertCond('below')}
                  className={`py-1 text-[10px] rounded font-bold uppercase ${
                    alertCond === 'below' ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  Crosses Below
                </button>
              </div>

              <div className="flex space-x-1.5 pt-1">
                <input
                  id="alert-price-input"
                  type="number"
                  step="any"
                  placeholder={`Target, e.g. ${symbol.currentPrice}`}
                  value={alertPrice}
                  onChange={(e) => setAlertPrice(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 flex-grow font-mono"
                />
                
                <button
                  id="submit-alert-btn"
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 px-3 rounded text-white font-bold text-xs flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="space-y-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">
                Active alerts ({alerts.length})
              </span>
              {alerts.length === 0 ? (
                <div className="p-4 rounded border border-slate-900/50 text-center text-slate-500 text-[10px] leading-relaxed">
                  No active alarms. Enter price targets above to get alerted live!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {alerts.map((al) => (
                    <div
                      key={al.id}
                      className="p-2 border border-slate-900 rounded bg-slate-900/10 flex items-center justify-between font-mono text-[10px]"
                    >
                      <div className="flex items-center space-x-1.5">
                        <Flame className="w-3.5 h-3.5 text-blue-400" />
                        <span className="font-bold text-slate-205">{al.symbolId}</span>
                        <span className="text-slate-500">{al.condition === 'above' ? '≥' : '≤'}</span>
                        <span className="text-slate-105 font-bold">{al.price}</span>
                      </div>

                      <button
                        onClick={() => handleRemoveAlert(al.id)}
                        className="text-slate-500 hover:text-rose-400 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
