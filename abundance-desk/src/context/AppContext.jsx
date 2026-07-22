import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getStored, setStored, getAllStored } from '../lib/db.js';
import { debounce, todayKey } from '../lib/dates.js';
import {
  defaultVision, defaultDaily, defaultMilestones, defaultCircuit,
  defaultMeditation, defaultProtocol, defaultWeeklyReviews, defaultSessions
} from '../data/defaults.js';
import { MEDITATION_REP_MAP } from '../data/meditations.js';
import { getOfflineReframe } from '../data/reframeBank.js';
import { AFFIRMATIONS } from '../data/affirmations.js';
import { getTodaysAffirmationIndex } from '../lib/derived.js';

const AppContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }) {
  const [loaded, setLoaded] = useState(false);
  const [vision, setVisionState] = useState(null);
  const [daily, setDailyState] = useState(null);
  const [milestones, setMilestonesState] = useState(null);
  const [circuit, setCircuitState] = useState(null);
  const [sessions, setSessionsState] = useState(null);
  const [meditation, setMeditationState] = useState(null);
  const [protocol, setProtocolState] = useState(null);
  const [weeklyReviews, setWeeklyReviewsState] = useState(null);
  const [savedFlash, setSavedFlash] = useState(0);

  const saveVision = useRef(debounce((v) => setStored('vision', v), 700)).current;
  const saveDaily = useRef(debounce((v) => setStored('daily', v), 700)).current;
  const saveMilestones = useRef(debounce((v) => setStored('milestones', v), 500)).current;
  const saveCircuit = useRef(debounce((v) => setStored('circuit', v), 500)).current;
  const saveSessions = useRef(debounce((v) => setStored('sessions', v), 500)).current;
  const saveMeditation = useRef(debounce((v) => setStored('meditation', v), 500)).current;
  const saveProtocol = useRef(debounce((v) => setStored('protocol', v), 500)).current;
  const saveWeeklyReviews = useRef(debounce((v) => setStored('weeklyReviews', v), 500)).current;

  const flashSaved = useCallback(() => setSavedFlash((n) => n + 1), []);

  // ---- initial load ----
  useEffect(() => {
    (async () => {
      const v = await getStored('vision', defaultVision());
      const d = await getStored('daily', defaultDaily());
      const m = await getStored('milestones', defaultMilestones());
      const c = await getStored('circuit', defaultCircuit());
      const s = await getStored('sessions', defaultSessions());
      const med = await getStored('meditation', defaultMeditation());
      let p = await getStored('protocol', defaultProtocol());
      if (p.date !== todayKey()) p = defaultProtocol();
      const wr = await getStored('weeklyReviews', defaultWeeklyReviews());

      setVisionState(v);
      setDailyState(d);
      setMilestonesState(m);
      setCircuitState(c);
      setSessionsState(s);
      setMeditationState(med);
      setProtocolState(p);
      setWeeklyReviewsState(wr);
      setLoaded(true);
    })();
  }, []);

  // ---- persist on change (after initial load) ----
  useEffect(() => { if (loaded && vision) { saveVision(vision); flashSaved(); } }, [vision]);
  useEffect(() => { if (loaded && daily) { saveDaily(daily); flashSaved(); } }, [daily]);
  useEffect(() => { if (loaded && milestones) { saveMilestones(milestones); flashSaved(); } }, [milestones]);
  useEffect(() => { if (loaded && circuit) { saveCircuit(circuit); flashSaved(); } }, [circuit]);
  useEffect(() => { if (loaded && sessions) { saveSessions(sessions); flashSaved(); } }, [sessions]);
  useEffect(() => { if (loaded && meditation) { saveMeditation(meditation); } }, [meditation]);
  useEffect(() => { if (loaded && protocol) { saveProtocol(protocol); } }, [protocol]);
  useEffect(() => { if (loaded && weeklyReviews) { saveWeeklyReviews(weeklyReviews); } }, [weeklyReviews]);

  // ================= PROTOCOL REPS =================

  const autoCheckProtocolRep = useCallback((id) => {
    setProtocolState((prev) => {
      let p = prev && prev.date === todayKey() ? prev : defaultProtocol();
      const checked = p.checked.includes(id) ? p.checked : [...p.checked, id];
      const autoTags = { ...(p.autoTags || {}), [id]: true };
      return { ...p, checked, autoTags };
    });
  }, []);

  const toggleProtocolRep = useCallback((id) => {
    setProtocolState((prev) => {
      let p = prev && prev.date === todayKey() ? prev : defaultProtocol();
      const has = p.checked.includes(id);
      const checked = has ? p.checked.filter((x) => x !== id) : [...p.checked, id];
      const autoTags = { ...(p.autoTags || {}) };
      delete autoTags[id];
      return { ...p, checked, autoTags };
    });
  }, []);

  // ================= PORTFOLIO =================

  const updateIdentity = useCallback((text) => {
    setVisionState((prev) => ({ ...prev, identity: text }));
  }, []);

  const updateCardText = useCallback((cardId, text) => {
    setVisionState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, text } : c))
    }));
  }, []);

  const markThesisRead = useCallback(() => {
    autoCheckProtocolRep('p2');
  }, [autoCheckProtocolRep]);

  // ================= DESK: affirmation / gratitude =================

  const shuffleAffirmation = useCallback(() => {
    setDailyState((prev) => {
      let idx = Math.floor(Math.random() * AFFIRMATIONS.length);
      if (AFFIRMATIONS.length > 1 && idx === getTodaysAffirmationIndex(prev)) {
        idx = (idx + 1) % AFFIRMATIONS.length;
      }
      return { ...prev, affirmationDate: todayKey(), affirmationIndex: idx };
    });
  }, []);

  const addGratitude = useCallback((text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setDailyState((prev) => ({
      ...prev,
      gratitude: [{ id: 'g' + Date.now(), text: trimmed, date: new Date().toISOString() }, ...prev.gratitude]
    }));
  }, []);

  const removeGratitude = useCallback((id) => {
    setDailyState((prev) => ({ ...prev, gratitude: prev.gratitude.filter((g) => g.id !== id) }));
  }, []);

  // ================= DESK: reframe =================

  const submitReframe = useCallback(async (thought, useLiveApi) => {
    const trimmed = thought.trim();
    if (!trimmed) return null;
    let text = null;
    let source = 'offline';

    if (useLiveApi) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        const resp = await fetch('/api/reframe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ thought: trimmed }),
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (resp.ok) {
          const data = await resp.json();
          if (data.reframe) { text = data.reframe; source = 'live'; }
        }
      } catch (e) {
        // fall through to offline bank
      }
    }

    if (!text) {
      // A brief deliberate pause even for the instant offline lookup — "sitting
      // with it for a moment" should still feel like a moment, not a keyword match.
      await new Promise((r) => setTimeout(r, 650 + Math.random() * 250));
      text = getOfflineReframe(trimmed);
      source = 'offline';
    }

    setDailyState((prev) => ({
      ...prev,
      reframes: [{ id: 'r' + Date.now(), thought: trimmed, reframe: text, source, date: new Date().toISOString() }, ...prev.reframes].slice(0, 20)
    }));

    return { text, source };
  }, []);

  // ================= CURVE: milestones =================

  const toggleMilestone = useCallback((id) => {
    setMilestonesState((prev) => prev.map((m) => {
      if (m.id !== id) return m;
      const completed = !m.completed;
      return { ...m, completed, completedDate: completed ? todayKey() : null };
    }));
  }, []);

  const addMilestone = useCallback((title) => {
    const trimmed = (title || 'New milestone').trim() || 'New milestone';
    setMilestonesState((prev) => [...prev, { id: 'm' + Date.now(), title: trimmed, completed: false, custom: true, completedDate: null }]);
  }, []);

  const removeMilestone = useCallback((id) => {
    setMilestonesState((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const renameMilestone = useCallback((id, title) => {
    setMilestonesState((prev) => prev.map((m) => (m.id === id ? { ...m, title } : m)));
  }, []);

  // ================= CIRCUIT =================

  const activateCircuitNode = useCallback((id) => {
    setCircuitState((prev) => {
      const node = prev.nodes.find((n) => n.id === id);
      if (!node || node.activated) return prev;
      return { ...prev, nodes: prev.nodes.map((n) => (n.id === id ? { ...n, activated: true, activatedDate: todayKey() } : n)) };
    });
  }, []);

  const deactivateCircuitNode = useCallback((id) => {
    setCircuitState((prev) => {
      const node = prev.nodes.find((n) => n.id === id);
      if (!node || !node.activated) return prev;
      return { ...prev, nodes: prev.nodes.map((n) => (n.id === id ? { ...n, activated: false, activatedDate: null } : n)) };
    });
  }, []);

  const addCircuitNode = useCallback((label) => {
    const trimmed = (label || '').trim();
    if (!trimmed) return false;
    let added = false;
    setCircuitState((prev) => {
      if (prev.nodes.length >= 12) return prev;
      added = true;
      return { ...prev, nodes: [...prev.nodes, { id: 'c' + Date.now(), label: trimmed.toUpperCase().slice(0, 20), activated: false, custom: true, activatedDate: null }] };
    });
    return added;
  }, []);

  const removeCircuitNode = useCallback((id) => {
    setCircuitState((prev) => ({ ...prev, nodes: prev.nodes.filter((n) => n.id !== id) }));
  }, []);

  // ================= SESSION LOG =================

  const closeSession = useCallback((note, tomorrowNote) => {
    const trimmedNote = note.trim();
    if (!trimmedNote) return false;
    const trimmedTomorrow = (tomorrowNote || '').trim();
    const key = todayKey();
    setSessionsState((prev) => {
      const existing = prev.find((s) => s.date === key);
      let next;
      if (existing) {
        next = prev.map((s) => (s.date === key ? { ...s, note: trimmedNote, tomorrowNote: trimmedTomorrow } : s));
      } else {
        next = [{ date: key, note: trimmedNote, tomorrowNote: trimmedTomorrow }, ...prev];
      }
      return next.slice(0, 365);
    });
    autoCheckProtocolRep('p7');
    if (trimmedTomorrow) autoCheckProtocolRep('p8');
    return true;
  }, [autoCheckProtocolRep]);

  const ackCarriedNote = useCallback((date) => {
    setSessionsState((prev) => prev.map((s) => (s.date === date ? { ...s, tomorrowNoteAck: true } : s)));
  }, []);

  // ================= VAULT (meditation completion side-effects) =================

  const recordMeditationCompletion = useCallback((meditationId, minutes) => {
    setMeditationState((prev) => {
      const history = [{ date: todayKey(), id: meditationId, minutes }, ...(prev.history || [])].slice(0, 90);
      return { ...prev, completed: prev.completed + 1, minutes: prev.minutes + minutes, history };
    });
    const repIds = MEDITATION_REP_MAP[meditationId];
    if (repIds) repIds.forEach((rid) => autoCheckProtocolRep(rid));
  }, [autoCheckProtocolRep]);

  const toggleMeditationSetting = useCallback((key) => {
    setMeditationState((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // ================= WEEKLY REVIEW =================

  const saveWeeklyReview = useCallback((wk, text) => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    setWeeklyReviewsState((prev) => {
      const existing = prev.find((r) => r.week === wk);
      let next;
      if (existing) {
        next = prev.map((r) => (r.week === wk ? { ...r, text: trimmed } : r));
      } else {
        next = [{ week: wk, text: trimmed, savedDate: todayKey() }, ...prev];
      }
      return next.slice(0, 104);
    });
    return true;
  }, []);

  // ================= EXPORT =================

  const buildExportPayload = useCallback(async () => {
    const all = await getAllStored();
    return { exportedAt: new Date().toISOString(), ...all };
  }, []);

  const exportData = useCallback(async () => {
    try {
      const payload = await buildExportPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `abundance-desk-export-${todayKey().replace(/-/g, '')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.error('Export failed', e);
    }
  }, [buildExportPayload]);

  const value = {
    loaded,
    vision, daily, milestones, circuit, sessions, meditation, protocol, weeklyReviews,
    savedFlash,
    autoCheckProtocolRep, toggleProtocolRep,
    updateIdentity, updateCardText, markThesisRead,
    shuffleAffirmation, addGratitude, removeGratitude, submitReframe,
    toggleMilestone, addMilestone, removeMilestone, renameMilestone,
    activateCircuitNode, deactivateCircuitNode, addCircuitNode, removeCircuitNode,
    closeSession, ackCarriedNote,
    recordMeditationCompletion, toggleMeditationSetting,
    saveWeeklyReview,
    exportData
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
