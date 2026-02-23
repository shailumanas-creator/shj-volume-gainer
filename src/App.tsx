/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  TrendingUp, 
  BarChart3, 
  ShieldCheck, 
  AlertCircle, 
  Loader2, 
  ArrowUpRight, 
  ArrowDownRight,
  Info,
  RefreshCw,
  LayoutGrid,
  List as ListIcon,
  ChevronRight,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_SYMBOLS, StockResult } from './constants';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function App() {
  const [symbols, setSymbols] = useState<string[]>(DEFAULT_SYMBOLS);
  const [results, setResults] = useState<StockResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedStock, setSelectedStock] = useState<StockResult | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [customSymbol, setCustomSymbol] = useState('');
  const [activeTab, setActiveTab] = useState<'breakout' | 'momentum'>('breakout');

  const addSymbol = (e: React.FormEvent) => {
    e.preventDefault();
    let formatted = customSymbol.toUpperCase().trim();
    if (formatted && !formatted.endsWith('.NS') && !formatted.endsWith('.BO')) {
      formatted += '.NS';
    }
    if (formatted && !symbols.includes(formatted)) {
      setSymbols([...symbols, formatted]);
      setCustomSymbol('');
    }
  };

  const removeSymbol = (symbolToRemove: string) => {
    setSymbols(symbols.filter(s => s !== symbolToRemove));
  };

  const scanStocks = async () => {
    setIsScanning(true);
    setResults([]);
    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols, type: activeTab }),
      });
      const data = await response.json();
      setResults(data.stocks || []);
    } catch (error) {
      console.error("Scan failed", error);
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (results.length > 0) {
      scanStocks();
    }
  }, [activeTab]);

  const analyzeStock = async (stock: StockResult) => {
    setSelectedStock(stock);
    setIsAnalyzing(true);
    setAnalysis(null);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Analyze this Indian stock (NSE) for short-term ${activeTab === 'breakout' ? 'breakout' : 'momentum'} potential:
          Symbol: ${stock.symbol}
          Name: ${stock.name}
          Current Price: ₹${stock.price}
          ${activeTab === 'breakout' ? `ATH: ₹${stock.ath}` : ''}
          Volume: ${stock.volume.toLocaleString()} (Avg: ${stock.avgVolume.toLocaleString()})
          Market Cap: ₹${(stock.marketCap / 1e7).toFixed(2)} Cr
          PE Ratio: ${stock.pe || 'N/A'}
          
          Provide a concise analysis focusing on:
          1. Technical strength of the ${activeTab === 'breakout' ? 'breakout' : 'momentum gain'} in the context of the Indian market.
          2. Fundamental health and recent quarterly results if available.
          3. Short-term price target (in ₹) and key support/resistance levels.
          4. Use Google Search to find recent Indian market news, corporate actions, or sentiment regarding this stock.`,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      setAnalysis(response.text || "No analysis available.");
    } catch (error) {
      console.error("Analysis failed", error);
      setAnalysis("Failed to generate analysis. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center bg-[#E4E3E0] sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-[#141414] text-[#E4E3E0] p-2 rounded-sm">
            <TrendingUp size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">NSE Breakout Scanner</h1>
            <p className="text-[10px] uppercase tracking-widest opacity-50 font-mono">Indian Market Intelligence</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={scanStocks}
            disabled={isScanning}
            className="group flex items-center gap-2 bg-[#141414] text-[#E4E3E0] px-6 py-2 rounded-sm hover:bg-opacity-90 transition-all disabled:opacity-50"
          >
            {isScanning ? <Loader2 className="animate-spin" size={18} /> : <Zap size={18} className="group-hover:scale-110 transition-transform" />}
            <span className="font-bold uppercase text-sm tracking-wider">
              {isScanning ? "Scanning Market..." : "Start Scan"}
            </span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Controls & List */}
        <div className="lg:col-span-8 space-y-6">
          {/* Symbol Management */}
          <div className="border border-[#141414] bg-white p-4">
            <p className="text-[10px] uppercase font-mono opacity-50 mb-3 tracking-widest">Watchlist Management</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {symbols.slice(0, 15).map(s => (
                <span key={s} className="group flex items-center gap-1 bg-[#141414]/5 px-2 py-1 rounded-sm text-[10px] font-mono border border-[#141414]/10">
                  {s}
                  <button onClick={() => removeSymbol(s)} className="hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                </span>
              ))}
              {symbols.length > 15 && <span className="text-[10px] font-mono opacity-50 self-center">+{symbols.length - 15} more</span>}
            </div>
            <form onSubmit={addSymbol} className="flex gap-2">
              <input 
                type="text" 
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                placeholder="ADD SYMBOL (E.G. NVDA)"
                className="flex-1 bg-transparent border border-[#141414] px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:bg-[#141414]/5"
              />
              <button type="submit" className="bg-[#141414] text-[#E4E3E0] px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-opacity-90">
                Add
              </button>
            </form>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4">
            <div className="border border-[#141414] p-4 bg-white/50">
              <p className="text-[10px] uppercase font-mono opacity-50 mb-1">Symbols Scanned</p>
              <p className="text-2xl font-bold font-mono">{symbols.length}</p>
            </div>
            <div className="border border-[#141414] p-4 bg-white/50">
              <p className="text-[10px] uppercase font-mono opacity-50 mb-1">
                {activeTab === 'breakout' ? 'Breakouts Found' : 'Gainers Found'}
              </p>
              <p className="text-2xl font-bold font-mono text-emerald-600">{results.length}</p>
            </div>
            <div className="border border-[#141414] p-4 bg-white/50">
              <p className="text-[10px] uppercase font-mono opacity-50 mb-1">Scan Status</p>
              <p className="text-sm font-bold uppercase tracking-wider">
                {isScanning ? "Active" : "Idle"}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-[#141414]">
            <button 
              onClick={() => setActiveTab('breakout')}
              className={cn(
                "px-6 py-3 text-[10px] uppercase font-mono tracking-widest transition-all border-r border-[#141414]",
                activeTab === 'breakout' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
              )}
            >
              ATH Breakouts
            </button>
            <button 
              onClick={() => setActiveTab('momentum')}
              className={cn(
                "px-6 py-3 text-[10px] uppercase font-mono tracking-widest transition-all border-r border-[#141414]",
                activeTab === 'momentum' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
              )}
            >
              Volume Gainers
            </button>
          </div>

          {/* Results Table */}
          <div className="border border-[#141414] bg-white overflow-hidden">
            <div className="bg-[#141414] text-[#E4E3E0] px-4 py-2 flex justify-between items-center">
              <span className="text-[10px] uppercase font-mono tracking-widest">Market Scan Results</span>
              <div className="flex gap-2">
                <button onClick={() => setViewMode('list')} className={cn("p-1", viewMode === 'list' ? "opacity-100" : "opacity-40")}>
                  <ListIcon size={14} />
                </button>
                <button onClick={() => setViewMode('grid')} className={cn("p-1", viewMode === 'grid' ? "opacity-100" : "opacity-40")}>
                  <LayoutGrid size={14} />
                </button>
              </div>
            </div>

            {results.length === 0 && !isScanning ? (
              <div className="p-12 text-center space-y-4">
                <div className="inline-block p-4 rounded-full bg-[#141414]/5">
                  <BarChart3 size={48} className="opacity-20" />
                </div>
                <h3 className="font-bold uppercase tracking-tight">
                  {activeTab === 'breakout' ? "No Active Breakouts" : "No Momentum Stocks Found"}
                </h3>
                <p className="text-sm opacity-60 max-w-xs mx-auto italic">
                  {activeTab === 'breakout' 
                    ? "Start a scan to identify stocks closing above all-time highs with high relative volume."
                    : "Start a scan to identify fundamentally strong stocks with >3% price gain and >2x average volume."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-bottom border-[#141414] bg-[#141414]/5">
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50">Symbol</th>
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50">Price (₹)</th>
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50">Change</th>
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50">Vol vs Avg</th>
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50">
                        {activeTab === 'breakout' ? 'ATH Gap' : 'Volume Strength'}
                      </th>
                      <th className="px-4 py-3 text-[10px] uppercase font-mono opacity-50 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((stock) => (
                      <motion.tr 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        key={stock.symbol}
                        className="border-b border-[#141414]/10 hover:bg-[#141414] hover:text-[#E4E3E0] group transition-colors cursor-pointer"
                        onClick={() => analyzeStock(stock)}
                      >
                        <td className="px-4 py-4">
                          <div className="font-bold font-mono">{stock.symbol.replace('.NS', '')}</div>
                          <div className="text-[10px] opacity-50 truncate max-w-[120px]">{stock.name}</div>
                        </td>
                        <td className="px-4 py-4 font-mono font-bold">₹{stock.price.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-4">
                          <div className={cn(
                            "flex items-center gap-1 font-mono text-xs font-bold",
                            stock.change >= 0 ? "text-emerald-600 group-hover:text-emerald-400" : "text-red-600 group-hover:text-red-400"
                          )}>
                            {stock.change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                            {Math.abs(stock.change).toFixed(2)}%
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-xs font-mono">
                            {(stock.volume / stock.avgVolume).toFixed(1)}x
                          </div>
                          <div className="w-16 h-1 bg-[#141414]/10 rounded-full mt-1 overflow-hidden">
                            <div 
                              className="h-full bg-emerald-500" 
                              style={{ width: `${Math.min((stock.volume / stock.avgVolume) * 20, 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {activeTab === 'breakout' ? (
                            <>
                              <div className="text-xs font-mono text-emerald-600 font-bold">
                                +{( ((stock.price - stock.ath) / stock.ath) * 100 ).toFixed(2)}%
                              </div>
                              <div className="text-[10px] opacity-50">Above ATH</div>
                            </>
                          ) : (
                            <>
                              <div className="text-xs font-mono text-emerald-600 font-bold">
                                {(stock.volume / stock.avgVolume).toFixed(1)}x
                              </div>
                              <div className="text-[10px] opacity-50">Relative Vol</div>
                            </>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button className="p-2 border border-[#141414] group-hover:border-[#E4E3E0] rounded-sm">
                            <ChevronRight size={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Analysis */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#141414] bg-white h-full flex flex-col min-h-[600px]">
            <div className="bg-[#141414] text-[#E4E3E0] px-4 py-2 flex items-center gap-2">
              <Zap size={14} />
              <span className="text-[10px] uppercase font-mono tracking-widest">AI Intelligence Report</span>
            </div>

            <div className="flex-1 p-6 overflow-y-auto">
              {!selectedStock ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 space-y-4">
                  <Search size={48} strokeWidth={1} />
                  <p className="text-sm italic">Select a stock from the scan results to generate a detailed breakout analysis.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="border-b border-[#141414] pb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-2xl font-bold font-mono">{selectedStock.symbol.replace('.NS', '')}</h2>
                        <p className="text-sm opacity-60">{selectedStock.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold font-mono">₹{selectedStock.price.toLocaleString('en-IN')}</p>
                        <p className={cn(
                          "text-xs font-bold font-mono",
                          selectedStock.change >= 0 ? "text-emerald-600" : "text-red-600"
                        )}>
                          {selectedStock.change >= 0 ? "+" : ""}{selectedStock.change.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  </div>

                  {isAnalyzing ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-4">
                      <RefreshCw className="animate-spin opacity-40" size={32} />
                      <p className="text-xs uppercase tracking-widest font-mono opacity-50">Synthesizing Data...</p>
                    </div>
                  ) : (
                    <AnimatePresence mode="wait">
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="prose prose-sm max-w-none prose-headings:uppercase prose-headings:tracking-wider prose-headings:text-xs prose-headings:font-mono prose-headings:opacity-50"
                      >
                        <div className="markdown-body">
                          <Markdown>{analysis || ""}</Markdown>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </div>
              )}
            </div>

            {selectedStock && !isAnalyzing && (
              <div className="p-4 border-t border-[#141414] bg-[#141414]/5">
                <div className="flex items-center gap-2 text-[10px] font-mono opacity-50 uppercase">
                  <Info size={12} />
                  <span>Analysis powered by Gemini 3.1 Pro</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#141414] p-6 mt-12 bg-white/50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest opacity-50">
            <span>© 2026 Breakout Scanner</span>
            <span className="w-1 h-1 bg-[#141414] rounded-full"></span>
            <span>Real-time Market Data</span>
            <span className="w-1 h-1 bg-[#141414] rounded-full"></span>
            <span>AI Powered Analysis</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="text-[10px] font-mono uppercase tracking-widest hover:underline">API Documentation</a>
            <a href="#" className="text-[10px] font-mono uppercase tracking-widest hover:underline">Risk Disclosure</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
