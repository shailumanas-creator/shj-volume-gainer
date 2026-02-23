import express from "express";
import { createServer as createViteServer } from "vite";
import yahooFinance from 'yahoo-finance2';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API to fetch breakout stocks
  app.post("/api/scan", async (req, res) => {
    try {
      const { symbols, type = 'breakout' } = req.body;
      if (!symbols || !Array.isArray(symbols)) {
        return res.status(400).json({ error: "Invalid symbols list" });
      }

      // Process in batches to avoid rate limits and improve speed
      const batchSize = 5;
      const results = [];

      for (let i = 0; i < symbols.length; i += batchSize) {
        const batch = symbols.slice(i, i + batchSize);
        const batchPromises = batch.map(async (symbol) => {
          try {
            // Get Quote and Summary in parallel
            const [quote, summary] = await Promise.all([
              yahooFinance.quote(symbol) as any,
              yahooFinance.quoteSummary(symbol, { modules: ['financialData', 'defaultKeyStatistics'] }) as any
            ]);

            const currentPrice = quote.regularMarketPrice || 0;
            const currentVolume = quote.regularMarketVolume || 0;
            const avgVolume = quote.averageDailyVolume3Month || 0;
            const regularMarketChangePercent = quote.regularMarketChangePercent || 0;

            // Fundamental Strength: Positive Profit Margin and Market Cap > 500M (50 Cr)
            const financialData = summary.financialData || {};
            const isStrong = (quote.marketCap || 0) > 500000000 && (financialData.profitMargins || 0) > 0;

            if (!isStrong) return null;

            let matchesCondition = false;
            let ath = 0;

            if (type === 'breakout') {
              // Get Historical Data for ATH
              const history = await yahooFinance.historical(symbol, {
                period1: '2010-01-01', 
                interval: '1d'
              }) as any[];

              if (history && history.length >= 20) {
                const historicalHighs = history.slice(0, -5).map((h: any) => h.high).filter((h: any) => h !== null && h !== undefined);
                ath = Math.max(...historicalHighs);
                
                // Price is within 2% of ATH or above it AND Volume is high
                matchesCondition = currentPrice >= (ath * 0.98) && currentVolume > (avgVolume * 1.3);
              }
            } else if (type === 'momentum') {
              // Price Gain > 3% AND Volume > 2x Average
              matchesCondition = regularMarketChangePercent > 3 && currentVolume > (avgVolume * 2);
            }

            if (matchesCondition) {
              return {
                symbol,
                name: quote.shortName || quote.longName,
                price: currentPrice,
                change: regularMarketChangePercent,
                volume: currentVolume,
                avgVolume: avgVolume,
                ath: ath,
                marketCap: quote.marketCap,
                pe: quote.trailingPE,
                eps: quote.trailingEps,
                profitMargin: financialData.profitMargins,
                revenueGrowth: financialData.revenueGrowth
              };
            }
          } catch (err) {
            console.error(`Error scanning ${symbol}:`, err);
          }
          return null;
        });

        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults.filter(r => r !== null));
      }

      res.json({ stocks: results });
    } catch (error) {
      console.error("Scan error:", error);
      res.status(500).json({ error: "Failed to scan stocks" });
    }
  });

  // API to get detailed info for a single stock (for Gemini analysis)
  app.get("/api/stock/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      const quote = await yahooFinance.quote(symbol);
      const summary = await yahooFinance.quoteSummary(symbol, {
        modules: ['financialData', 'defaultKeyStatistics', 'assetProfile']
      });
      res.json({ quote, summary });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stock details" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
