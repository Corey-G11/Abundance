import { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { MEDITATIONS, getMeditation, meditationTotalSec } from '../data/meditations.js';

let audioCtx = null;

function getReduceMotion() {
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    return false;
  }
}

function applyBreathClass(ring, breath) {
  if (breath === 'hold') return;
  ring.classList.remove('inhale', 'exhale', 'neutral');
  if (breath === 'in') ring.classList.add('inhale');
  else if (breath === 'out') ring.classList.add('exhale');
  else ring.classList.add('neutral');
}

export default function VaultTab() {
  const { meditation, recordMeditationCompletion, toggleMeditationSetting } = useApp();
  const [view, setView] = useState('list');
  const [activeId, setActiveId] = useState(null);
  const [lastMinutes, setLastMinutes] = useState(0);
  const [pauseLabel, setPauseLabel] = useState('Pause');
  const [stepCountLabel, setStepCountLabel] = useState('');

  const settingsRef = useRef({ voice: false, chime: true });
  useEffect(() => {
    if (meditation) settingsRef.current = { voice: meditation.voice, chime: meditation.chime };
  }, [meditation]);

  const medRef = useRef({
    activeId: null, stepIndex: 0, elapsedMs: 0, totalMs: 0, stepDurMs: 0,
    stepStartedAt: 0, remaining: 0, elapsedInStep: 0, stepTargetPct: 0,
    currentBreath: null, timerId: null, paused: false
  });
  const reduceMotion = useRef(getReduceMotion());
  const textRef = useRef(null);
  const ringRef = useRef(null);
  const barRef = useRef(null);
  const advanceRef = useRef(null);

  function speakLine(text) {
    if (!settingsRef.current.voice) return;
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.86;
      u.pitch = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stopSpeech() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function playChime() {
    if (!settingsRef.current.chime) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      const now = audioCtx.currentTime;
      [523.25, 392.0].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.10 / (i + 1), now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 2.3);
      });
    } catch (e) {}
  }

  const completeMeditation = useCallback(() => {
    const med = medRef.current;
    if (med.timerId) { clearTimeout(med.timerId); med.timerId = null; }
    stopSpeech();
    const finishedId = med.activeId;
    const minutes = Math.max(1, Math.round(med.totalMs / 60000));
    setLastMinutes(minutes);
    recordMeditationCompletion(finishedId, minutes);
    playChime();
    setActiveId(null);
    setView('done');
  }, [recordMeditationCompletion]);

  const runMedStep = useCallback(() => {
    const med = medRef.current;
    const m = getMeditation(med.activeId);
    if (!m) { setView('list'); return; }
    if (med.stepIndex >= m.steps.length) { completeMeditation(); return; }
    const step = m.steps[med.stepIndex];
    med.stepDurMs = step.d * 1000;
    med.stepStartedAt = Date.now();
    med.currentBreath = step.b || null;
    med.paused = false;

    if (textRef.current) textRef.current.classList.add('fading');
    setTimeout(() => {
      if (textRef.current) {
        textRef.current.textContent = step.t;
        textRef.current.classList.remove('fading');
      }
    }, 300);

    setStepCountLabel(`${med.stepIndex + 1} / ${m.steps.length}`);

    const ring = ringRef.current;
    if (ring && !reduceMotion.current) {
      ring.style.transitionDuration = (step.b ? step.d : 3) + 's';
      applyBreathClass(ring, step.b || 'neutral');
    }

    const bar = barRef.current;
    if (bar && med.totalMs > 0) {
      const startPct = (med.elapsedMs / med.totalMs) * 100;
      const targetPct = ((med.elapsedMs + med.stepDurMs) / med.totalMs) * 100;
      med.stepTargetPct = targetPct;
      bar.style.transition = 'none';
      bar.style.width = startPct + '%';
      void bar.offsetWidth;
      bar.style.transition = `width ${step.d}s linear`;
      bar.style.width = targetPct + '%';
    }

    speakLine(step.t);
    med.timerId = setTimeout(() => advanceRef.current(), med.stepDurMs);
  }, [completeMeditation]);

  const runMedStepRef = useRef(runMedStep);
  useEffect(() => { runMedStepRef.current = runMedStep; }, [runMedStep]);

  useEffect(() => {
    advanceRef.current = function () {
      const med = medRef.current;
      med.elapsedMs += med.stepDurMs;
      med.stepIndex++;
      runMedStepRef.current();
    };
  }, []);

  function startMeditation(id) {
    exitMeditation(true);
    const m = getMeditation(id);
    if (!m) return;
    const med = medRef.current;
    med.activeId = id;
    med.stepIndex = 0;
    med.elapsedMs = 0;
    med.totalMs = meditationTotalSec(m) * 1000;
    med.paused = false;
    setActiveId(id);
    setPauseLabel('Pause');
    setView('player');
    playChime();
    // Defer to the next tick so the player DOM (text/ring/bar refs) exists.
    setTimeout(() => runMedStepRef.current(), 0);
  }

  function toggleMedPause() {
    const med = medRef.current;
    if (!med.activeId) return;
    const bar = barRef.current;
    const ring = ringRef.current;
    if (!med.paused) {
      if (med.timerId) { clearTimeout(med.timerId); med.timerId = null; }
      const elapsedInStep = Date.now() - med.stepStartedAt;
      med.remaining = Math.max(0, med.stepDurMs - elapsedInStep);
      med.elapsedInStep = med.stepDurMs - med.remaining;
      med.paused = true;
      stopSpeech();
      if (bar) {
        try {
          const w = getComputedStyle(bar).width;
          bar.style.transition = 'none';
          bar.style.width = w;
        } catch (e) {}
      }
      if (ring) {
        try {
          const tr = getComputedStyle(ring).transform;
          ring.style.transitionDuration = '0s';
          if (tr && tr !== 'none') ring.style.transform = tr;
        } catch (e) {}
      }
      setPauseLabel('Resume');
    } else {
      med.paused = false;
      med.stepStartedAt = Date.now() - med.elapsedInStep;
      med.timerId = setTimeout(() => advanceRef.current(), med.remaining);
      if (bar) {
        bar.style.transition = `width ${med.remaining / 1000}s linear`;
        bar.style.width = med.stepTargetPct + '%';
      }
      if (ring && !reduceMotion.current && med.currentBreath && med.currentBreath !== 'hold') {
        ring.style.transform = '';
        ring.style.transitionDuration = (med.remaining / 1000) + 's';
        applyBreathClass(ring, med.currentBreath);
      }
      setPauseLabel('Pause');
    }
  }

  function exitMeditation(silent) {
    const med = medRef.current;
    if (med.timerId) { clearTimeout(med.timerId); med.timerId = null; }
    stopSpeech();
    med.activeId = null;
    med.paused = false;
    setActiveId(null);
    if (!silent) setView('list');
  }

  // Clean up any live timer/speech if the component unmounts mid-session.
  useEffect(() => () => {
    if (medRef.current.timerId) clearTimeout(medRef.current.timerId);
    stopSpeech();
  }, []);

  if (!meditation) return null;

  if (view === 'player') {
    const m = getMeditation(activeId);
    if (!m) return null;
    return (
      <div className="player">
        <div className="player-progress" ref={barRef}></div>
        <div className="player-title">{m.title}</div>
        <div className="player-step-count">{stepCountLabel}</div>
        <div className="breath-ring-wrap"><div className="breath-ring" ref={ringRef}></div></div>
        <div className="med-text" ref={textRef}></div>
        <div className="player-controls">
          <button className="ghost-btn" onClick={toggleMedPause}>{pauseLabel}</button>
          <button className="ghost-btn" onClick={() => exitMeditation(false)}>End</button>
        </div>
      </div>
    );
  }

  if (view === 'done') {
    return (
      <div className="player">
        <div className="med-done-mark">&#10003;</div>
        <div className="med-done-title">Session complete</div>
        <div className="med-done-sub">&asymp; {lastMinutes} min logged. The quiet work counts too.</div>
        <div className="player-controls">
          <button className="primary-btn" onClick={() => setView('list')}>Done</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="vault-sub">Guided visualizations. Close your eyes and rehearse the life your discipline is building.</div>
      <div className="vault-stats">
        {meditation.completed > 0 ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>}{' '}
        <strong>{meditation.completed}</strong> session{meditation.completed === 1 ? '' : 's'} &middot; {meditation.minutes} min in the vault
      </div>
      <div className="med-toggle-row">
        <button
          className={'med-toggle' + (meditation.voice ? ' on' : '')}
          aria-pressed={meditation.voice ? 'true' : 'false'}
          onClick={() => toggleMeditationSetting('voice')}
        >
          <span className="dot"></span>VOICE GUIDANCE
        </button>
        <button
          className={'med-toggle' + (meditation.chime ? ' on' : '')}
          aria-pressed={meditation.chime ? 'true' : 'false'}
          onClick={() => toggleMeditationSetting('chime')}
        >
          <span className="dot"></span>CHIME
        </button>
      </div>
      {MEDITATIONS.map((m) => {
        const mins = Math.round(meditationTotalSec(m) / 60);
        return (
          <button className="med-card" key={m.id} onClick={() => startMeditation(m.id)}>
            <span className="med-tag">{m.tag}</span>
            <span className="med-info">
              <span className="med-title" style={{ display: 'block' }}>{m.title}</span>
              <span className="med-desc" style={{ display: 'block' }}>{m.desc}</span>
            </span>
            <span className="med-duration">&asymp;{mins} min</span>
          </button>
        );
      })}
    </>
  );
}
