const TABS = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'desk', label: 'The Desk' },
  { id: 'curve', label: 'The Curve' },
  { id: 'circuit', label: 'The Circuit' },
  { id: 'vault', label: 'The Vault' },
  { id: 'protocol', label: 'Wiring Protocol' }
];

export default function Tabs({ active, onChange }) {
  return (
    <nav className="tabs" role="tablist">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={'tab-btn' + (active === t.id ? ' active' : '')}
          role="tab"
          aria-selected={active === t.id ? 'true' : 'false'}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
