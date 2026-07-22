import { useState, useRef } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { POSITION_TAGS } from '../data/affirmations.js';

export default function PortfolioTab() {
  const { vision, updateIdentity, updateCardText, markThesisRead } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const utterRef = useRef(null);

  if (!vision) return null;

  function toggleReadAloud() {
    markThesisRead();
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      if (speaking) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
        return;
      }
      const text = vision.identity.trim();
      if (!text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.88;
      u.pitch = 0.95;
      u.onend = () => setSpeaking(false);
      utterRef.current = u;
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  return (
    <>
      <div className="thesis-block">
        <label className="field-label" htmlFor="identity-input">Core Thesis</label>
        <textarea
          id="identity-input"
          className="identity-input"
          rows={3}
          value={vision.identity}
          onChange={(e) => updateIdentity(e.target.value)}
        />
        <button className="ghost-btn thesis-read-btn" onClick={toggleReadAloud}>
          {speaking ? 'Stop' : 'Read aloud'}
        </button>
      </div>
      <div className="position-grid">
        {vision.cards.map((card) => (
          <div className="position-card" key={card.id}>
            <div className="position-header">
              <div className="position-symbol">{card.symbol}</div>
              <div className="position-tag">&#9650; {POSITION_TAGS[card.id] || 'HELD'}</div>
            </div>
            <textarea
              className="position-textarea"
              rows={5}
              value={card.text}
              onChange={(e) => updateCardText(card.id, e.target.value)}
            />
          </div>
        ))}
      </div>
    </>
  );
}
