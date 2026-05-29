/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Set up server-side Gemini client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Enable JSON parsing inside APIs
app.use(express.json());

// API endpoints: Mock database tracking tickers during memory lifetime
let onlineTickers = [
  { id: 'BTCUSD', price: 88450.25 },
  { id: 'ETHUSD', price: 3192.40 },
  { id: 'SOLUSD', price: 178.65 },
  { id: 'AAPL', price: 180.95 },
  { id: 'TSLA', price: 228.45 },
  { id: 'NVDA', price: 878.90 },
];

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// AI copilot technical analysis endpoint using Gemini + Google Search Grounding
app.post('/api/gemini/analyze', async (req, res) => {
  const { symbolId, fullName, currentPrice, timeframe, candleOverview, rsi, macd, indicatorsOverview } = req.body;

  if (!ai) {
    return res.status(403).json({
      error: 'Gemini API key is not configured. Please supply GEMINI_API_KEY in the Secrets editor to enable the AI Technical Copilot.',
    });
  }

  try {
    const prompt = `
      You are the ultimate pro financial market technical strategist, performing a pro-grade chart analysis for Symbol: "${symbolId}" (${fullName}).
      Here is the current chart telemetry:
      - Current Price: ${currentPrice}
      - Selected Chart Timeframe: ${timeframe}
      - General Technical Indicators Status: ${indicatorsOverview || 'Default (SMA, EMA, Bollinger Bands, MACD, RSI)'}
      - Recent Candlestick behavior is given as: ${candleOverview || 'Varying trading volume with structural peaks and troughs.'}

      Perform a fast Web Search using googleSearch grounding to look for the absolute freshest breaking news, catalysts, earnings triggers, developer releases, or macroeconomic conditions impacting "${symbolId}" specifically around May 2026.

      Synthesize this news and the chart telemetry into a complete trading briefing. Specifically structure your analysis as a beautiful JSON block matching this exact TypeScript interface:
      {
        "trend": "highly-bullish" | "bullish" | "neutral" | "bearish" | "highly-bearish",
        "technicalRating": "Strong Buy" | "Buy" | "Hold" | "Sell" | "Strong Sell",
        "keyMetrics": {
          "support": "Key support price layer",
          "resistance": "Key resistance price layer",
          "rsiCondition": "e.g., Neutral, Overbought, Oversold with brief commentary",
          "patternDetected": "Identified chart/candlestick patterns"
        },
        "summary": "1-2 paragraphs of highly professional strategy explanation combining technical setup with the breaking search grounded news",
        "newsGrounding": ["Array of actual verified source URLs or headlines retrieved via Search"]
      }

      Deliver the response STRICTLY as an object of valid, parseable JSON only. Do not wrap it in markdown codeblocks like \`\`\`json. Return pure raw JSON response structure.
    `;

    // Make content call
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trend: { type: Type.STRING },
            technicalRating: { type: Type.STRING },
            keyMetrics: {
              type: Type.OBJECT,
              properties: {
                support: { type: Type.STRING },
                resistance: { type: Type.STRING },
                rsiCondition: { type: Type.STRING },
                patternDetected: { type: Type.STRING },
              },
              required: ['support', 'resistance', 'rsiCondition', 'patternDetected'],
            },
            summary: { type: Type.STRING },
            newsGrounding: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['trend', 'technicalRating', 'keyMetrics', 'summary', 'newsGrounding'],
        },
      },
    });

    const text = response.text?.trim() || '{}';
    let analysisResult = {};
    try {
      analysisResult = JSON.parse(text);
    } catch {
      // Fallback
      analysisResult = {
        trend: 'neutral',
        technicalRating: 'Hold',
        keyMetrics: {
          support: 'Pivot level',
          resistance: 'High band',
          rsiCondition: 'Awaiting signal',
          patternDetected: 'Consolidation range',
        },
        summary: text,
        newsGrounding: [],
      };
    }

    res.json(analysisResult);
  } catch (error: any) {
    console.error('Error with Gemini Technical Copilot analysis:', error);
    res.status(500).json({
      error: 'Failed to generate technical report: ' + (error.message || error),
    });
  }
});

// Configure Vite or Static Assets depending on Environment
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Dev server: Vite middleware mounted');
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Prod server: static files hosting from /dist');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Application container running at http://0.0.0.0:${PORT}`);
  });
}

start();
