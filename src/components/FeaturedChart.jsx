import { useMemo } from 'react';
import { genPriceHistory } from '../utils/portfolio';

export default function FeaturedChart({ yesPrice }) {
  const data = useMemo(() => genPriceHistory(yesPrice, 24), [yesPrice]);
  const W = 220, H = 100, PAD = 4;
  const iw = W - PAD * 2, ih = H - PAD * 2;

  const yesVals = data.map(d => d.yes);
  const noVals = data.map(d => d.no);
  const allVals = [...yesVals, ...noVals];
  const mn = Math.min(...allVals) * 0.95;
  const mx = Math.max(...allVals) * 1.05;
  const rng = mx - mn || 1;

  function x(i) { return PAD + (i / (data.length - 1)) * iw; }
  function y(v) { return PAD + ih - ((v - mn) / rng) * ih; }

  const yesPath = data.map((d, i) => (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ',' + y(d.yes).toFixed(1)).join('');
  const noPath = data.map((d, i) => (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ',' + y(d.no).toFixed(1)).join('');

  const lastYes = data[data.length - 1].yes;

  return (
    <div className="featured-chart">
      <div className="fc-label">Price History</div>
      <div className="fc-legend">
        <span className="fc-legend-item yes"><span className="fc-dot yes" />YES</span>
        <span className="fc-legend-item no"><span className="fc-dot no" />NO</span>
      </div>
      <svg width="100%" height={H} viewBox={'0 0 ' + W + ' ' + H}>
        <line x1={PAD} y1={y(0.5)} x2={W - PAD} y2={y(0.5)} stroke="var(--border)" strokeWidth="1" strokeDasharray="2 2" />
        <path d={yesPath} fill="none" stroke="var(--yes)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={noPath} fill="none" stroke="var(--no)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(data.length - 1)} cy={y(lastYes)} r="3" fill="var(--yes)" />
        <circle cx={x(data.length - 1)} cy={y(1 - lastYes)} r="3" fill="var(--no)" />
      </svg>
    </div>
  );
}
