import { useApp } from '../context/AppContext.jsx';
import { AFFIRMATIONS } from '../data/affirmations.js';
import { getTodaysAffirmationIndex } from '../lib/derived.js';
import SessionLog from './SessionLog.jsx';
import ReframeTool from './ReframeTool.jsx';
import GratitudeLedger from './GratitudeLedger.jsx';

export default function DeskTab() {
  const { daily, shuffleAffirmation } = useApp();

  if (!daily) return null;

  const idx = getTodaysAffirmationIndex(daily);

  return (
    <>
      <div className="bias-card">
        <div className="field-label">Today's Bias</div>
        <div className="affirmation-text">{AFFIRMATIONS[idx]}</div>
        <button className="shuffle-btn" onClick={shuffleAffirmation}>Shuffle</button>
      </div>
      <SessionLog />
      <ReframeTool />
      <GratitudeLedger />
    </>
  );
}
