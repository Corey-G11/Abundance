import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import Header from './components/Header.jsx';
import Ticker from './components/Ticker.jsx';
import Tabs from './components/Tabs.jsx';
import PortfolioTab from './components/PortfolioTab.jsx';
import DeskTab from './components/DeskTab.jsx';
import CurveTab from './components/CurveTab.jsx';
import CircuitTab from './components/CircuitTab.jsx';
import VaultTab from './components/VaultTab.jsx';
import ProtocolTab from './components/ProtocolTab.jsx';

function Footer() {
  const { exportData } = useApp();
  return (
    <footer className="footer">
      Built for the long game, not the next trade.
      <br />
      <button className="export-link" onClick={exportData}>Export your data</button>
    </footer>
  );
}

function Shell() {
  const [tab, setTab] = useState('portfolio');
  const { loaded } = useApp();

  if (!loaded) return null;

  return (
    <div className="container">
      <Header />
      <Ticker />
      <Tabs active={tab} onChange={setTab} />
      <main className="tab-content fade-in" role="tabpanel" key={tab}>
        {tab === 'portfolio' && <PortfolioTab />}
        {tab === 'desk' && <DeskTab />}
        {tab === 'curve' && <CurveTab />}
        {tab === 'circuit' && <CircuitTab />}
        {tab === 'vault' && <VaultTab />}
        {tab === 'protocol' && <ProtocolTab />}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
