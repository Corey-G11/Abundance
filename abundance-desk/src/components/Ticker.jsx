import { useApp } from '../context/AppContext.jsx';
import { buildTickerItems } from '../lib/derived.js';
import { POSITION_TAGS } from '../data/affirmations.js';
import { PROTOCOL_REPS } from '../data/protocolReps.js';

export default function Ticker() {
  const { vision, milestones, circuit, sessions, meditation, protocol, daily } = useApp();

  if (!vision || !milestones || !circuit || !sessions || !meditation || !protocol || !daily) {
    return (
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track"></div>
      </div>
    );
  }

  const items = buildTickerItems(
    { vision, milestones, circuit, sessions, meditation, protocol, daily },
    POSITION_TAGS,
    PROTOCOL_REPS.length
  );

  const renderItem = (it, key) => (
    <span className="ticker-item" key={key}>
      <span className="tick-symbol">{it.symbol}</span>
      {it.up ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>}
      {' ' + it.status}
    </span>
  );

  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {items.map((it, i) => renderItem(it, 'a' + i))}
        {items.map((it, i) => renderItem(it, 'b' + i))}
      </div>
    </div>
  );
}
