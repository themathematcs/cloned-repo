/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DrawingType } from '../types';
import {
  MousePointer,
  Slash,
  Minus,
  Square,
  Type,
  Ruler,
  Trash2,
  Brush,
} from 'lucide-react';

interface DrawingToolbarProps {
  activeTool: DrawingType;
  onSelectTool: (tool: DrawingType) => void;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  onClearDrawings: () => void;
}

const COLORS = [
  { value: '#ffffff', label: 'White' },
  { value: '#2962ff', label: 'Blue' },
  { value: '#f59e0b', label: 'Amber' },
  { value: '#10b981', label: 'Emerald' },
  { value: '#f43f5e', label: 'Coral' },
  { value: '#8b5cf6', label: 'Violet' },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  selectedColor,
  onSelectColor,
  onClearDrawings,
}) => {
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);

  const tools = [
    { type: 'none' as DrawingType, icon: MousePointer, label: 'Select Cursor' },
    { type: 'trendline' as DrawingType, icon: Slash, label: 'Trend Line' },
    { type: 'horizontal' as DrawingType, icon: Minus, label: 'Horizontal Ray' },
    { type: 'rectangle' as DrawingType, icon: Square, label: 'Rectangle' },
    { type: 'brush' as DrawingType, icon: Brush, label: 'Brush Draw' },
    { type: 'text' as DrawingType, icon: Type, label: 'Text Annotation' },
    { type: 'measure' as DrawingType, icon: Ruler, label: 'Measure %' },
  ];

  return (
    <div className="w-[45px] bg-[#1c2030] border-r border-[#2a2e39] flex flex-col items-center py-3 space-y-4 font-sans select-none z-30 shrink-0">
      {/* 1. Dynamic minimalist tools */}
      <div className="flex flex-col space-y-1 w-full items-center">
        {tools.map((t) => {
          const Icon = t.icon;
          const isActive = activeTool === t.type;
          return (
            <button
              key={t.type}
              id={`drawing-tool-${t.type}`}
              onClick={() => onSelectTool(t.type)}
              title={t.label}
              className={`w-9 h-9 flex items-center justify-center transition-colors relative group border-none bg-transparent cursor-pointer ${
                isActive
                  ? 'text-[#2962ff]'
                  : 'text-[#787b86] hover:text-[#d1d4dc] hover:bg-[#2a2e39]/30 rounded'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              
              {/* Tooltip */}
              <div className="absolute left-10 hidden group-hover:flex items-center z-50">
                <div className="bg-[#1c2030] text-[10px] text-slate-100 px-2 py-1 rounded shadow-md border border-[#2a2e39] whitespace-nowrap font-bold">
                  {t.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="w-6 border-t border-[#2a2e39]" />

      {/* 2. Premium folding color selector popover */}
      <div className="relative flex flex-col items-center">
        <button
          id="toggle-color-picker-btn"
          onClick={() => setShowColorPicker(!showColorPicker)}
          title="Active Drawing Color"
          className="w-5 h-5 rounded-full border border-[#2a2e39] cursor-pointer transition-transform hover:scale-110 shadow-inner flex items-center justify-center"
          style={{ backgroundColor: selectedColor }}
        />
        
        {showColorPicker && (
          <div className="absolute left-9 bottom-0 bg-[#1c2030] border border-[#2a2e39] p-1.5 rounded-md shadow-xl flex flex-col space-y-1.5 z-50">
            {COLORS.map((col) => {
              const isSelected = selectedColor === col.value;
              return (
                <button
                  key={col.value}
                  id={`drawing-color-${col.label}`}
                  onClick={() => {
                    onSelectColor(col.value);
                    setShowColorPicker(false);
                  }}
                  title={col.label}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform hover:scale-120 ${
                    isSelected ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#1c2030]' : ''
                  }`}
                  style={{ backgroundColor: col.value }}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-grow" />

      {/* 3. Flat Clear Button */}
      <button
        id="clear-all-drawings-btn"
        onClick={onClearDrawings}
        title="Clear All Drawings"
        className="w-9 h-9 flex items-center justify-center text-[#787b86] hover:text-rose-400 hover:bg-[#2a2e39]/20 rounded transition-colors duration-150 border-none bg-transparent cursor-pointer"
      >
        <Trash2 className="w-[18px] h-[18px]" />
      </button>
    </div>
  );
};
