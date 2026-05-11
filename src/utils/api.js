const API_KEY = 'pk_ddd423513e0d4a17c887934ec738ee248bc5d4f39f46d54a912765cf044daec6';
const BASE = '/polyrouter';

async function polyApi(path, params = {}) {
  const qs = new URLSearchParams({ platform: 'polymarket', ...params });
  const res = await fetch(`${BASE}${path}?${qs}`, {
    headers: { 'X-API-Key': API_KEY }
  });
  if (!res.ok) throw new Error(`PolyRouter HTTP ${res.status}`);
  return res.json();
}

function normalizeMarket(m) {
  const outcomes = m.outcomes || [];
  const outcomeNames = outcomes.map(o => o.name);
  const prices = outcomes.map(o => {
    const p = m.current_prices?.[o.id]?.price ?? m.current_prices?.[o.name]?.price ?? 0.5;
    return String(p);
  });
  return {
    id: m.id,
    conditionId: m.metadata?.conditionId || m.id,
    question: m.title,
    image: m.image_url,
    volume24hr: m.volume_24h || m.volume_total || 0,
    volume: m.volume_total || 0,
    liquidity: m.liquidity || 0,
    endDate: m.trading_end_at || m.resolution_date,
    events: [{ title: m.event_name || '' }],
    status: m.status,
    _outcomes: outcomeNames.length ? outcomeNames : ['Yes', 'No'],
    _prices: prices.length ? prices : ['0.5', '0.5'],
    _metadata: m.metadata || {},
    _spread: m.metadata?.spread ?? null,
  };
}

export async function fetchMarkets(params = {}) {
  const qParams = { limit: '50', ...params };
  if (params.cursor) {
    qParams.cursor = params.cursor;
    delete qParams.limit;
  }
  const data = await polyApi('/markets', qParams);
  return {
    markets: (data.markets || []).map(normalizeMarket),
    cursor: data.pagination?.next_cursor || null,
    hasMore: data.pagination?.has_more || false,
  };
}

export async function fetchTrades(marketId, params = {}) {
  const data = await polyApi('/trades', { market_id: marketId, limit: '100', ...params });
  return {
    trades: (data.trades || []).map(t => ({
      price: t.price,
      outcome: t.outcome,
      side: t.side,
      timestamp: t.timestamp,
      size: t.size,
    })),
    hasMore: data.pagination?.has_more || false,
  };
}

export function getQueryForCategory(catId) {
  const map = {
    all: 'the',
    sports: 'nfl',
    politics: 'election',
    crypto: 'bitcoin',
    pop: 'movie',
    tech: 'spacex',
    esports: 'esports',
  };
  return map[catId] || '';
}

export function sortMarketsByVolume(markets) {
  return [...markets].sort((a, b) => (b.volume24hr || b.liquidity || 0) - (a.volume24hr || a.liquidity || 0));
}
