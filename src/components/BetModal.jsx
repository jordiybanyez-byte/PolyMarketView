import { useState } from 'react';
import { formatPercent } from '../utils/helpers';

export default function BetModal({ market, onClose, _t, lang }) {
  const [side, setSide] = useState('YES');
  const [amount, setAmount] = useState('');
  const [placed, setPlaced] = useState(false);
  const [txHash, setTxHash] = useState('');

  if (!market) return null;

  const prices = market._prices;
  const price = side === 'YES' ? Number(prices[0]) || 0.5 : Number(prices[1]) || 0.5;
  const outcomes = market._outcomes;
  const outcomeLabel = side === 'YES' ? (outcomes[0] || 'YES') : (outcomes[1] || 'NO');

  function handlePlace() {
    const hash = '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setTxHash(hash);
    setPlaced(true);
  }

  function resetAndClose() {
    setSide('YES');
    setAmount('');
    setPlaced(false);
    setTxHash('');
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={resetAndClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {!placed ? (
          <>
            <div className="modal-header">
              <h2>{_t('modal.placeBet')}</h2>
              <button className="modal-close" onClick={resetAndClose}>&#10005;</button>
            </div>
            <p className="modal-question">{market.question}</p>
            <div className="side-toggle">
              <button className={'side-btn yes' + (side === 'YES' ? ' active' : '')} onClick={() => setSide('YES')}>
                {outcomes[0] || 'YES'}
              </button>
              <button className={'side-btn no' + (side === 'NO' ? ' active' : '')} onClick={() => setSide('NO')}>
                {outcomes[1] || 'NO'}
              </button>
            </div>
            <div className="price-info">
              {_t('modal.pricePerShare')} <strong>{formatPercent(price)}</strong>
            </div>
            <input
              className="amount-input"
              type="number"
              placeholder={_t('modal.amount')}
              value={amount}
              onChange={e => setAmount(e.target.value)}
              min="1"
            />
            {amount > 0 && (
              <div className="shares-preview">
                {_t('modal.sharesPreview', { n: Math.floor(Number(amount) / price), label: outcomeLabel })}
                {amount >= 10 && <div className="bonus-tag">{_t('modal.bonus')}</div>}
              </div>
            )}
            <button className="place-btn" onClick={handlePlace} disabled={!amount || amount <= 0}>
              {_t('modal.placeOrder')}
            </button>
            <p className="modal-disclaimer">{_t('modal.disclaimer')}</p>
          </>
        ) : (
          <>
            <div className="modal-header">
              <h2>{_t('modal.submitted')}</h2>
              <button className="modal-close" onClick={resetAndClose}>&#10005;</button>
            </div>
            <div className="receipt">
              <div className="receipt-row">
                <span>{_t('modal.market')}</span>
                <span>{market.question}</span>
              </div>
              <div className="receipt-row">
                <span>{_t('modal.side')}</span>
                <span className={'side-color ' + side.toLowerCase()}>{outcomeLabel}</span>
              </div>
              <div className="receipt-row">
                <span>{_t('modal.amount')}</span>
                <span>{Number(amount).toFixed(2)} USDC</span>
              </div>
              <div className="receipt-row">
                <span>{_t('modal.avgPrice')}</span>
                <span>{formatPercent(price)}</span>
              </div>
              <div className="receipt-row">
                <span>{_t('modal.shares')}</span>
                <span>~{Math.floor(Number(amount) / price)}</span>
              </div>
              <div className="receipt-row">
                <span>{_t('modal.status')}</span>
                <span className="status-filled">{_t('modal.filled')}</span>
              </div>
              <div className="receipt-row tx">
                <span>{_t('modal.txHash')}</span>
                <span className="tx-hash">{txHash.slice(0, 18)}&hellip;</span>
              </div>
            </div>
            <button className="place-btn" onClick={resetAndClose}>{_t('modal.done')}</button>
          </>
        )}
      </div>
    </div>
  );
}
