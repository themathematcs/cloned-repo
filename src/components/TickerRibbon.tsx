/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SymbolInfo } from '../types';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface TickerRibbonProps {
  symbols: SymbolInfo[];
  selectedSymbolId: string;
  onSelectSymbol: (id: string) => void;
}

export const TickerRibbon: React.FC<TickerRibbonProps> = ({
  symbols,
  selectedSymbolId,
  onSelectSymbol,
}) => {
  return (
    <div 
      className="w-full bg-[#1c2030] border-b border-[#2a2e39] overflow-x-auto select-none no-scrollbar flex items-center h-10 divide-x divide-[#2a2e39] select-none"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif' }}
    >
      {symbols.slice(0, 10).map((sym) => {
        const isUp = sym.change >= 0;
        const isSelected = selectedSymbolId === sym.id;
        
        return (
          <button
            key={sym.id}
            id={`ticker-ribbon-${sym.id}`}
            onClick={() => onSelectSymbol(sym.id)}
            className={`flex-shrink-0 flex items-center px-4 h-full transition-colors duration-150 text-left min-w-[150px] border-none bg-transparent cursor-pointer relative ${
              isSelected ? 'bg-[#131722]/30' : 'hover:bg-[#2a2e39]/20'
            }`}
          >
            {/* Active bottom colored line indicator */}
            {isSelected && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2962ff]" />
            )}

            <div className="flex flex-col justify-center mr-3">
              <span className={`text-[11px] font-bold tracking-wide uppercase ${isSelected ? 'text-[#2962ff]' : 'text-[#d1d4dc]'}`}>
                {sym.name}
              </span>
              <span className="text-[9px] text-[#787b86] font-medium leading-none">
                {sym.category}
              </span>
            </div>
            
            <div className="flex flex-col items-end justify-center ml-auto">
              <span className="text-xs font-mono font-medium text-slate-100">
                {sym.category === 'Forex' ? sym.currentPrice.toFixed(5) : sym.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
              <div className="flex items-center space-x-1 mt-0.5">
                {isUp ? (
                  <TrendingUp className="w-[10px] h-[10px] text-[#10b981]" />
                ) : (
                  <TrendingDown className="w-[10px] h-[10px] text-[#f43f5e]" />
                )}
                <span
                  className={`text-[9px] font-mono leading-none font-medium ${
                    isUp ? 'text-[#10b981]' : 'text-[#f43f5e]'
                  }`}
                >
                  {isUp ? '+' : ''}
                  {sym.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
