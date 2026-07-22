import { todayKey } from '../lib/dates.js';

export function defaultVision() {
  return {
    identity: "I'm becoming a trader who executes with clarity, manages risk without hesitation, and treats every session as one data point in a much bigger system.",
    cards: [
      { id: 'mastery', symbol: 'MASTERY', text: "My edge is tested and mine. I follow my rules without needing every trade to prove something. Consistency compounds. Intensity doesn't." },
      { id: 'abundance', symbol: 'ABUNDANCE', text: 'My funded accounts scale because the process works, not because I forced an outcome. Money follows discipline, not urgency.' },
      { id: 'freedom', symbol: 'FREEDOM', text: 'My mornings are unhurried. I trade my session, then the day is mine. Trading serves my life. It doesn\'t consume it.' },
      { id: 'legacy', symbol: 'LEGACY', text: "What I'm building compounds past any single account: the systems, the tools, the reputation. I'm patient inside a long game." }
    ]
  };
}

export function defaultDaily() {
  return { gratitude: [], reframes: [], affirmationDate: '', affirmationIndex: 0 };
}

export function defaultMilestones() {
  return [
    { id: 'm1', title: 'Built a tested, rules-based trading system', completed: false, custom: false, completedDate: null },
    { id: 'm2', title: 'Passed a funded account evaluation', completed: false, custom: false, completedDate: null },
    { id: 'm3', title: 'Went live on a funded account', completed: false, custom: false, completedDate: null },
    { id: 'm4', title: 'Closed the first fully profitable month', completed: false, custom: false, completedDate: null },
    { id: 'm5', title: 'Received the first payout', completed: false, custom: false, completedDate: null },
    { id: 'm6', title: 'Scaled across multiple funded accounts', completed: false, custom: false, completedDate: null },
    { id: 'm7', title: 'Reached a consistent monthly income target', completed: false, custom: false, completedDate: null },
    { id: 'm8', title: 'Trading funds a life of full freedom and choice', completed: false, custom: false, completedDate: null }
  ];
}

export function defaultCircuit() {
  return {
    nodes: [
      { id: 'c1', label: 'DISCIPLINED', activated: false, custom: false, activatedDate: null },
      { id: 'c2', label: 'PATIENT', activated: false, custom: false, activatedDate: null },
      { id: 'c3', label: 'CALM', activated: false, custom: false, activatedDate: null },
      { id: 'c4', label: 'FOCUSED', activated: false, custom: false, activatedDate: null },
      { id: 'c5', label: 'CONSISTENT', activated: false, custom: false, activatedDate: null },
      { id: 'c6', label: 'CONFIDENT', activated: false, custom: false, activatedDate: null },
      { id: 'c7', label: 'GROUNDED', activated: false, custom: false, activatedDate: null },
      { id: 'c8', label: 'PRESENT', activated: false, custom: false, activatedDate: null }
    ]
  };
}

export function defaultMeditation() {
  return { voice: false, chime: true, completed: 0, minutes: 0, history: [] };
}

export function defaultProtocol() {
  return { date: todayKey(), checked: [], autoTags: {} };
}

export function defaultWeeklyReviews() {
  return [];
}

export function defaultSessions() {
  return [];
}
