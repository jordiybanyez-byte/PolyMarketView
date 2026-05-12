import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

const SimulatorContext = createContext(null);

const STORAGE_KEY = 'pm-simulator';
const START_BALANCE = 100000;

const POLY_BASE = '/polyrouter';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: parsed.enabled ?? false,
        balance: parsed.balance ?? START_BALANCE,
        usedBalance: parsed.usedBalance ?? 0,
        positions: parsed.positions || [],
        history: parsed.history || [],
        performanceHistory: parsed.performanceHistory || [],
      };
    }
  } catch {}
  return { enabled: false, balance: START_BALANCE, usedBalance: 0, positions: [], history: [], performanceHistory: [] };
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

async function fetchMarketPrice(marketId) {
  try {
    const res = await fetch(`${POLY_BASE}/markets/${marketId}?platform=polymarket`, {
      headers: { 'X-API-Key': 'pk_ddd423513e0d4a17c887934ec738ee248bc5d4f39f46d54a912765cf044daec6' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const outcomes = data.outcomes || [];
    const prices = outcomes.map(o => {
      const p = data.current_prices?.[o.id]?.price ?? data.current_prices?.[o.name]?.price ?? 0.5;
      return String(p);
    });
    return prices;
  } catch { return null; }
}

export function SimulatorProvider({ children, markets }) {
  const [state, setState] = useState(loadState);
  const marketsRef = useRef(markets);
  marketsRef.current = markets;
  const [ownPrices, setOwnPrices] = useState({});
  const lastSnapshotRef = useRef(Date.now());

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!state.enabled || state.positions.length === 0) return;
    const ids = [...new Set(state.positions.map(p => p.marketId))];
    let cancelled = false;
    async function load() {
      const map = {};
      for (const id of ids) {
        const prices = await fetchMarketPrice(id);
        if (prices) map[id] = prices;
      }
      if (!cancelled) setOwnPrices(map);
    }
    load();
    const interval = setInterval(load, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [state.enabled, state.positions]);

  function getPrice(marketId, side, fallback) {
    const own = ownPrices[marketId];
    if (own) return Number(own[side === 'YES' ? 0 : 1]);
    const market = marketsRef.current?.find(m => m.id === marketId);
    const prices = market?._prices;
    return Number(prices?.[side === 'YES' ? 0 : 1] || fallback);
  }

  const recordSnapshot = useCallback((prev) => {
    const now = Date.now();
    if (now - lastSnapshotRef.current < 10000) return prev;
    lastSnapshotRef.current = now;
    const value = prev.balance + prev.positions.reduce((sum, pos) => {
      const currentPrice = getPrice(pos.marketId, pos.side, pos.entryPrice);
      return sum + pos.shares * currentPrice;
    }, 0);
    return {
      ...prev,
      performanceHistory: [...(prev.performanceHistory || []), { value, timestamp: now }],
    };
  }, [ownPrices]);

  useEffect(() => {
    if (!state.enabled) return;
    const interval = setInterval(() => {
      setState(prev => {
        if (!prev.enabled) return prev;
        return recordSnapshot(prev);
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [state.enabled, recordSnapshot]);

  const toggleSimulator = useCallback(() => {
    setState(prev => {
      if (prev.enabled) return { enabled: false, balance: START_BALANCE, usedBalance: 0, positions: [], history: [], performanceHistory: [] };
      const now = Date.now();
      lastSnapshotRef.current = now;
      return { ...prev, enabled: true, balance: START_BALANCE, usedBalance: 0, positions: [], history: [], performanceHistory: [{ value: START_BALANCE, timestamp: now }] };
    });
  }, []);

  const addPosition = useCallback(({ marketId, marketQuestion, side, amount, entryPrice, outcome }) => {
    setState(prev => {
      if (!prev.enabled) return prev;
      const shares = Math.floor(Number(amount) / Number(entryPrice));
      const newState = {
        ...prev,
        balance: prev.balance - Number(amount),
        usedBalance: prev.usedBalance + Number(amount),
        positions: [
          ...prev.positions,
          {
            id: 'pos_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            marketId,
            marketQuestion,
            side,
            amount: Number(amount),
            entryPrice: Number(entryPrice),
            shares,
            outcome,
            timestamp: Date.now(),
          },
        ],
      };
      return recordSnapshot(newState);
    });
  }, [recordSnapshot]);

  const closePosition = useCallback((positionId) => {
    setState(prev => {
      const pos = prev.positions.find(p => p.id === positionId);
      if (!pos) return prev;
      const currentPrice = getPrice(pos.marketId, pos.side, 0.5);
      const currentValue = pos.shares * currentPrice;
      const pnl = currentValue - pos.amount;
      const newState = {
        ...prev,
        balance: prev.balance + currentValue,
        usedBalance: prev.usedBalance - pos.amount,
        positions: prev.positions.filter(p => p.id !== positionId),
        history: [
          ...prev.history,
          { ...pos, closePrice: currentPrice, closeValue: currentValue, pnl, closeTime: Date.now() },
        ],
      };
      return recordSnapshot(newState);
    });
  }, [recordSnapshot, ownPrices]);

  const portfolioValue = state.balance + state.positions.reduce((sum, pos) => {
    const currentPrice = getPrice(pos.marketId, pos.side, pos.entryPrice);
    return sum + pos.shares * currentPrice;
  }, 0);

  const totalPnl = portfolioValue - START_BALANCE;

  return (
    <SimulatorContext.Provider value={{ ...state, portfolioValue, totalPnl, toggleSimulator, addPosition, closePosition }}>
      {children}
    </SimulatorContext.Provider>
  );
}

export function useSimulator() {
  const ctx = useContext(SimulatorContext);
  if (!ctx) throw new Error('useSimulator must be inside SimulatorProvider');
  return ctx;
}
