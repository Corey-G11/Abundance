import { useEffect, useRef, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { circuitStatusPhrase } from '../lib/derived.js';

const W = 600, H = 600, CX = 300, CY = 300, RING_R = 205, NODE_R = 34, HUB_R = 48, CHARGE_R = 40;
const CIRCUMFERENCE = 2 * Math.PI * CHARGE_R;

function getReduceMotion() {
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    return false;
  }
}

function layoutNodes(nodes) {
  const n = nodes.length;
  return nodes.map((node, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / (n || 1);
    const nx = CX + RING_R * Math.cos(angle);
    const ny = CY + RING_R * Math.sin(angle);
    const dx = nx - CX, dy = ny - CY;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / dist, uy = dy / dist;
    const x1 = CX + ux * (HUB_R + 3), y1 = CY + uy * (HUB_R + 3);
    const x2 = nx - ux * (NODE_R + 3), y2 = ny - uy * (NODE_R + 3);
    return { node, nx, ny, x1, y1, x2, y2 };
  });
}

export default function CircuitTab() {
  const { circuit, activateCircuitNode, deactivateCircuitNode, addCircuitNode, removeCircuitNode } = useApp();
  const [label, setLabel] = useState('');
  const svgRef = useRef(null);
  const wireRefs = useRef({});
  const ringRefs = useRef({});
  const groupRefs = useRef({});
  const pressRef = useRef(null);
  const reduceMotion = useRef(getReduceMotion());

  const nodes = circuit ? circuit.nodes : [];
  const laid = layoutNodes(nodes);

  // Replay the wire draw-in for every currently-activated wire whenever the
  // node set changes — matches the original's "full satisfying replay" feel
  // rather than only animating the just-changed one.
  useEffect(() => {
    nodes.forEach((n) => {
      if (!n.activated) return;
      const path = wireRefs.current[n.id];
      if (!path) return;
      try {
        const len = path.getTotalLength();
        if (reduceMotion.current || !len) { path.style.strokeDashoffset = '0'; return; }
        path.style.transition = 'none';
        path.style.strokeDasharray = String(len);
        path.style.strokeDashoffset = String(len);
        path.getBoundingClientRect();
        requestAnimationFrame(() => {
          path.style.transition = 'stroke-dashoffset .6s ease';
          path.style.strokeDashoffset = '0';
        });
      } catch (e) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      }
    });
  }, [nodes]);

  const spawnSpark = useCallback((id) => {
    if (reduceMotion.current) return;
    try {
      const svg = svgRef.current;
      const group = groupRefs.current[id];
      if (!svg || !group) return;
      const nx = parseFloat(group.getAttribute('data-cx'));
      const ny = parseFloat(group.getAttribute('data-cy'));
      const spark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      spark.setAttribute('r', '5');
      spark.setAttribute('class', 'circuit-spark');
      spark.setAttribute('cx', String(CX));
      spark.setAttribute('cy', String(CY));
      svg.appendChild(spark);
      let start = null;
      const duration = 450;
      function tick(ts) {
        if (!start) start = ts;
        const t = Math.min((ts - start) / duration, 1);
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        spark.setAttribute('cx', String(CX + (nx - CX) * ease));
        spark.setAttribute('cy', String(CY + (ny - CY) * ease));
        if (t < 1) requestAnimationFrame(tick);
        else if (spark.parentNode) spark.parentNode.removeChild(spark);
      }
      requestAnimationFrame(tick);
    } catch (e) {}
  }, []);

  const pulseNode = useCallback((id) => {
    const group = groupRefs.current[id];
    if (!group) return;
    group.classList.add('pulse');
    setTimeout(() => group.classList.remove('pulse'), 500);
  }, []);

  const chargeDuration = useCallback((type) => {
    if (reduceMotion.current) return 60;
    return type === 'deactivate' ? 1500 : 950;
  }, []);

  const cancelPress = useCallback(() => {
    const ps = pressRef.current;
    if (!ps) return;
    const { id, type, startTs, rafId } = ps;
    const elapsed = startTs !== null ? performance.now() - startTs : 0;
    if (rafId) cancelAnimationFrame(rafId);
    const ring = ringRefs.current[id];
    if (ring) {
      ring.classList.remove('charging');
      ring.style.strokeDashoffset = String(CIRCUMFERENCE);
    }
    pressRef.current = null;
    if (type === 'deactivate' && elapsed < 180) pulseNode(id);
  }, [pulseNode]);

  const completePress = useCallback(() => {
    const ps = pressRef.current;
    if (!ps) return;
    const { id, type } = ps;
    pressRef.current = null;
    if (type === 'activate') {
      activateCircuitNode(id);
      spawnSpark(id);
    } else {
      deactivateCircuitNode(id);
    }
  }, [activateCircuitNode, deactivateCircuitNode, spawnSpark]);

  const startPress = useCallback((id) => {
    const node = nodes.find((n) => n.id === id);
    if (!node) return;
    cancelPress();
    const type = node.activated ? 'deactivate' : 'activate';
    const duration = chargeDuration(type);
    pressRef.current = { id, type, startTs: null, duration, rafId: null };
    const ring = ringRefs.current[id];
    if (ring) {
      ring.classList.add('charging');
      ring.style.stroke = type === 'deactivate' ? 'var(--danger)' : 'var(--gold)';
    }
    function tick(ts) {
      const ps = pressRef.current;
      if (!ps || ps.id !== id) return;
      if (ps.startTs === null) ps.startTs = ts;
      const elapsed = ts - ps.startTs;
      const progress = Math.min(elapsed / duration, 1);
      if (ring) ring.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress));
      if (progress >= 1) { completePress(); return; }
      ps.rafId = requestAnimationFrame(tick);
    }
    pressRef.current.rafId = requestAnimationFrame(tick);
  }, [nodes, cancelPress, chargeDuration, completePress]);

  function onPointerDown(e, id) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    startPress(id);
  }
  function onPointerUp() { cancelPress(); }
  function onPointerLeave(id) {
    const ps = pressRef.current;
    if (!ps || ps.id !== id) return;
    cancelPress();
  }
  function onKeyDown(e, id) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      const node = nodes.find((n) => n.id === id);
      if (!node) return;
      if (node.activated) deactivateCircuitNode(id);
      else { activateCircuitNode(id); spawnSpark(id); }
    }
  }

  function handleAdd() {
    if (addCircuitNode(label)) setLabel('');
  }
  function onAddKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); handleAdd(); }
  }

  if (!circuit) return null;

  const total = nodes.length;
  const done = nodes.filter((n) => n.activated).length;
  const allWired = total > 0 && done === total;
  const customs = nodes.filter((n) => n.custom);

  return (
    <>
      <div className="circuit-subtitle">Hold a node to wire it in. Hold a lit one to release it.</div>
      <div className="circuit-stats">
        <strong>{done} / {total}</strong> wired &middot;{' '}
        {done > 0 ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>} {circuitStatusPhrase(done, total)}
      </div>
      <div className="circuit-wrap">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={'circuit-svg' + (allWired ? ' fully-wired' : '')}
        >
          <circle className="circuit-hub-circle" cx={CX} cy={CY} r={HUB_R} />
          <text className="circuit-hub-text" x={CX} y={CY}>I AM</text>
          {laid.map(({ node, nx, ny, x1, y1, x2, y2 }) => (
            <g
              key={node.id}
              className={'circuit-node-group' + (node.activated ? ' activated' : '')}
              data-id={node.id}
              data-cx={nx.toFixed(1)}
              data-cy={ny.toFixed(1)}
              tabIndex={0}
              role="button"
              aria-pressed={node.activated ? 'true' : 'false'}
              aria-label={node.label + (node.activated ? ', wired in' : ', not yet wired')}
              ref={(el) => { groupRefs.current[node.id] = el; }}
              onPointerDown={(e) => onPointerDown(e, node.id)}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={() => onPointerLeave(node.id)}
              onKeyDown={(e) => onKeyDown(e, node.id)}
            >
              <path
                className="circuit-wire"
                ref={(el) => { wireRefs.current[node.id] = el; }}
                d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`}
              />
              <circle
                className="circuit-charge-ring"
                ref={(el) => { ringRefs.current[node.id] = el; }}
                cx={nx.toFixed(1)}
                cy={ny.toFixed(1)}
                r={CHARGE_R}
                strokeDasharray={CIRCUMFERENCE.toFixed(1)}
                strokeDashoffset={CIRCUMFERENCE.toFixed(1)}
              />
              <circle className="circuit-node-circle" cx={nx.toFixed(1)} cy={ny.toFixed(1)} r={NODE_R} />
              <text className="circuit-node-check" x={nx.toFixed(1)} y={(ny + 1).toFixed(1)}>&#10003;</text>
              <text className="circuit-node-label" x={nx.toFixed(1)} y={(ny + NODE_R + 17).toFixed(1)}>{node.label}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="circuit-add-row">
        <input
          type="text"
          maxLength={20}
          placeholder="Add your own (e.g. RELENTLESS)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={onAddKeyDown}
        />
        <button className="primary-btn" onClick={handleAdd} disabled={total >= 12}>Add</button>
      </div>
      <div className="circuit-custom-list">
        {customs.map((n) => (
          <span className="circuit-chip" key={n.id}>
            {n.label}
            <button onClick={() => removeCircuitNode(n.id)} aria-label="Remove">&times;</button>
          </span>
        ))}
      </div>
    </>
  );
}
