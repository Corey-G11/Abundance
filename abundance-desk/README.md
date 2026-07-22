# Abundance Desk

A personal terminal for the trader you're building yourself into. Installable PWA, works fully offline, all data stored on your device.

Six sections: **Portfolio** (identity thesis), **The Desk** (daily bias, session log, reframes, gratitude), **The Curve** (milestones as an equity curve), **The Circuit** (identity constellation), **The Vault** (guided visualizations), and **Wiring Protocol** (daily reps + the field manual).

---

## Getting it on your phone

### 1. Deploy it

The fastest path is Vercel. From this folder:

```bash
npm install
npx vercel --prod
```

That gives you a URL like `abundance-desk-xxxx.vercel.app`. First run will ask you to log in and confirm a couple of defaults — accept them; the included `vercel.json` already has the right settings.

Netlify works identically if you prefer it (`npx netlify deploy --prod`); build command `npm run build`, publish directory `dist`.

### 2. Install it on your phone

Open your deployed URL on your phone, then:

- **iPhone (Safari):** Share → **Add to Home Screen**
- **Android (Chrome):** menu (⋮) → **Install app** / **Add to home screen**

It installs like a native app — own icon, no browser chrome, opens straight into the terminal. After the first load it works with no connection at all.

---

## Your data

Everything lives in **IndexedDB on your device**. No account, no server, no sync. That means:

- It works on a plane, in a basement, with your phone in airplane mode.
- Nobody else can see it, including me.
- **It's per-device.** Your phone and your laptop keep separate copies.
- Clearing your browser's site data will erase it.

Use **Export your data** in the footer periodically. It downloads a single JSON file with everything — sessions, milestones, circuit, reps, weekly reviews. Worth doing before you switch phones.

---

## Reframe It: offline vs. live AI

**By default, Reframe It runs entirely offline.** It matches your thought against grounded reframes covering the usual patterns — FOMO, revenge-trade urges, feeling behind, fear, comparison, boredom, post-loss spirals, burnout, and the pull to size up. No API key, no cost, works with no signal.

If you want live AI reframes instead, they're one env var away:

1. In your Vercel project: **Settings → Environment Variables**
2. Add `ANTHROPIC_API_KEY` with your key from [console.anthropic.com](https://console.anthropic.com)
3. Redeploy

Then tick **"Use live AI"** under the reframe box. The key stays server-side in `api/reframe.js` and never reaches the browser. If the call fails or times out, it falls back to the offline bank automatically — you'll see a note when that happens.

The live prompt carries the same guardrails as the offline bank: never suggests sizing up, never frames revenge trading as reasonable, never implies a guaranteed outcome, no specific trading advice, no hype.

---

## Local development

```bash
npm install
npm run dev      # dev server
npm run build    # production build → dist/
npm run preview  # serve the built app locally
npm test         # jsdom test suites against the real build
npm run lint
```

Note: `npm run dev` won't have the `/api/reframe` endpoint (that's a Vercel serverless function). Reframe It falls back to the offline bank locally, which is the default behavior anyway.

---

## Architecture

```
src/
  lib/
    db.js              Dexie (IndexedDB) key-value store
    dates.js           date keys, week keys, debounce
    derived.js         streaks, weekly stats, ticker items — pure functions
  data/
    defaults.js        default state for every slice
    affirmations.js    20 daily bias lines + position tags
    meditations.js     5 guided sessions, step-by-step
    protocolReps.js    8 daily reps + morning script
    protocolSections.js  the field manual
    reframeBank.js     offline reframe engine
  context/
    AppContext.jsx     all state + every mutator, persisted through Dexie
  components/          one file per tab, plus shared pieces
api/
  reframe.js           optional Vercel function for live AI
```

State lives in one context, persists through debounced Dexie writes, and every derived number (streaks, weekly rollups, ticker) is computed from that state rather than stored separately — so nothing can drift out of sync.

### Tests

Two suites run against the **actual production build** in jsdom with a real in-memory IndexedDB (`fake-indexeddb`), not mocks:

- `test/app.test.mjs` — boot, render, all six tabs, interactions, and persistence across a simulated reload
- `test/interactions.test.mjs` — Circuit press-and-hold timing, the offline reframe categorizer, and the full meditation player sequence

---

## Notes

- **Voice guidance** (in The Vault, on your Core Thesis, and on the morning script) uses your device's built-in text-to-speech. Quality varies by phone — it'll sound more functional than a meditation-app narrator. The timed text and breathing ring carry the experience on their own if you'd rather leave it off.
- **Reduced motion** is respected throughout — animations shorten or disable if you have that enabled system-wide.
- **The daily reps checklist resets each morning.** Yesterday's reps aren't lost, they're just no longer today's.
