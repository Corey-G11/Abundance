import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { PROTOCOL_REPS, PROTOCOL_SCRIPT } from '../data/protocolReps.js';
import { PROTOCOL_SECTIONS } from '../data/protocolSections.js';
import { todayKey } from '../lib/dates.js';
import { getCarriedNote, weekRangeStats } from '../lib/derived.js';
import { weekKey } from '../lib/dates.js';

function RepsChecklist() {
  const { protocol, toggleProtocolRep } = useApp();
  if (!protocol) return null;

  const isToday = protocol.date === todayKey();
  const checked = isToday ? protocol.checked : [];
  const autoTags = isToday ? protocol.autoTags || {} : {};
  const done = checked.length;
  const total = PROTOCOL_REPS.length;

  let lastPhase = '';
  const rows = [];
  PROTOCOL_REPS.forEach((rep) => {
    if (rep.phase !== lastPhase) {
      rows.push(<div className="rep-phase" key={'phase-' + rep.phase}>{rep.phase === 'PRE' ? 'PRE-MARKET' : 'POST-MARKET'}</div>);
      lastPhase = rep.phase;
    }
    const isDone = checked.includes(rep.id);
    const isAuto = isDone && autoTags[rep.id];
    rows.push(
      <div className={'rep-row' + (isDone ? ' done' : '')} key={rep.id}>
        <button className="rep-check" aria-pressed={isDone ? 'true' : 'false'} aria-label={rep.label} onClick={() => toggleProtocolRep(rep.id)}>
          {isDone ? '\u2713' : ''}
        </button>
        <span className="rep-label">
          {rep.label}
          {isAuto && <span className="rep-auto-tag"> logged automatically</span>}
        </span>
      </div>
    );
  });

  return (
    <div className="rep-card">
      <div className="field-label">Today's Reps</div>
      <div className="proto-stats">
        <strong>{done} / {total}</strong> reps today &middot;{' '}
        {done > 0 ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>}{' '}
        {done === total ? 'Full wire day.' : done > 0 ? 'Votes being cast.' : 'The first rep is the hardest. It takes two minutes.'}
      </div>
      <div>{rows}</div>
    </div>
  );
}

function CarriedNote() {
  const { sessions, ackCarriedNote } = useApp();
  if (!sessions) return null;
  const y = getCarriedNote(sessions);
  if (!y) return null;
  return (
    <div className="carried-note">
      <div className="carried-note-label">Note to self, from yesterday</div>
      <div className="carried-note-text">{y.tomorrowNote}</div>
      <button className="ghost-btn" onClick={() => ackCarriedNote(y.date)}>Noted</button>
    </div>
  );
}

function WeeklyReview() {
  const { sessions, milestones, circuit, meditation, weeklyReviews, saveWeeklyReview } = useApp();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');

  if (!sessions || !milestones || !circuit || !meditation || !weeklyReviews) return null;

  const stats = weekRangeStats({ sessions, milestones, circuit, meditation });
  const wk = weekKey();
  const existing = weeklyReviews.find((r) => r.week === wk);
  const showForm = !existing || editing;

  function startEdit() {
    setText(existing.text);
    setEditing(true);
  }

  function submit() {
    const ok = saveWeeklyReview(wk, text);
    if (ok) { setEditing(false); setText(''); }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
  }

  return (
    <div className="rep-card">
      <div className="field-label">Weekly Review</div>
      <div className="session-sub">Ten minutes, once a week. Look at the week as data, then answer one question.</div>
      <div className="wr-stats">
        <strong>{stats.closes}/7</strong> sessions closed &middot; <strong>{stats.msCount}</strong> milestones &middot;{' '}
        <strong>{stats.circuitCount}</strong> wired &middot; <strong>{stats.medMinutes}</strong> vault min
      </div>
      <div className="wr-question">What's the single behavior that, repeated next week, casts the most votes?</div>
      {!showForm ? (
        <>
          <div className="wr-answer">{existing.text}</div>
          <button className="session-edit-btn" onClick={startEdit}>Edit</button>
        </>
      ) : (
        <div className="session-input-row">
          <input
            type="text"
            maxLength={180}
            placeholder="One behavior, repeated..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button className="primary-btn" onClick={submit}>Save</button>
        </div>
      )}
    </div>
  );
}

function ProtoSection({ id, title, html }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={'proto-section' + (open ? ' open' : '')} id={'proto-section-' + id}>
      <button className="proto-head" aria-expanded={open} aria-controls={'proto-body-' + id} onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <span className="proto-chev">&#9662;</span>
      </button>
      <div className="proto-body" id={'proto-body-' + id} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function MorningScript() {
  const [speaking, setSpeaking] = useState(false);

  function toggle() {
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      if (speaking) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      setSpeaking(true);
      PROTOCOL_SCRIPT.forEach((line, i) => {
        const u = new SpeechSynthesisUtterance(line);
        u.rate = 0.85;
        u.pitch = 0.95;
        if (i === PROTOCOL_SCRIPT.length - 1) {
          u.onend = () => setSpeaking(false);
        }
        window.speechSynthesis.speak(u);
      });
    } catch (e) {}
  }

  return (
    <>
      <div className="script-card">
        {PROTOCOL_SCRIPT.map((line, i) => (
          <p className="script-line" key={i}>{line}</p>
        ))}
      </div>
      <button className="ghost-btn" onClick={toggle}>{speaking ? 'Stop' : 'Read aloud'}</button>
      <p style={{ marginTop: 14 }}>Read it out loud, or let it read to you. The same words daily is a feature, not a bug — repetition is the mechanism.</p>
    </>
  );
}

export default function ProtocolTab() {
  return (
    <>
      <div className="proto-sub">The daily reps up top. The full field manual below — how the wiring happens, and what "letting the universe align" actually means in practice.</div>
      <CarriedNote />
      <RepsChecklist />
      <WeeklyReview />
      {PROTOCOL_SECTIONS.map((s) =>
        s.id === 's4' ? (
          <ProtoSectionWithScript key={s.id} title={s.title} />
        ) : (
          <ProtoSection key={s.id} id={s.id} title={s.title} html={s.html} />
        )
      )}
    </>
  );
}

function ProtoSectionWithScript({ title }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={'proto-section' + (open ? ' open' : '')}>
      <button className="proto-head" onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <span className="proto-chev">&#9662;</span>
      </button>
      <div className="proto-body">{open && <MorningScript />}</div>
    </div>
  );
}
