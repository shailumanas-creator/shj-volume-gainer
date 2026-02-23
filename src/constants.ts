export const DEFAULT_SYMBOLS = [
  "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "ICICIBANK.NS", "BHARTIARTL.NS", 
  "INFY.NS", "SBIN.NS", "LICI.NS", "HINDUNILVR.NS", "ITC.NS",
  "LT.NS", "BAJFINANCE.NS", "HCLTECH.NS", "MARUTI.NS", "SUNPHARMA.NS",
  "ADANIENT.NS", "KOTAKBANK.NS", "TITAN.NS", "ONGC.NS", "TATASTEEL.NS",
  "NTPC.NS", "AXISBANK.NS", "ADANIPORTS.NS", "ASIANPAINT.NS", "COALINDIA.NS",
  "ULTRACEMCO.NS", "BAJAJFINSV.NS", "M&M.NS", "JSWSTEEL.NS", "POWERGRID.NS",
  "TATACONSUM.NS", "NESTLEIND.NS", "GRASIM.NS", "TECHM.NS", "HINDALCO.NS",
  "BRITANNIA.NS", "CIPLA.NS", "SBILIFE.NS", "ADANIPOWER.NS", "TATAMOTORS.NS",
  "EICHERMOT.NS", "BPCL.NS", "DRREDDY.NS", "INDUSINDBK.NS", "APOLLOHOSP.NS",
  "DIVISLAB.NS", "BAJAJ-AUTO.NS", "HEROMOTOCO.NS", "LTIM.NS", "WIPRO.NS"
];

export interface StockResult {
  symbol: string;
  name: string;
  price: number;
  change: number;
  volume: number;
  avgVolume: number;
  ath: number;
  marketCap: number;
  pe?: number;
  eps?: number;
  fiftyTwoWeekHigh: number;
}
