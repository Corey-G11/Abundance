import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { formatDate } from '../lib/dates.js';

export default function GratitudeLedger() {
  const { daily, addGratitude, removeGratitude } = useApp();
  const [text, setText] = useState('');

  if (!daily) return null;

  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    addGratitude(trimmed);
    setText('');
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
  }

  return (
    <div className="gratitude-section">
      <div className="field-label">Gratitude Ledger</div>
      <div className="gratitude-input-row">
        <input
          type="text"
          placeholder="One thing that's already working..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button className="primary-btn" onClick={submit}>Add</button>
      </div>
      <ul>
        {daily.gratitude.length === 0 ? (
          <li className="empty-state">Log the first thing you don't have to chase.</li>
        ) : (
          daily.gratitude.slice(0, 50).map((g) => (
            <li className="gratitude-item" key={g.id}>
              <span>{g.text}</span>
              <span className="g-date">{formatDate(g.date)}</span>
              <button onClick={() => removeGratitude(g.id)} aria-label="Remove">&times;</button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
