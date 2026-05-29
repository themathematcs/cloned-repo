/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Candle, Timeframe, Drawing, DrawingType, IndicatorSettings } from '../types';
import { ZoomIn, ZoomOut, MoveLeft, MoveRight, HelpCircle } from 'lucide-react';

interface ChartContainerProps {
  candles: Candle[];
  symbolId: string;
  timeframe: Timeframe;
  activeTool: DrawingType;
  selectedColor: string;
  drawings: Drawing[];
  onAddDrawing: (drawing: Drawing) => void;
  indicatorSettings: IndicatorSettings;
  setIndicatorSettings: React.Dispatch<React.SetStateAction<IndicatorSettings>>;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  candles,
  symbolId,
  timeframe,
  activeTool,
  selectedColor,
  drawings,
  onAddDrawing,
  indicatorSettings,
  setIndicatorSettings,
}) => {
  // Chart panning index & columns limit state
  const [visibleCount, setVisibleCount] = useState<number>(60);
  const [scrollIndex, setScrollIndex] = useState<number>(0); 
  const [hoveredCandle, setHoveredCandle] = useState<{ candle: Candle; index: number } | null>(null);
  
  // Drawings states
  const [isDrawingInProgress, setIsDrawingInProgress] = useState<boolean>(false);
  const [drawStartPoint, setDrawStartPoint] = useState<{ x: number; y: number; time: string; price: number } | null>(null);
  const [currentDrawPoint, setCurrentDrawPoint] = useState<{ x: number; y: number; price: number } | null>(null);
  const [brushPoints, setBrushPoints] = useState<{ x: number; y: number }[]>([]);

  // Canvas layers references
  const containerRef = useRef<HTMLDivElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  // Dynamic layout dimension observer
  const [rect, setRect] = useState({ width: 800, height: 420 });

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setRect({ width: Math.max(200, width), height: Math.max(150, height) });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Filter visible subset of candles based on zoom and scroll settings
  const totalCandles = candles.length;
  const clampedVisibleCount = Math.min(visibleCount, totalCandles);
  const maxScrollIndex = Math.max(0, totalCandles - clampedVisibleCount);
  const effectiveScroll = Math.min(scrollIndex, maxScrollIndex);

  const startIdx = Math.max(0, totalCandles - clampedVisibleCount - effectiveScroll);
  const endIdx = Math.min(totalCandles, startIdx + clampedVisibleCount);
  const visibleCandles = useMemo(() => candles.slice(startIdx, endIdx), [candles, startIdx, endIdx]);

  // Layout calculations matching TradingView's exact proportion bounds
  const showRsiPane = indicatorSettings.showRsi;
  const showMacdPane = indicatorSettings.showMacd;

  let priceHeight = rect.height * 0.7;
  let volumeHeight = rect.height * 0.12;
  let subPaneHeight = rect.height * 0.15;

  if (showRsiPane && showMacdPane) {
    priceHeight = rect.height * 0.52;
    volumeHeight = rect.height * 0.10;
    subPaneHeight = rect.height * 0.14;
  } else if (showRsiPane || showMacdPane) {
    priceHeight = rect.height * 0.62;
    volumeHeight = rect.height * 0.11;
    subPaneHeight = rect.height * 0.16;
  }

  // Calculate high/low bounds of visible domain to auto-fit price axes
  const { minPrice, maxPrice, maxVolume } = useMemo(() => {
    let maxP = -Infinity;
    let minP = Infinity;
    let maxV = -Infinity;

    visibleCandles.forEach((c) => {
      if (c.high > maxP) maxP = c.high;
      if (c.low < minP) minP = c.low;
      if (c.volume > maxV) maxV = c.volume;

      if (indicatorSettings.showSma && c.sma !== undefined) {
        if (c.sma > maxP) maxP = c.sma;
        if (c.sma < minP) minP = c.sma;
      }
      if (indicatorSettings.showEma && c.ema !== undefined) {
        if (c.ema > maxP) maxP = c.ema;
        if (c.ema < minP) minP = c.ema;
      }
      if (indicatorSettings.showBb && c.upperBB !== undefined && c.lowerBB !== undefined) {
        if (c.upperBB > maxP) maxP = c.upperBB;
        if (c.lowerBB < minP) minP = c.lowerBB;
      }
    });

    if (maxP === -Infinity) maxP = 100;
    if (minP === Infinity) minP = 0;
    if (maxV === -Infinity) maxV = 100;

    // Apply pad padding to scale candles away from borders
    const priceDiff = maxP - minP;
    maxP += priceDiff * 0.08;
    minP -= priceDiff * 0.08;

    return { minPrice: minP, maxPrice: maxP, maxVolume: maxV };
  }, [visibleCandles, indicatorSettings]);

  // Transform coordinates mappings
  const rightXMargin = 78;
  const leftXMargin = 8;
  const usableWidth = rect.width - leftXMargin - rightXMargin;
  const candleSpacing = usableWidth / clampedVisibleCount;
  const candleW = Math.max(1.5, candleSpacing * 0.68);

  const getPriceY = (price: number) => {
    const ratio = (price - minPrice) / (maxPrice - minPrice);
    return priceHeight - ratio * priceHeight + 10;
  };

  const getPriceFromY = (y: number) => {
    const adjustedY = y - 10;
    const ratio = (priceHeight - adjustedY) / priceHeight;
    return minPrice + ratio * (maxPrice - minPrice);
  };

  const getCandleX = (visibleIndex: number) => {
    return leftXMargin + visibleIndex * candleSpacing + candleSpacing / 2;
  };

  const findClosestCandleTime = (x: number): string | null => {
    const adjustedX = x - leftXMargin;
    const idx = Math.floor(adjustedX / candleSpacing);
    if (idx >= 0 && idx < visibleCandles.length) {
      return visibleCandles[idx].time;
    }
    return null;
  };

  // Re-draw main chart background layers reactively
  const drawMainChart = () => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // Workspace Background
    ctx.fillStyle = '#131722';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Background horizontal price lines
    ctx.strokeStyle = '#2a2e39';
    ctx.lineWidth = 0.5;

    const divisions = 6;
    for (let i = 0; i < divisions; i++) {
      const pct = 0.1 + (0.8 * i) / (divisions - 1);
      const val = minPrice + (maxPrice - minPrice) * pct;
      const y = getPriceY(val);

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(leftXMargin, y);
      ctx.lineTo(rect.width - rightXMargin, y);
      ctx.stroke();
      ctx.setLineDash([]); // solid reset

      // Price labels
      ctx.fillStyle = '#c1c4cd';
      ctx.font = '10px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
      ctx.textBaseline = 'middle';
      const label = symbolId.includes('EUR') || symbolId.includes('JPY')
        ? val.toFixed(5)
        : val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      ctx.fillText(label, rect.width - rightXMargin + 6, y);
    }

    // Right track border separation line
    ctx.beginPath();
    ctx.strokeStyle = '#2a2e39';
    ctx.moveTo(rect.width - rightXMargin, 0);
    ctx.lineTo(rect.width - rightXMargin, rect.height);
    ctx.stroke();

    // Bollinger corridor
    if (indicatorSettings.showBb) {
      const upperPoints: { x: number; y: number }[] = [];
      const lowerPoints: { x: number; y: number }[] = [];

      visibleCandles.forEach((c, idx) => {
        if (c.upperBB !== undefined && c.lowerBB !== undefined) {
          const x = getCandleX(idx);
          upperPoints.push({ x, y: getPriceY(c.upperBB) });
          lowerPoints.unshift({ x, y: getPriceY(c.lowerBB) });
        }
      });

      if (upperPoints.length > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.04)';
        ctx.beginPath();
        ctx.moveTo(upperPoints[0].x, upperPoints[0].y);
        upperPoints.forEach(p => ctx.lineTo(p.x, p.y));
        lowerPoints.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.fill();

        // Upper and lower bands bounds outline
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        upperPoints.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();

        ctx.beginPath();
        lowerPoints.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
    }

    // Standard Candles & Volume Overlay details matching TradingView guidelines
    visibleCandles.forEach((c, idx) => {
      const xCoord = getCandleX(idx);
      const isBullish = c.close >= c.open;
      const bodyColor = isBullish ? '#089981' : '#f23645';

      const oY = getPriceY(c.open);
      const cY = getPriceY(c.close);
      const hY = getPriceY(c.high);
      const lY = getPriceY(c.low);

      const rectY = Math.min(oY, cY);
      const rectH = Math.max(1, Math.abs(cY - oY));

      // Center wick
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(xCoord, hY);
      ctx.lineTo(xCoord, lY);
      ctx.stroke();

      // Real Body
      ctx.fillStyle = bodyColor;
      ctx.fillRect(xCoord - candleW / 2, rectY, candleW, rectH);

      // Institutional candle borders
      ctx.strokeStyle = isBullish ? '#047a67' : '#cf2533';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(xCoord - candleW / 2, rectY, candleW, rectH);

      // Volume bars embedded below
      const volPaneTop = priceHeight + 10;
      const volH = (c.volume / maxVolume) * volumeHeight;
      const volY = volPaneTop + volumeHeight - volH;
      ctx.fillStyle = isBullish ? 'rgba(8, 153, 129, 0.22)' : 'rgba(242, 54, 69, 0.22)';
      ctx.fillRect(xCoord - candleW / 1.7, volY, candleW * 1.1, volH);
    });

    // Technical indicator: SMA Line Overlay
    if (indicatorSettings.showSma) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let active = false;
      visibleCandles.forEach((c, idx) => {
        if (c.sma !== undefined) {
          const x = getCandleX(idx);
          const y = getPriceY(c.sma);
          if (!active) {
            ctx.moveTo(x, y);
            active = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.setLineDash([]);
      ctx.stroke();
    }

    // Technical indicator: EMA Line Overlay
    if (indicatorSettings.showEma) {
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let active = false;
      visibleCandles.forEach((c, idx) => {
        if (c.ema !== undefined) {
          const x = getCandleX(idx);
          const y = getPriceY(c.ema);
          if (!active) {
            ctx.moveTo(x, y);
            active = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();
    }

    // Render static and drawings overlays
    drawings.forEach((draw) => {
      const resolvedPoints = draw.points.map((pt) => {
        const vIdx = visibleCandles.findIndex((v) => v.time === pt.time);
        if (vIdx === -1) {
          const fullIdx = candles.findIndex((c) => c.time === pt.time);
          if (fullIdx !== -1) {
            const offset = fullIdx - startIdx;
            return { x: getCandleX(offset), y: getPriceY(pt.price) };
          }
          return { x: -100, y: -100 };
        }
        return { x: getCandleX(vIdx), y: getPriceY(pt.price) };
      }).filter(p => p.x !== -100);

      if (resolvedPoints.length === 0) return;

      ctx.strokeStyle = draw.color;
      ctx.lineWidth = draw.width || 1.5;

      if (draw.type === 'trendline' && resolvedPoints.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(resolvedPoints[0].x, resolvedPoints[0].y);
        ctx.lineTo(resolvedPoints[1].x, resolvedPoints[1].y);
        ctx.stroke();
      }

      if (draw.type === 'horizontal') {
        const levelY = getPriceY(draw.points[0].price);
        ctx.beginPath();
        ctx.setLineDash([4, 2]);
        ctx.moveTo(0, levelY);
        ctx.lineTo(rect.width - rightXMargin, levelY);
        ctx.stroke();
        ctx.setLineDash([]);

        // price tag flag
        ctx.fillStyle = draw.color;
        ctx.beginPath();
        ctx.roundRect(rect.width - rightXMargin + 2, levelY - 8, 55, 16, 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 9px monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(draw.points[0].price.toFixed(symbolId === 'EURUSD' ? 4 : 1), rect.width - rightXMargin + 6, levelY);
      }

      if (draw.type === 'rectangle' && resolvedPoints.length >= 2) {
        const rx = Math.min(resolvedPoints[0].x, resolvedPoints[1].x);
        const ry = Math.min(resolvedPoints[0].y, resolvedPoints[1].y);
        const rw = Math.abs(resolvedPoints[1].x - resolvedPoints[0].x);
        const rh = Math.abs(resolvedPoints[1].y - resolvedPoints[0].y);

        ctx.fillStyle = draw.color + '18';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
      }

      if (draw.type === 'brush') {
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(resolvedPoints[0].x, resolvedPoints[0].y);
        resolvedPoints.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.stroke();
        ctx.lineCap = 'butt';
      }

      if (draw.type === 'text' && resolvedPoints.length > 0) {
        ctx.fillStyle = draw.color;
        ctx.beginPath();
        ctx.arc(resolvedPoints[0].x, resolvedPoints[0].y, 4, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = draw.color;
        ctx.fillStyle = '#1c2030';
        const txtWidth = draw.text ? draw.text.length * 6 + 12 : 50;
        ctx.fillRect(resolvedPoints[0].x + 6, resolvedPoints[0].y - 10, txtWidth, 18);
        ctx.strokeRect(resolvedPoints[0].x + 6, resolvedPoints[0].y - 10, txtWidth, 18);

        ctx.fillStyle = '#d1d4dc';
        ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(draw.text || '', resolvedPoints[0].x + 12, resolvedPoints[0].y);
      }

      if (draw.type === 'measure' && resolvedPoints.length >= 2) {
        const rx = resolvedPoints[0].x;
        const ry = resolvedPoints[0].y;
        const targetX = resolvedPoints[1].x;
        const targetY = resolvedPoints[1].y;

        const priceChgVal = draw.points[1].price - draw.points[0].price;
        const priceChgPct = (priceChgVal / draw.points[0].price) * 105;
        const isBull = priceChgVal >= 0;
        const fillColor = isBull ? 'rgba(8, 153, 129, 0.12)' : 'rgba(242, 54, 69, 0.12)';
        const strokeColor = isBull ? '#089981' : '#f23645';

        ctx.fillStyle = fillColor;
        ctx.fillRect(Math.min(rx, targetX), Math.min(ry, targetY), Math.abs(targetX - rx), Math.abs(targetY - ry));
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.min(rx, targetX), Math.min(ry, targetY), Math.abs(targetX - rx), Math.abs(targetY - ry));

        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();

        // Overlay Summary card
        const cx = (rx + targetX) / 2;
        const cy = (ry + targetY) / 2;
        ctx.fillStyle = '#1c2030';
        ctx.strokeStyle = strokeColor;
        ctx.fillRect(cx - 50, cy - 18, 100, 32);
        ctx.strokeRect(cx - 50, cy - 18, 100, 32);

        ctx.fillStyle = isBull ? '#089981' : '#f23645';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${isBull ? '▲' : '▼'} ${priceChgPct.toFixed(2)}%`, cx, cy - 6);
        ctx.fillStyle = '#787b86';
        ctx.font = '8px -apple-system, BlinkMacSystemFont, sans-serif';
        const barsSpan = Math.abs(candles.findIndex(c => c.time === draw.points[1].time) - candles.findIndex(c => c.time === draw.points[0].time)) || 0;
        ctx.fillText(`${barsSpan} bars`, cx, cy + 8);
        ctx.textAlign = 'left';
      }
    });

    // 8. RSI Subpane
    if (showRsiPane) {
      const paneY = priceHeight + volumeHeight + 25;
      ctx.strokeStyle = '#2a2e39';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, paneY);
      ctx.lineTo(rect.width - rightXMargin, paneY);
      ctx.stroke();

      const r70 = paneY + subPaneHeight * 0.3;
      const r50 = paneY + subPaneHeight * 0.5;
      const r30 = paneY + subPaneHeight * 0.7;

      ctx.strokeStyle = '#2a2e39';
      ctx.lineWidth = 0.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(leftXMargin, r70); ctx.lineTo(rect.width - rightXMargin, r70);
      ctx.moveTo(leftXMargin, r50); ctx.lineTo(rect.width - rightXMargin, r50);
      ctx.moveTo(leftXMargin, r30); ctx.lineTo(rect.width - rightXMargin, r30);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(129, 140, 248, 0.03)';
      ctx.fillRect(leftXMargin, r70, rect.width - rightXMargin - leftXMargin, r30 - r70);

      // Labels
      ctx.fillStyle = '#787b86';
      ctx.font = '8px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('70.0', rect.width - rightXMargin + 6, r70);
      ctx.fillText('50.0', rect.width - rightXMargin + 6, r50);
      ctx.fillText('30.0', rect.width - rightXMargin + 6, r30);

      ctx.fillStyle = '#818cf8';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('RSI (14)', leftXMargin + 4, paneY + 12);

      // RSI path draw
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      let active = false;
      visibleCandles.forEach((c, idx) => {
        if (c.rsi !== undefined) {
          const x = getCandleX(idx);
          const y = paneY + subPaneHeight - (c.rsi / 100) * subPaneHeight;
          if (!active) {
            ctx.moveTo(x, y);
            active = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();
    }

    // 9. MACD Subpane
    if (showMacdPane) {
      const paneY = priceHeight + volumeHeight + 25 + (showRsiPane ? subPaneHeight + 15 : 0);
      ctx.strokeStyle = '#2a2e39';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, paneY);
      ctx.lineTo(rect.width - rightXMargin, paneY);
      ctx.stroke();

      const macdZero = paneY + subPaneHeight / 2;
      ctx.strokeStyle = '#2a2e39';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(leftXMargin, macdZero);
      ctx.lineTo(rect.width - rightXMargin, macdZero);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('MACD (12, 26, 9)', leftXMargin + 4, paneY + 12);

      // Histograms Columns
      visibleCandles.forEach((c, idx) => {
        if (c.macdHist !== undefined) {
          const x = getCandleX(idx);
          const halfH = subPaneHeight / 2;
          const barVal = (c.macdHist / 25) * halfH;
          const hH = Math.min(halfH - 2, Math.max(-halfH + 2, barVal));

          const barY = macdZero - Math.max(0, hH);
          const barHeight = Math.abs(hH);
          ctx.fillStyle = c.macdHist >= 0 ? 'rgba(8, 153, 129, 0.65)' : 'rgba(242, 54, 69, 0.65)';
          ctx.fillRect(x - candleW / 2, barY, candleW, Math.max(0.8, barHeight));
        }
      });

      // MACD Line (Blue)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      let activeMacd = false;
      visibleCandles.forEach((c, idx) => {
        if (c.macd !== undefined) {
          const x = getCandleX(idx);
          const y = macdZero - (c.macd / 25) * (subPaneHeight / 2);
          if (!activeMacd) {
            ctx.moveTo(x, y);
            activeMacd = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();

      // Signal Line (Orange)
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      let activeSignal = false;
      visibleCandles.forEach((c, idx) => {
        if (c.macdSignal !== undefined) {
          const x = getCandleX(idx);
          const y = macdZero - (c.macdSignal / 25) * (subPaneHeight / 2);
          if (!activeSignal) {
            ctx.moveTo(x, y);
            activeSignal = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();
    }
  };

  // Re-draw main chart canvas when data or settings update
  useEffect(() => {
    drawMainChart();
  }, [visibleCandles, indicatorSettings, drawings, rect, isDrawingInProgress, drawStartPoint, currentDrawPoint, brushPoints, candles]);

  // 10. Smooth 60 FPS Decoupled Mouse Overlay tracker logic
  const drawOverlay = (mouseX: number, mouseY: number) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fast clear overlay context
    ctx.clearRect(0, 0, rect.width, rect.height);

    if (mouseX === -1 || mouseY === -1) return;

    // Dash crosshair coordinate tracking
    ctx.strokeStyle = '#5d606b';
    ctx.lineWidth = 0.8;
    ctx.setLineDash([3, 4]);

    // Horizontal track line
    ctx.beginPath();
    ctx.moveTo(leftXMargin, mouseY);
    ctx.lineTo(rect.width - rightXMargin, mouseY);
    ctx.stroke();

    // Map horizontal X coord to nearest visible candle
    const adjustedX = mouseX - leftXMargin;
    const idx = Math.min(Math.max(0, Math.floor(adjustedX / candleSpacing)), visibleCandles.length - 1);
    const xCoord = getCandleX(idx);

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(xCoord, 0);
    ctx.lineTo(xCoord, rect.height);
    ctx.stroke();
    ctx.setLineDash([]); // Reset solid

    // Draw Price axis bubble flag in royal blue on the right pane margin
    if (mouseY <= priceHeight + 10) {
      const valPrice = getPriceFromY(mouseY);
      const strPrice = symbolId.includes('EUR') || symbolId.includes('JPY')
        ? valPrice.toFixed(5)
        : valPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      ctx.fillStyle = '#2962ff'; // Royal institutional blue bubble
      ctx.beginPath();
      ctx.roundRect(rect.width - rightXMargin + 2, mouseY - 8, 72, 16, 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(strPrice, rect.width - rightXMargin + 6, mouseY);
    }

    // Draw Time coordinate bubble flag on bottom axis
    const targetCandle = visibleCandles[idx];
    if (targetCandle) {
      const activeDate = new Date(targetCandle.time);
      const strTime = activeDate.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) + '  ' + activeDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

      const bubbleY = rect.height - 18;
      ctx.fillStyle = '#1c2030';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 0.8;

      const textW = ctx.measureText(strTime).width + 12;
      ctx.beginPath();
      ctx.roundRect(xCoord - textW / 2, bubbleY - 1, textW, 16, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d1d4dc';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(strTime, xCoord, bubbleY + 12);
      ctx.textAlign = 'left'; // reset standard
    }
  };

  // Mouse interaction callbacks
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const clientRect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - clientRect.left;
    const mouseY = e.clientY - clientRect.top;

    // Trigger overlay drawing
    drawOverlay(mouseX, mouseY);

    // Track state of hovered candlesticks to update indicators legend
    const adjustedX = mouseX - leftXMargin;
    const candleIndexFloor = Math.floor(adjustedX / candleSpacing);
    if (candleIndexFloor >= 0 && candleIndexFloor < visibleCandles.length) {
      setHoveredCandle({
        candle: visibleCandles[candleIndexFloor],
        index: startIdx + candleIndexFloor,
      });
    }

    // Coordinate ongoing drawings additions
    if (activeTool !== 'none' && mouseY <= priceHeight + 10) {
      const livePrice = getPriceFromY(mouseY);
      setCurrentDrawPoint({ x: mouseX, y: mouseY, price: livePrice });

      if (isDrawingInProgress && activeTool === 'brush') {
        setBrushPoints(prev => [...prev, { x: mouseX, y: mouseY }]);
      }
    }
  };

  const handleMouseLeave = () => {
    const canvas = overlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, rect.width, rect.height);
    }
    setHoveredCandle(null);
    if (activeTool !== 'brush') {
      setIsDrawingInProgress(false);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool === 'none') return;
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const clientRect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - clientRect.left;
    const mouseY = e.clientY - clientRect.top;

    if (mouseY > priceHeight + 10) return;

    const adjustedX = mouseX - leftXMargin;
    const index = Math.min(Math.max(0, Math.floor(adjustedX / candleSpacing)), visibleCandles.length - 1);
    const time = visibleCandles[index].time;
    const priceVal = getPriceFromY(mouseY);

    if (!isDrawingInProgress) {
      setIsDrawingInProgress(true);
      setDrawStartPoint({ x: mouseX, y: mouseY, time, price: priceVal });
      if (activeTool === 'brush') {
        setBrushPoints([{ x: mouseX, y: mouseY }]);
      }
    } else {
      if (activeTool !== 'brush') {
        // Complete straight lines or rectangles
        completeDrawing(time, priceVal);
      }
    }
  };

  const handleMouseUp = () => {
    if (activeTool === 'brush' && isDrawingInProgress && drawStartPoint && brushPoints.length > 0) {
      const midIdx = Math.floor(visibleCandles.length / 2);
      const baselineTime = visibleCandles[midIdx].time;

      const newD: Drawing = {
        id: 'draw-' + Date.now(),
        type: 'brush',
        points: brushPoints.map(p => ({
          time: findClosestCandleTime(p.x) ?? baselineTime,
          price: getPriceFromY(p.y),
        })),
        color: selectedColor,
        width: 2.2,
      };
      onAddDrawing(newD);
      setIsDrawingInProgress(false);
      setBrushPoints([]);
    }
  };

  const completeDrawing = (endTime: string, endPrice: number) => {
    if (!drawStartPoint) return;

    let pointsArr = [
      { time: drawStartPoint.time, price: drawStartPoint.price },
      { time: endTime, price: endPrice },
    ];

    if (activeTool === 'horizontal') {
      pointsArr = [
        { time: visibleCandles[0].time, price: drawStartPoint.price },
        { time: visibleCandles[visibleCandles.length - 1].time, price: drawStartPoint.price },
      ];
    }

    let customText: string | undefined = undefined;
    if (activeTool === 'text') {
      const resp = window.prompt('Enter chart annotation node:');
      if (!resp) {
        setIsDrawingInProgress(false);
        setDrawStartPoint(null);
        return;
      }
      customText = resp;
    }

    const newDrawing: Drawing = {
      id: 'draw-' + Date.now(),
      type: activeTool,
      points: pointsArr,
      color: selectedColor,
      width: 1.8,
      text: customText,
    };

    onAddDrawing(newDrawing);
    setIsDrawingInProgress(false);
    setDrawStartPoint(null);
  };

  const activeHoverData = hoveredCandle ? hoveredCandle.candle : visibleCandles[visibleCandles.length - 1];

  return (
    <div ref={containerRef} className="flex flex-col bg-[#131722] border-b border-[#2a2e39] overflow-hidden font-sans select-none relative flex-grow selection:bg-none">
      
      {/* 1. Header toolbar controls */}
      <div className="h-9 bg-[#1c2030] border-b border-[#2a2e39] flex items-center justify-between px-4 text-xs select-none">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5 py-0.5 px-1.5 ">
            <span className="font-bold text-[#d1d4dc]">{symbolId}</span>
            <span className="text-[#bfbfbf] font-mono text-[9px] uppercase tracking-wider">{timeframe}</span>
          </div>

          <div className="h-4 w-px bg-slate-90s bg-[#2a2e39]" />

          {/* Quick Indicator toggles with TradingView theme styling */}
          <div className="flex items-center space-x-3 text-slate-400">
            <label className="flex items-center space-x-1 hover:text-slate-200 cursor-pointer text-[#787b86]">
              <input
                id="checkbox-sma"
                type="checkbox"
                checked={indicatorSettings.showSma}
                onChange={(e) => setIndicatorSettings(prev => ({ ...prev, showSma: e.target.checked }))}
                className="rounded accent-blue-500 bg-slate-950 border-slate-800"
              />
              <span className="text-[10px] font-bold uppercase font-mono tracking-wide">SMA</span>
            </label>
            <label className="flex items-center space-x-1 hover:text-slate-200 cursor-pointer text-[#787b86]">
              <input
                id="checkbox-ema"
                type="checkbox"
                checked={indicatorSettings.showEma}
                onChange={(e) => setIndicatorSettings(prev => ({ ...prev, showEma: e.target.checked }))}
                className="rounded accent-blue-500 bg-slate-950 border-slate-800"
              />
              <span className="text-[10px] font-bold uppercase font-mono tracking-wide">EMA</span>
            </label>
            <label className="flex items-center space-x-1 hover:text-slate-200 cursor-pointer text-[#787b86]">
              <input
                id="checkbox-bb"
                type="checkbox"
                checked={indicatorSettings.showBb}
                onChange={(e) => setIndicatorSettings(prev => ({ ...prev, showBb: e.target.checked }))}
                className="rounded accent-blue-500 bg-slate-950 border-slate-800"
              />
              <span className="text-[10px] font-bold uppercase font-mono tracking-wide">BB</span>
            </label>
            <label className="flex items-center space-x-1 hover:text-slate-200 cursor-pointer text-[#787b86]">
              <input
                id="checkbox-rsi"
                type="checkbox"
                checked={indicatorSettings.showRsi}
                onChange={(e) => setIndicatorSettings(prev => ({ ...prev, showRsi: e.target.checked }))}
                className="rounded accent-blue-500 bg-slate-950 border-slate-800"
              />
              <span className="text-[10px] font-bold uppercase font-mono tracking-wide">RSI</span>
            </label>
            <label className="flex items-center space-x-1 hover:text-slate-200 cursor-pointer text-[#787b86]">
              <input
                id="checkbox-macd"
                type="checkbox"
                checked={indicatorSettings.showMacd}
                onChange={(e) => setIndicatorSettings(prev => ({ ...prev, showMacd: e.target.checked }))}
                className="rounded accent-blue-500 bg-slate-955 border-slate-800"
              />
              <span className="text-[10px] font-bold uppercase font-mono tracking-wide">MACD</span>
            </label>
          </div>
        </div>

        {/* Legend stats overlay */}
        <div className="flex items-center space-x-2 font-mono text-[10px] text-[#787b86] font-bold hidden md:flex">
          {activeHoverData && (
            <>
              <span>O <em className="text-[#d1d4dc] normal-case not-italic">{activeHoverData.open}</em></span>
              <span>H <em className="text-[#089981] normal-case not-italic">{activeHoverData.high}</em></span>
              <span>L <em className="text-[#f23645] normal-case not-italic">{activeHoverData.low}</em></span>
              <span>C <em className="text-[#d1d4dc] normal-case not-italic">{activeHoverData.close}</em></span>
              <span className="hidden lg:inline">V <em className="text-slate-350 normal-case not-italic">{activeHoverData.volume.toLocaleString()}</em></span>
            </>
          )}
        </div>
      </div>

      {/* 2. Double Canvas Viewports */}
      <div className="relative flex-grow w-full h-full cursor-crosshair overflow-hidden">
        {/* Underlay Main Background Candles & Indicators Canvas */}
        <canvas
          ref={mainCanvasRef}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: rect.width + 'px',
            height: rect.height + 'px',
            zIndex: 1,
          }}
        />

        {/* Smooth 60 FPS Decoupled Overlay Crosshair Canvas */}
        <canvas
          ref={overlayCanvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: rect.width + 'px',
            height: rect.height + 'px',
            zIndex: 2,
            background: 'transparent',
          }}
        />
      </div>

      {/* 3. Base bottom axis navigation bar controls */}
      <div className="h-10 bg-[#1c2030] border-t border-[#2a2e39] flex items-center justify-between px-4 select-none">
        <div className="flex items-center space-x-2">
          <button
            id="chart-nav-left"
            onClick={() => setScrollIndex((s) => Math.min(s + 3, maxScrollIndex))}
            disabled={scrollIndex >= maxScrollIndex}
            title="Scroll Back in Time"
            className="p-1 px-1.5 bg-[#131722] rounded border border-[#2a2e39] text-[#787b86] hover:text-[#d1d4dc] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <MoveLeft className="w-3.5 h-3.5" />
          </button>

          <button
            id="chart-nav-right"
            onClick={() => setScrollIndex((s) => Math.max(0, s - 3))}
            disabled={scrollIndex <= 0}
            title="Scroll to Live Frame"
            className="p-1 px-1.5 bg-[#131722] rounded border border-[#2a2e39] text-[#787b86] hover:text-[#d1d4dc] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <MoveRight className="w-3.5 h-3.5" />
          </button>

          <span className="text-[10px] text-slate-500 font-mono select-none">
            Scale: Auto
          </span>
        </div>

        {/* Column Width / Zoom multipliers */}
        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-1.5 mr-2">
            <span className="text-[10px] text-zinc-550 uppercase font-semibold">Columns:</span>
            <span className="text-[10px] text-zinc-300 font-mono font-bold bg-[#131722] px-1 px-1 rounded border border-[#2a2e39]">{clampedVisibleCount}</span>
          </div>

          <button
            id="chart-zoom-out"
            onClick={() => setVisibleCount((v) => Math.min(v + 10, 110))}
            title="Zoom Out / Show More Bars"
            className="p-1 bg-[#131722] rounded border border-[#2a2e39] text-[#787b86] hover:text-[#d1d4dc] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            id="chart-zoom-in"
            onClick={() => setVisibleCount((v) => Math.max(v - 10, 20))}
            title="Zoom In / Expand Bars spacing"
            className="p-1 bg-[#131722] rounded border border-[#2a2e39] text-[#787b86] hover:text-[#d1d4dc] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#2a2e39]" />

          {/* Quick zoom ranges shortcuts */}
          <div className="hidden md:flex space-x-1">
            {[
              { label: '30 Bars', count: 30 },
              { label: '60 Bars', count: 60 },
              { label: '90 Bars', count: 90 },
            ].map((rng) => (
              <button
                key={rng.label}
                id={`chart-shortcut-${rng.label}`}
                onClick={() => {
                  setVisibleCount(rng.count);
                  setScrollIndex(0);
                }}
                className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider hover:bg-[#2a2e39] transition-colors cursor-pointer ${
                  visibleCount === rng.count && scrollIndex === 0
                    ? 'bg-blue-600 border-none text-white font-extrabold'
                    : 'bg-[#131722] text-[#787b86] border border-[#2a2e39]'
                }`}
              >
                {rng.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
