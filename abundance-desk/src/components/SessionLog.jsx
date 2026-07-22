import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { todayKey, dateKeyOffset, labelForKey } from '../lib/dates.js';
import { computeStreak, computeBestStreak, findSession } from '../lib/derived.js';

export default function SessionLog() {
  const { sessions, closeSession } = useApp();
  const [editing, setEditing] = useState(false);
  const [noteVal, setNoteVal] = useState('');
  const [tomorrowVal, setTomorrowVal] = useState('');

  if (!sessions) return null;

  const streak = computeStreak(sessions);
  const best = computeBestStreak(sessions);
  const todayS = findSession(sessions, todayKey());
  const showForm = !todayS || editing;

  function startEdit() {
    setNoteVal(todayS.note);
    setTomorrowVal(todayS.tomorrowNote || '');
    setEditing(true);
  }

  function submit() {
    const ok = closeSession(noteVal, tomorrowVal);
    if (ok) {
      setEditing(false);
      setNoteVal('');
      setTomorrowVal('');
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
  }

  const slots = [];
  for (let i = 29; i >= 0; i--) {
    const key = dateKeyOffset(i);
    const s = findSession(sessions, key);
    const cls = 'session-slot' + (s ? ' closed' : '') + (i === 0 ? ' today' : '');
    const title = labelForKey(key) + (s ? ' \u2014 ' + s.note : '');
    slots.push(<span className={cls} title={title} key={key}></span>);
  }

  return (
    <div className="session-section">
      <div className="field-label">Session Log</div>
      <div className="session-sub">Close each day green with one line: what did you execute well?</div>

      <div className="session-streak">
        {streak > 0 ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>}
        {' '}<strong>{streak}-day streak</strong>
        {best > 0 ? ` \u00b7 best ${best}` : ''}
      </div>

      <div className="session-strip">{slots}</div>

      {!showForm ? (
        <>
          <div className="session-closed-line">
            <span className="session-check">&#10003; CLOSED GREEN</span>
            <span className="session-note">{todayS.note}</span>
            <button className="session-edit-btn" onClick={startEdit}>Edit</button>
          </div>
          {todayS.tomorrowNote && (
            <div className="session-tomorrow-recap">Carried to tomorrow: {todayS.tomorrowNote}</div>
          )}
        </>
      ) : (
        <>
          <div className="session-input-row">
            <input
              type="text"
              maxLength={140}
              placeholder="One thing I executed well today..."
              value={noteVal}
              onChange={(e) => setNoteVal(e.target.value)}
              onKeyDown={onKeyDown}
              autoFocus={editing}
            />
            <button className="primary-btn" onClick={submit}>{todayS ? 'Update' : 'Close today green'}</button>
          </div>
          <input
            className="session-tomorrow-input"
            type="text"
            maxLength={140}
            placeholder="Optional — one note for tomorrow's desk"
            value={tomorrowVal}
            onChange={(e) => setTomorrowVal(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </>
      )}
    </div>
  );
}
