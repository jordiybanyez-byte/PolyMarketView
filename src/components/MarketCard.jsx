import { formatCurrency, formatPercent, daysLeft } from '../utils/helpers';

export default function MarketCard({ market, onBet, _t, lang }) {
  const prices = market._prices;
  const yesPrice = Number(prices[0]) || 0.5;
  const noPrice = Number(prices[1]) || 0.5;
  const outcomes = market._outcomes;
  const eventTitle = market.events?.[0]?.title;

  return (
    <div className="market-card">
      <div className="market-image-wrap">
        {market.image ? (
          <img src={market.image} alt="" className="market-image" />
        ) : (
          <div className="market-image-placeholder">?</div>
        )}
      </div>
      <div className="market-info">
        {eventTitle && <span className="market-tag">{eventTitle}</span>}
        <h3 className="market-question">{market.question}</h3>
        <div className="market-meta">
          <span className="meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            {formatCurrency(market.volume24hr)} {_t('market.vol')}
          </span>
          <span className="meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {daysLeft(market.endDate, _t, lang)}
          </span>
        </div>
      </div>
      <div className="market-prices">
        <div className="outcome yes">
          <span className="outcome-label">{outcomes[0] || 'YES'}</span>
          <span className="outcome-price">{formatPercent(yesPrice)}</span>
        </div>
        <div className="outcome no">
          <span className="outcome-label">{outcomes[1] || 'NO'}</span>
          <span className="outcome-price">{formatPercent(noPrice)}</span>
        </div>
        <button className="bet-btn" onClick={() => onBet(market)}>{_t('market.bet')}</button>
      </div>
    </div>
  );
}
