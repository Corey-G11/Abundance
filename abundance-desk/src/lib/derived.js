import { todayKey, dateKeyOffset, inLast7Days } from './dates.js';
import { AFFIRMATIONS } from '../data/affirmations.js';

export function getTodaysAffirmationIndex(daily) {
  if (daily.affirmationDate === todayKey() && typeof daily.affirmationIndex === 'number') {
    return daily.affirmationIndex;
  }
  const start = new Date(new Date().getFullYear(), 0, 0);
  const diff = new Date() - start;
  const dayOfYear = Math.floor(diff / 86400000);
  return dayOfYear % AFFIRMATIONS.length;
}

export function findSession(sessions, key) {
  return sessions.find((s) => s.date === key);
}

export function computeStreak(sessions) {
  const set = {};
  sessions.forEach((s) => { set[s.date] = 1; });
  const start = set[dateKeyOffset(0)] ? 0 : 1;
  let streak = 0;
  for (let i = start; i < 800; i++) {
    if (set[dateKeyOffset(i)]) streak++;
    else break;
  }
  return streak;
}

export function computeBestStreak(sessions) {
  const set = {};
  sessions.forEach((s) => { set[s.date] = 1; });
  let best = 0;
  let run = 0;
  for (let i = 730; i >= 0; i--) {
    if (set[dateKeyOffset(i)]) { run++; if (run > best) best = run; }
    else run = 0;
  }
  return best;
}

export function getCarriedNote(sessions) {
  if (!sessions) return null;
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    if (s.date === todayKey()) continue;
    if (s.tomorrowNote && !s.tomorrowNoteAck) return s;
    return null;
  }
  return null;
}

export function circuitStatusPhrase(done, total) {
  if (done === 0) return 'Hold one below to begin.';
  if (total > 0 && done === total) return 'Fully wired.';
  const ratio = total ? done / total : 0;
  if (ratio < 0.35) return 'Early signal.';
  if (ratio < 0.7) return 'Pattern forming.';
  return 'Strong confluence.';
}

export function weekRangeStats({ sessions, milestones, circuit, meditation }) {
  let closes = 0;
  let msCount = 0;
  let circuitCount = 0;
  let medMinutes = 0;

  for (let i = 0; i < 7; i++) {
    if (findSession(sessions || [], dateKeyOffset(i))) closes++;
  }
  if (milestones) {
    msCount = milestones.filter((m) => m.completed && m.completedDate && inLast7Days(m.completedDate)).length;
  }
  if (circuit) {
    circuitCount = circuit.nodes.filter((n) => n.activated && n.activatedDate && inLast7Days(n.activatedDate)).length;
  }
  if (meditation && meditation.history) {
    meditation.history.forEach((h) => {
      if (inLast7Days(h.date)) medMinutes += h.minutes;
    });
  }
  return { closes, msCount, circuitCount, medMinutes };
}

export function buildTickerItems({ vision, milestones, circuit, sessions, meditation, protocol, daily }, positionTags, protocolRepsTotal) {
  const items = [];
  if (vision) {
    vision.cards.forEach((c) => {
      items.push({ symbol: c.symbol, status: positionTags[c.id] || 'HELD', up: true });
    });
  }
  if (milestones) {
    const done = milestones.filter((m) => m.completed).length;
    items.push({ symbol: 'MILESTONES', status: `${done}/${milestones.length}`, up: done > 0 });
  }
  if (circuit) {
    const done = circuit.nodes.filter((n) => n.activated).length;
    items.push({ symbol: 'SIGNAL', status: `${done}/${circuit.nodes.length} WIRED`, up: done > 0 });
  }
  if (sessions) {
    const streak = computeStreak(sessions);
    items.push({ symbol: 'STREAK', status: `${streak}D GREEN`, up: streak > 0 });
  }
  if (protocol && protocol.date === todayKey()) {
    const reps = protocol.checked.length;
    items.push({ symbol: 'WIRING', status: `${reps}/${protocolRepsTotal} REPS`, up: reps > 0 });
  }
  if (meditation) {
    items.push({ symbol: 'STILLNESS', status: `${meditation.completed} SESSIONS`, up: meditation.completed > 0 });
  }
  if (daily) {
    const gCount = daily.gratitude.length;
    items.push({ symbol: 'GRATITUDE', status: `${gCount} LOGGED`, up: gCount > 0 });
  }
  return items;
}
