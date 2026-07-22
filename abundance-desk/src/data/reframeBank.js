// Offline reframe engine for the default (no API key) experience.
//
// Matches the same constraints as the live version's system prompt: never
// suggests increasing size, never frames revenge-trading as reasonable,
// never implies a guaranteed outcome, never gives specific trading/financial
// advice, and stays away from hype or toxic positivity. Keyword-matched
// against common categories, with a solid generic fallback.

const CATEGORIES = [
  {
    id: 'fomo',
    keywords: ['missed', 'miss', 'fomo', 'everyone', 'should have', 'left money', 'that move'],
    responses: [
      "That move is gone, and another one is coming — there's no shortage of setups, only a shortage of patience for the next one. Missing a trade costs you nothing. Chasing one to make up for it is the only way this actually gets expensive.",
      "The market printed thousands of moves before today and will print thousands more. This one leaving without you isn't a loss — it's just one you didn't take. Let it go and watch for the next one on your own terms."
    ]
  },
  {
    id: 'revenge',
    keywords: ['make it back', 'make this back', 'get it back', 'win it back', 'earn it back', 'claw back', 'need to win', 'have to win', 'revenge', 'make up for', 'need this trade', 'need this one', 'recover the loss', 'recoup'],
    responses: [
      "The account doesn't know it's down, and it doesn't care when you get it back. The only thing that changes the math is following your rules on the next valid setup — whenever that happens to show up. There's no trade that owes you anything.",
      "Wanting a specific trade to fix an earlier one is the exact moment your rules matter most, not least. The setup either meets your criteria or it doesn't — today's balance isn't part of that decision."
    ]
  },
  {
    id: 'behind',
    keywords: ['behind', 'catch up', 'running out of time', 'not enough time', 'too slow', 'wasting time'],
    responses: [
      "There's no clock on this that you're losing to. A trading career is measured in years of consistent process, not this week's numbers. Being exactly where you are, doing the work today, is not behind anything.",
      "Catching up implies a fixed finish line with a deadline. There isn't one. The only pace that matters is whether today's session was executed well — that's a complete goal on its own, not a lap behind schedule."
    ]
  },
  {
    id: 'doubt',
    keywords: ['doesn\'t work', 'not cut out', 'bad at this', 'terrible at', 'keep messing up', 'can\'t do this', 'not good enough', 'failure'],
    responses: [
      "A system that's been tested doesn't stop working because of a rough stretch — variance is part of what you already knew you signed up for. The question worth asking is whether you followed your own rules, not whether the results felt good.",
      "One stretch of results is data, not a verdict on your ability. Look at the process, not the scoreboard: did you take the trades your rules called for and skip the ones they didn't? That's the actual measure."
    ]
  },
  {
    id: 'fear',
    keywords: ['scared', 'afraid', 'terrified', 'anxious about', 'can\'t afford', 'lose it all', 'too risky'],
    responses: [
      "Fear before a trade usually means the risk on this one isn't sized the way your rules already call for — that's worth a second look at your plan, not a reason to override it in either direction. Your plan exists so you don't have to decide this in the moment you're feeling it.",
      "The discomfort is information, not a stop sign. If the setup meets your criteria and the risk matches what you've already decided is acceptable, the fear is just the feeling of doing something that matters — not a signal to abandon the plan."
    ]
  },
  {
    id: 'comparison',
    keywords: ['everyone else', 'other traders', 'so much better', 'ahead of me', 'more successful', 'compared to'],
    responses: [
      "You're not trading against anyone else's timeline or account size. Someone else's highlight reel isn't data about your process — it's just noise. The only comparison that means anything is you against your own rules, today.",
      "Every trader you're comparing yourself to has a version of today you don't see — the drawdowns, the boring stretches, the trades they missed. Comparing your whole story to someone else's highlight isn't a fair measure of anything."
    ]
  },
  {
    id: 'boredom',
    keywords: ['nothing is happening', 'dead today', 'need action', 'bored', 'need a trade', 'itching to trade'],
    responses: [
      "A quiet session isn't a broken one — it's the market simply not offering what your rules require yet. Waiting well is a skill, and today is practice for it. The itch to manufacture action is the thing to notice, not act on.",
      "Nothing happening is a valid outcome, not a problem to solve. Your job today is to be ready if a setup shows up, not to create one because the screen has been quiet for a while."
    ]
  },
  {
    id: 'post_loss',
    keywords: ['blew', 'ruined', 'can\'t believe i did', 'lost everything', 'devastated', 'wrecked'],
    responses: [
      "Whatever happened is already in the ledger — it isn't undone by staying in the feeling, and it isn't fixed by acting from it either. The only useful next move is to close it out, note what you'll do differently, and set it down until the next session.",
      "A hard loss feels enormous in the moment and shrinks with distance every time. Right now the most productive thing you can do is exactly what your process calls for after any loss: log it, step away, and let the next session be a clean one."
    ]
  },
  {
    id: 'overwhelm',
    keywords: ['exhausted', 'burnt out', 'burned out', 'too much', 'can\'t keep doing', 'overwhelmed', 'drained'],
    responses: [
      "Burnout is usually a sign the pace, not the plan, needs adjusting. Trading well from empty rarely works — a session skipped for rest costs less than a session forced through fatigue.",
      "There's no rule that says every session has to happen today. Protecting your ability to execute well tomorrow is part of the process too, not a break from it."
    ]
  },
  {
    id: 'size',
    keywords: ['size up', 'bigger position', 'go bigger', 'double down', 'add to it', 'increase my size'],
    responses: [
      "The pull to change size mid-stream is worth noticing rather than acting on — it's usually the feeling of a trade talking, not the plan. Whatever size your rules already called for at entry is still the right size now.",
      "Sizing decisions belong to the plan you made before you were in the trade, not to how the trade is currently making you feel. If the rules didn't call for this size, the impulse is data about your state, not a reason to change course."
    ]
  }
];

const FALLBACK = [
  "That thought is data about how you're feeling right now, not a fact about the market or about you. Name it, let it pass through, and come back to whatever your rules actually call for next.",
  "Scarcity thinking narrows the frame down to this one moment mattering more than it does. Zoom out: there are thousands of sessions ahead of you, and this one doesn't have to carry all the weight.",
  "Whatever this thought is telling you needs to happen right now almost certainly doesn't. Take a breath, check it against your actual rules, and let the urgency itself be the signal to slow down rather than speed up."
];

function pick(arr, seed) {
  const idx = Math.abs(seed) % arr.length;
  return arr[idx];
}

// People type "doesnt" and "cant" on phones, and iOS auto-inserts curly
// apostrophes. Normalize both away so keyword matching isn't defeated by
// punctuation the writer never thought about.
function normalize(s) {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/'/g, '');
}

export function getOfflineReframe(inputText) {
  const text = normalize(inputText || '');
  let seed = 0;
  for (let i = 0; i < text.length; i++) seed += text.charCodeAt(i);

  for (const cat of CATEGORIES) {
    if (cat.keywords.some((k) => text.includes(normalize(k)))) {
      return pick(cat.responses, seed);
    }
  }
  return pick(FALLBACK, seed);
}
