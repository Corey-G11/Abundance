import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext.jsx';

function EquityCurveSVG({ milestones }) {
  const pathRef = useRef(null);
  const W = 640, H = 200, padL = 20, padR = 20, padT = 20, padB = 20;
  const n = milestones.length;

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    try {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const len = path.getTotalLength();
      if (reduce || !len) { path.style.strokeDashoffset = '0'; return; }
      path.style.transition = 'none';
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
      path.getBoundingClientRect();
      requestAnimationFrame(() => {
        path.style.transition = 'stroke-dashoffset 1.1s ease';
        path.style.strokeDashoffset = '0';
      });
    } catch (e) {
      path.style.strokeDasharray = 'none';
      path.style.strokeDashoffset = '0';
    }
  }, [milestones]);

  if (n === 0) {
    return <svg viewBox={`0 0 ${W} ${H}`} className="curve-svg"></svg>;
  }

  const points = milestones.map((m, i) => {
    const t = n > 1 ? i / (n - 1) : 0;
    const x = padL + t * (W - padL - padR);
    const y = (H - padB) - Math.pow(t, 1.6) * (H - padT - padB);
    return { x, y, completed: !!m.completed };
  });
  const linePath = points.map((p, i) => (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  const last = points[points.length - 1];
  const first = points[0];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${H - padB} L ${first.x.toFixed(1)} ${H - padB} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="curve-svg">
      <defs>
        <linearGradient id="curveFillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C9A24B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#C9A24B" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => {
        const gy = (padT + f * (H - padT - padB)).toFixed(1);
        return <line key={f} x1={padL} y1={gy} x2={W - padR} y2={gy} className="curve-grid" />;
      })}
      <path d={areaPath} fill="url(#curveFillGrad)" stroke="none" />
      <path ref={pathRef} d={linePath} className="curve-line" />
      {points.map((p, i) => {
        const m = milestones[i];
        const tip = `${i + 1}. ${m.title}${m.completed ? ' — reached' : ''}`;
        return (
          <circle
            key={m.id}
            cx={p.x.toFixed(1)}
            cy={p.y.toFixed(1)}
            r={p.completed ? 6 : 5}
            className={'curve-node ' + (p.completed ? 'completed' : 'pending')}
          >
            <title>{tip}</title>
          </circle>
        );
      })}
    </svg>
  );
}

export default function CurveTab() {
  const { milestones, toggleMilestone, addMilestone, removeMilestone, renameMilestone } = useApp();

  if (!milestones) return null;

  const total = milestones.length;
  const done = milestones.filter((m) => m.completed).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <>
      <div className="curve-stats">
        <strong>{done} / {total}</strong> milestones &middot;{' '}
        {done > 0 ? <span className="tick-up">&#9650;</span> : <span className="tick-neutral">&#8211;</span>} {pct}%
      </div>
      <div className="curve-chart-wrap">
        <EquityCurveSVG milestones={milestones} />
      </div>
      <div className="milestone-list">
        {milestones.map((m, i) => (
          <div className={'milestone-row ' + (m.completed ? 'completed' : '')} key={m.id}>
            <span className="milestone-index">{i + 1}</span>
            <button className="milestone-check" aria-label="Toggle complete" onClick={() => toggleMilestone(m.id)}>
              {m.completed ? '\u2713' : ''}
            </button>
            <input
              className="milestone-title"
              value={m.title}
              onChange={(e) => renameMilestone(m.id, e.target.value)}
            />
            {m.custom ? (
              <button className="milestone-remove" aria-label="Remove" onClick={() => removeMilestone(m.id)}>&times;</button>
            ) : (
              <span className="milestone-remove-spacer"></span>
            )}
          </div>
        ))}
      </div>
      <button className="add-milestone-btn" onClick={() => addMilestone('New milestone')}>Add a milestone</button>
    </>
  );
}
