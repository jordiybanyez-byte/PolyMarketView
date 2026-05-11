import { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import { LocaleContext, t } from './utils/translations';
import { safeJsonParse, matchCategory } from './utils/helpers';
import { Header, Categories, Toolbar, MarketCard, MarketSkeleton, SearchBar, FeaturedMarket, BetModal } from './components';
import { HomePage, ProfilePage } from './pages';
import './App.css';

const CATEGORIES = [
  { id: 'all', labelKey: 'categories.all', icon: '\u25A6', keywords: null },
  { id: 'sports', labelKey: 'categories.sports', icon: '\u26BD', keywords: ['nfl', 'nba', 'mlb', 'nhl', 'soccer', 'tennis', 'ufc', 'boxing', 'champions league', 'super bowl', 'world cup', 'premier league', 'la liga', 'serie a', 'bundesliga', 'f1', 'formula 1', 'grand slam', 'ncaa', 'march madness', 'world series', 'nhl', 'wnba', 'cricket', 'golf', 'masters', 'nascar', 'europa league', 'championship'] },
  { id: 'politics', labelKey: 'categories.politics', icon: '\u2696', keywords: ['president', 'election', 'senate', 'congress', 'democrat', 'republican', 'vote', 'trump', 'biden', 'harris', 'governor', 'mayor', 'speaker', 'house race', 'federal', 'government', 'cabinet', 'supreme court', 'gop', 'dnc', 'foreign policy', 'tariff', 'ukraine', 'russia', 'china', 'israel', 'gaza', 'war', 'ceasefire', 'sanction'] },
  { id: 'crypto', labelKey: 'categories.crypto', icon: '\u20BF', keywords: ['bitcoin', 'ethereum', 'crypto', 'btc', 'eth', 'solana', 'defi', 'nft', 'token', 'blockchain', 'altcoin', 'web3', 'wallet', 'exchange', 'sec', 'cbdc', 'stablecoin', 'mining', 'halving', 'airdrop', 'etf', 'uniswap', 'polygon', 'base'] },
  { id: 'pop', labelKey: 'categories.pop', icon: '\u2606', keywords: ['movie', 'music', 'album', 'oscar', 'grammy', 'celebrity', 'kanye', 'taylor swift', 'beyonce', 'drake', 'netflix', 'disney', 'marvel', 'hollywood', 'billboard', 'spotify', 'youtube', 'tiktok', 'instagram', 'reality tv', 'show', 'series', 'season', 'finale', 'rapper', 'concert', 'tour'] },
  { id: 'tech', labelKey: 'categories.tech', icon: '\u26A1', keywords: ['ai', 'artificial intelligence', 'space', 'rocket', 'nasa', 'spacex', 'mars', 'gpt', 'openai', 'apple', 'google', 'microsoft', 'tesla', 'robot', 'nuclear', 'fusion', 'quantum', 'gene', 'vaccine', 'drug', 'fda', 'clinical trial', 'satellite', 'launch', 'starship'] },
  { id: 'esports', labelKey: 'categories.esports', icon: '\uD83C\uDFAE', keywords: ['esports', 'league of legends', 'lol', 'dota', 'counter strike', 'csgo', 'cs2', 'valorant', 'overwatch', 'fortnite', 'call of duty', 'cod', 'streamer', 'twitch', 'worlds', 'major', 'lcs', 'lec', 'mvp', 'kda', 'gaming'] },
];

function AppInner({ toggleTheme, theme }) {
  const { lang, setLang } = useContext(LocaleContext);
  const _t = useCallback((path, repl) => t(lang, path, repl), [lang]);

  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sort, setSort] = useState('volume24hr');
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [category, setCategory] = useState('all');
  const [betMarket, setBetMarket] = useState(null);
  const [page, setPage] = useState('home');
  const [prevPage, setPrevPage] = useState('home');
  const [query, setQuery] = useState('');
  const LIMIT = 20;

  useEffect(() => {
    if (page !== 'profile') {
      setPrevPage(page);
    }
  }, [page]);

  const fetchMarkets = useCallback(async (nextCursor, sortBy, append) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        closed: 'false',
        limit: String(LIMIT),
        order: sortBy,
        ascending: 'false',
      });
      if (nextCursor) params.set('cursor', nextCursor);
      const res = await fetch(`/api/markets/keyset?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const parsed = (data.markets || []).map(m => {
        const outcomes = safeJsonParse(m.outcomes, ['Yes', 'No']);
        const outcomePrices = safeJsonParse(m.outcomePrices, ['0.5', '0.5']);
        return { ...m, _outcomes: outcomes, _prices: outcomePrices };
      });
      if (append) {
        setMarkets(prev => [...prev, ...parsed]);
      } else {
        setMarkets(parsed);
      }
      setCursor(data.next_cursor || null);
      setHasMore(!!data.next_cursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCursor(null);
    setMarkets([]);
    fetchMarkets(null, sort, false);
  }, [sort, fetchMarkets]);

  const filteredMarkets = useMemo(() => {
    const cat = CATEGORIES.find(c => c.id === category);
    if (!cat || !cat.keywords) return markets;
    return markets.filter(m => matchCategory(m, cat.keywords));
  }, [markets, category]);

  const searchedMarkets = useMemo(() => {
    if (!query) return filteredMarkets;
    const q = query.toLowerCase();
    return filteredMarkets.filter(m => (m.question || '').toLowerCase().includes(q) || (m.events?.[0]?.title || '').toLowerCase().includes(q));
  }, [filteredMarkets, query]);

  const { featuredMarket, gridMarkets } = useMemo(() => {
    if (searchedMarkets.length === 0) return { featuredMarket: null, gridMarkets: [] };
    const sorted = [...searchedMarkets].sort((a, b) => (b.volume24hr || 0) - (a.volume24hr || 0));
    return { featuredMarket: sorted[0], gridMarkets: sorted.slice(1) };
  }, [searchedMarkets]);

  function handleCategorySelect(catId) {
    setCategory(catId);
    setCursor(null);
    setMarkets([]);
    fetchMarkets(null, sort, false);
  }

  function goBack() {
    setPage(prevPage);
  }

  function renderMarkets() {
    return (
      <>
        <SearchBar query={query} onChange={setQuery} />
        {featuredMarket && (
          <FeaturedMarket market={featuredMarket} onBet={setBetMarket} _t={_t} lang={lang} />
        )}
        <Categories categories={CATEGORIES} category={category} onSelect={handleCategorySelect} lang={lang} />
        <Toolbar _t={_t} sort={sort} onSortChange={e => setSort(e.target.value)} category={category} categories={CATEGORIES} lang={lang} />
        <main className="main">
          {error && (
            <div className="error-banner">
              {_t('error.loading')} {error}
              <button onClick={() => { setCursor(null); setMarkets([]); fetchMarkets(null, sort, false); }}>{_t('error.retry')}</button>
            </div>
          )}
          <div className="markets-grid">
            {gridMarkets.map(m => (
              <MarketCard key={m.id || m.conditionId} market={m} onBet={setBetMarket} _t={_t} lang={lang} />
            ))}
            {loading && Array.from({ length: 4 }).map((_, i) => <MarketSkeleton key={`sk-${i}`} />)}
          </div>
          {!loading && gridMarkets.length === 0 && !error && (
            <div className="empty">{_t('error.empty')}</div>
          )}
          {!loading && hasMore && gridMarkets.length > 0 && (
            <div className="load-more-wrap">
              <button className="load-more" onClick={() => fetchMarkets(cursor, sort, true)}>{_t('loadMore')}</button>
            </div>
          )}
        </main>
      </>
    );
  }

  return (
    <div className="app">
      <Header page={page} setPage={setPage} goBack={goBack} lang={lang} setLang={setLang} _t={_t} toggleTheme={toggleTheme} theme={theme} onNavigate={setPage} />
      {page === 'home' && <HomePage markets={markets} onNavigate={setPage} onCategorySelect={handleCategorySelect} _t={_t} />}
      {page === 'markets' && renderMarkets()}
      {page === 'profile' && (
        <main className="main">
          <ProfilePage markets={markets} />
        </main>
      )}
      {betMarket && <BetModal market={betMarket} onClose={() => setBetMarket(null)} _t={_t} lang={lang} />}
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState('en');
  const [theme, setTheme] = useState(() => localStorage.getItem('pm-theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pm-theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme(t => t === 'dark' ? 'light' : 'dark');
  }

  return (
    <LocaleContext.Provider value={{ lang, setLang }}>
      <AppInner toggleTheme={toggleTheme} theme={theme} />
    </LocaleContext.Provider>
  );
}
