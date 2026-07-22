import { useEffect, useState, useRef } from 'react';
import { formatToday } from '../lib/dates.js';
import { useApp } from '../context/AppContext.jsx';

export default function Header() {
  const { savedFlash } = useApp();
  const [showSaved, setShowSaved] = useState(false);
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setShowSaved(true);
    const t = setTimeout(() => setShowSaved(false), 1200);
    return () => clearTimeout(t);
  }, [savedFlash]);

  return (
    <header className="header">
      <div>
        <div className="eyebrow">Personal Terminal</div>
        <h1 className="wordmark">Abundance Desk</h1>
        <p className="greeting">
          Devin &middot; {formatToday()}
          <span className="live-dot" aria-hidden="true"></span>
          <span className="live-text">LIVE</span>
          <span id="save-indicator" className={showSaved ? 'show' : ''}>saved</span>
        </p>
      </div>
    </header>
  );
}
