import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { formatDate } from '../lib/dates.js';

export default function ReframeTool() {
  const { daily, submitReframe } = useApp();
  const [thought, setThought] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [useLive, setUseLive] = useState(false);

  if (!daily) return null;

  async function handleSubmit() {
    const trimmed = thought.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setResult(null);
    const outcome = await submitReframe(trimmed, useLive);
    setLoading(false);
    if (outcome) {
      setResult(outcome);
      setThought('');
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="reframe-tool">
      <div className="field-label">Reframe It</div>
      <textarea
        className="reframe-input"
        rows={2}
        placeholder="What's the scarcity thought right now?"
        value={thought}
        onChange={(e) => setThought(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="reframe-controls-row">
        <button className="primary-btn" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Reframing...' : 'Reframe it'}
        </button>
        <label className="live-toggle">
          <input type="checkbox" checked={useLive} onChange={(e) => setUseLive(e.target.checked)} />
          {' '}Use live AI (needs your API key configured on the deploy)
        </label>
      </div>

      {loading && <div className="reframe-loading">Sitting with it for a moment...</div>}
      {!loading && result && (
        <div className="reframe-result">
          <div className="reframe-output">{result.text}</div>
          {result.source === 'offline' && useLive && (
            <div className="reframe-source-note">Live AI wasn't reachable — this came from the offline bank instead.</div>
          )}
        </div>
      )}

      {daily.reframes.length > 0 && (
        <div id="reframe-history">
          <div className="history-label">Recent reframes</div>
          {daily.reframes.slice(0, 10).map((r) => (
            <div className="history-item" key={r.id}>
              <div className="history-thought">&ldquo;{r.thought}&rdquo; &middot; {formatDate(r.date)}</div>
              <div className="history-reframe">{r.reframe}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
