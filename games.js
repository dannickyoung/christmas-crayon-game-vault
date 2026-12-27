// Game rules as pure state changes. No DOM, no network: reduce(state, action, {now, rnd, host}) mutates a copy the caller made.
// Seats: 0,1 = team 0 and 2,3 = team 1. Every action carries {t, a: acting player, ph: phase it was pressed in}.
(function (root) {
const DK = () => root.DECKS;
const T = (def, ...o) => ({ label: 'Timer', def, opts: o.map(v => [v, v ? (v < 120 ? v + 's' : v / 60 + ' min') : 'Off']) });
const N = (label, def, ...o) => ({ label, def, opts: o.map(v => [v, '' + v]) });
const clean = (t, n = 60) => String(t ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const shuffle = (a, x) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(x.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, x) => a[Math.floor(x.rnd() * a.length)];
const at = (s, seat) => (s.players.find(p => p.seat === seat) || {}).id;
const seatOf = (s, id) => (s.players.find(p => p.id === id) || { seat: -1 }).seat;
const teamOf = (s, id) => { const k = seatOf(s, id); return k == null || k < 0 ? -1 : k >> 1; };
const mate = (s, id) => at(s, seatOf(s, id) ^ 1);
const team = (s, t) => [at(s, t * 2), at(s, t * 2 + 1)];
const all = s => [0, 2, 1, 3].map(k => at(s, k));
// turn i alternates teams, then team mates
const upId = (s, g, i) => at(s, ((i + g.first) % 2) * 2 + ((i >> 1) % 2));
const clock = (s, x, sec) => { s.deadline = sec ? x.now + sec * 1000 : 0; s.total = sec || 0; s.paused = 0; };
// never repeats a card until the whole deck has been seen (both teams, all night)
function deal(s, x, key, len, keep = []) {
  let u = s.used[key] || (s.used[key] = []);
  if (u.length >= len) u = s.used[key] = keep.slice();
  const seen = new Set(u), free = [];
  for (let i = 0; i < len; i++) if (!seen.has(i)) free.push(i);
  const c = free.length ? pick(free, x) : Math.floor(x.rnd() * len);
  u.push(c); return c;
}
const card = (s, x, key, deck) => deck[deal(s, x, key, deck.length)];
function finish(s, g, x, w) {
  if (w === undefined) w = g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1;
  g.phase = 'over'; g.winner = w; clock(s, x, 0);
  if (w >= 0) s.night[w]++;
  s.hist.push({ id: g.id, score: g.score.slice(), w });
}

// ---------- describe / act / draw against the clock ----------
function clueGame(o) {
  const next = (s, g, x) => { const c = o.card(s, g, x); g.n++; g.card = c; };
  const ready = (s, g, x) => { g.up = upId(s, g, g.turn); g.team = teamOf(s, g.up); g.log = []; g.card = null; g.phase = 'ready'; clock(s, x, 0); };
  const play = (s, g, x) => { g.phase = 'play'; clock(s, x, g.cfg.time); next(s, g, x); };
  const stop = (s, g, x) => { if (g.card && o.leftover) o.leftover(g); g.card = null; g.phase = 'review'; clock(s, x, 0); };
  const mark = (s, g, x, r) => {
    g.log.push({ w: Array.isArray(g.card) ? g.card[0] : g.card, r });
    if (o.after && o.after(s, g, r)) { g.card = null; return stop(s, g, x); }
    next(s, g, x);
  };
  const tally = g => { const d = [0, 0]; g.log.forEach(l => { if (l.r === 'got') d[g.team]++; else if (l.r === 'buzz' || (l.r === 'pass' && o.passCosts)) d[1 - g.team]++; }); return d; };
  return {
    ready, tally,
    init(s, g, x) { g.turn = 0; g.n = 0; if (o.init) return o.init(s, g, x, ready); ready(s, g, x); },
    who: (s, g) => o.who && o.who(s, g) || (g.phase === 'ready' || g.phase === 'play' || g.phase === 'count' ? [g.up] : []),
    timeup(s, g, x) { if (o.timeup && o.timeup(s, g, x, ready)) return; if (g.phase === 'count') play(s, g, x); else if (g.phase === 'play') stop(s, g, x); },
    skip(s, g, x) {
      if (o.skip && o.skip(s, g, x, ready)) return;
      if (g.phase === 'play') mark(s, g, x, 'pass'); else if (g.phase === 'count') play(s, g, x);
      else if (g.phase === 'ready') { g.log = []; this.act.next(s, g, x); } else this.act.next(s, g, x);
    },
    act: {
      go(s, g, x, a) { if (g.phase !== 'ready' || a.a !== g.up) return; if (o.count) { g.phase = 'count'; clock(s, x, 4); } else play(s, g, x); },
      cat(s, g, x, a) { if (g.phase === 'ready' && o.cats && o.cats().includes(a.c)) g.cat = a.c; },
      got(s, g, x, a) { if (g.phase === 'play' && a.n === g.n && (o.mateScores ? teamOf(s, a.a) === g.team : a.a === g.up)) mark(s, g, x, 'got'); },
      pass(s, g, x, a) { if (g.phase === 'play' && a.n === g.n && (o.mateScores ? teamOf(s, a.a) === g.team : a.a === g.up)) mark(s, g, x, 'pass'); },
      buzz(s, g, x, a) { if (o.buzz && g.phase === 'play' && a.n === g.n && teamOf(s, a.a) === 1 - g.team) { mark(s, g, x, 'buzz'); g.buzzed = g.n; } },
      fix(s, g, x, a) { const l = g.phase === 'review' && g.log[a.i]; if (!l) return; const c = o.buzz ? ['got', 'pass', 'buzz'] : ['got', 'pass']; l.r = c[(c.indexOf(l.r) + 1) % c.length]; if (o.fixed) o.fixed(g, l); },
      next(s, g, x) {
        if (g.phase !== 'review' && g.phase !== 'ready') return;
        const d = tally(g); g.score[0] += d[0]; g.score[1] += d[1]; g.turn++;
        if (o.over(s, g, x)) return finish(s, g, x);
        ready(s, g, x);
      },
      ...(o.act ? o.act(ready) : {}),
    },
  };
}
const turnsDone = (s, g) => g.turn >= g.cfg.rounds * 4;
const ROUNDS = N('Turns each', 2, 1, 2, 3, 4);
const G = {};

G.taboo = { name: 'Tinsel Tongue', tag: 'Describe it without saying the obvious', tint: 'red', cfg: { time: T(60, 45, 60, 90), rounds: ROUNDS },
  help: ['Teams take turns. One player is the clue giver; their team mate guesses.', 'Get your partner to say the big word at the top. You can’t say that word, any of the five forbidden words, or any part of them. No rhymes, no gestures, no “sounds like”.', 'Both rivals see your card too. If you slip, they hit BUZZ.', 'Every correct guess is 1 point for you. Every buzzed or skipped card is 1 point for the other team.', 'At the end of a turn you can tap any card to correct a wrong call. Cards never come back until the whole 500+ deck is used, so no team sees a word twice.', 'Most points when everyone has had their turns wins.'],
  ...clueGame({ buzz: true, passCosts: true, card: (s, g, x) => card(s, x, 'taboo', DK().taboo), over: turnsDone }) };

G.headsup = { name: 'Forehead Frenzy', tag: 'Phone on your forehead, friends shout clues', tint: 'yellow', cfg: { time: T(60, 60, 90, 120), rounds: ROUNDS },
  help: ['Pick a deck, turn your phone sideways and hold it to your forehead with the screen facing your partner.', 'Your partner shouts, acts or sings clues. They can’t say the word on the screen.', 'Got it? Point the phone UP at the ceiling. Want to pass? Point it DOWN at the floor. Then bring it back level for the next word.', 'No tilt on your phone? Tap the right side for correct and the left side to pass, or let your partner tap on theirs.', 'Each correct answer is 1 point. Passing is free. Most points wins.'],
  ...clueGame({ count: true, mateScores: true, cats: () => Object.keys(DK().headsup),
    init(s, g, x, ready) { g.cat = Object.keys(DK().headsup)[0]; ready(s, g, x); },
    card: (s, g, x) => card(s, x, 'hu:' + g.cat, DK().headsup[g.cat]), over: turnsDone }) };

G.pictionary = { name: 'Scribble Sleigh', tag: 'Draw it, no letters, no talking', tint: 'green', cfg: { time: T(60, 45, 60, 90), rounds: ROUNDS },
  help: ['The artist sees a word and draws it on their phone. The drawing shows up live on everyone’s screen.', 'Their partner shouts guesses. No letters, numbers or talking from the artist.', 'When your partner gets it, tap Got it and a new word appears. Keep going until time runs out.', 'This is the quick version without the board: 1 point per drawing guessed, skipping is free, most points wins.'],
  ...clueGame({ card: (s, g, x) => card(s, x, 'draw', DK().draw), over: turnsDone }) };

G.charades = { name: 'Charades', tag: 'Act it out in total silence', tint: 'purple', cfg: { time: T(60, 60, 90, 120), rounds: ROUNDS },
  help: ['The actor sees a prompt and acts it out. No talking, no sounds, no mouthing words, no pointing at things in the room.', 'Their partner guesses out loud.', 'Tap Got it when they say it, or skip for free. 1 point each.', 'Most points after everyone’s turns wins.'],
  ...clueGame({ card: (s, g, x) => card(s, x, 'charades', DK().charades), over: turnsDone }) };

const fromBowl = (g, x) => { const i = Math.floor(x.rnd() * g.bowl.length); return g.bowl.splice(i, 1)[0]; };
G.fishbowl = { name: 'Fishbowl', tag: 'Same slips, three rounds, sillier each time', tint: 'blue', cfg: { time: T(45, 30, 45, 60) },
  help: ['Everyone secretly writes 5 slips: people, things, phrases, in-jokes. They all go in the bowl.', 'Round 1: describe the slip with any words except the ones on it. Round 2: one word only. Round 3: act it out, no sound.', 'Teams alternate. Get through as many slips as you can before the timer. A skipped slip goes back in the bowl.', 'When the bowl is empty, all the slips go back in for the next round, so remember what you heard.', '1 point per slip. Most points after three rounds wins.'],
  ...clueGame({
    init(s, g, x) { g.phase = 'write'; g.wr = {}; g.round = 1; clock(s, x, 180); },
    who: (s, g) => g.phase === 'write' && all(s).filter(p => !g.wr[p]),
    card: (s, g, x) => fromBowl(g, x), leftover: g => g.bowl.push(g.card),
    after(s, g, r) { if (r === 'got') return !g.bowl.length; const only = !g.bowl.length; g.bowl.push(g.card); if (!only) g.last = g.card; return false; },
    fixed(g, l) { if (l.r === 'got') { const i = g.bowl.indexOf(l.w); if (i >= 0) g.bowl.splice(i, 1); } else if (!g.bowl.includes(l.w)) g.bowl.push(l.w); },
    over(s, g, x) { if (g.bowl.length) return false; g.round++; if (g.round > 3) return true; g.bowl = shuffle(g.slips, x); return false; },
    timeup(s, g, x, ready) { if (g.phase !== 'write') return false; fill(s, g, x, ready); return true; },
    skip(s, g, x, ready) { if (g.phase !== 'write') return false; fill(s, g, x, ready); return true; },
    act: ready => ({ slips(s, g, x, a) {
      if (g.phase !== 'write' || g.wr[a.a] || !Array.isArray(a.w)) return;
      g.wr[a.a] = a.w.slice(0, 5).map(w => clean(w, 40)).filter(Boolean);
      if (all(s).every(p => g.wr[p])) fill(s, g, x, ready);
    } }),
  }) };
function fill(s, g, x, ready) {
  const got = [], low = new Set();
  const add = w => { if (!low.has(w.toLowerCase())) { low.add(w.toLowerCase()); got.push(w); } };
  Object.values(g.wr).flat().forEach(add);
  while (got.length < 20) add(card(s, x, 'slips', DK().slips));
  g.slips = got; g.bowl = shuffle(got, x); g.wr = {}; ready(s, g, x);
}

// ---------- Cards Against Humanity ----------
const HAND = 10;
const blanks = b => Math.max(1, (b.match(/____/g) || []).length);
function topUp(s, g, x) { for (const p of all(s)) while (g.hands[p].length < HAND) g.hands[p].push(deal(s, x, 'white', DK().white.length, Object.values(g.hands).flat())); }
function cahRound(s, g, x) {
  g.czar = upId(s, g, g.turn); g.black = card(s, x, 'black', DK().black); g.pick = blanks(g.black);
  g.sub = {}; g.ord = []; g.flip = 0; g.win = null; g.phase = 'play'; topUp(s, g, x); clock(s, x, g.cfg.time);
}
const cahIn = (s, g) => all(s).filter(p => p !== g.czar);
function cahJudge(s, g, x) { g.ord = shuffle(cahIn(s, g), x); g.phase = 'judge'; clock(s, x, g.cfg.time); }
function cahWin(s, g, x, p) { g.win = p; g.flip = 3; g.score[teamOf(s, p)]++; g.stars[p] = (g.stars[p] || 0) + 1; g.phase = 'reveal'; clock(s, x, 0); }
G.cah = { name: 'The Naughty List', tag: 'Fill in the blank, lose your dignity', tint: 'dark', adult: true, cfg: { time: T(90, 60, 90, 120, 0), target: N('Points to win', 7, 5, 7, 10) },
  help: ['Strictly adults. Everyone holds ten white cards. One player is the Judge and the black card is shown to all.', 'Everyone except the Judge secretly plays the white card they think is funniest. If the black card has two blanks, play two in order.', 'The Judge turns the answers over one at a time, reads them out with the black card, then picks a favourite. Nobody knows who played what.', 'The winner keeps a Naughty Point, and it counts for their team. Everyone draws back up to ten and the Judge moves on.', 'Bad hand? Trade in one of your own Naughty Points for ten brand new cards.', 'All the cards were written for this game. First team to the target wins.'],
  init(s, g, x) { g.turn = Math.floor(x.rnd() * 4); g.hands = {}; g.stars = {}; all(s).forEach(p => g.hands[p] = []); cahRound(s, g, x); },
  who: (s, g) => g.phase === 'play' ? cahIn(s, g).filter(p => !g.sub[p]) : g.phase === 'judge' ? [g.czar] : [],
  timeup(s, g, x) {
    if (g.phase === 'play') { for (const p of cahIn(s, g)) if (!g.sub[p]) { g.sub[p] = shuffle(g.hands[p], x).slice(0, g.pick); g.hands[p] = g.hands[p].filter(c => !g.sub[p].includes(c)); } cahJudge(s, g, x); }
    else if (g.phase === 'judge') cahWin(s, g, x, pick(g.ord, x));
  },
  skip(s, g, x) {
    if (g.phase === 'play') { for (const p in g.sub) g.hands[p].push(...g.sub[p]); cahRound(s, g, x); }
    else if (g.phase === 'judge') this.timeup(s, g, x); else this.act.next(s, g, x);
  },
  act: {
    play(s, g, x, a) {
      const h = g.hands[a.a], c = a.c;
      if (g.phase !== 'play' || a.a === g.czar || !h || g.sub[a.a] || !Array.isArray(c) || c.length !== g.pick || new Set(c).size !== c.length || !c.every(i => h.includes(i))) return;
      g.sub[a.a] = c; g.hands[a.a] = h.filter(i => !c.includes(i));
      if (cahIn(s, g).every(p => g.sub[p])) cahJudge(s, g, x);
    },
    flip(s, g, x, a) { if (g.phase === 'judge' && a.a === g.czar && a.i === g.flip && g.flip < 3) g.flip++; },
    choose(s, g, x, a) { if (g.phase === 'judge' && a.a === g.czar && g.flip === 3 && g.ord[a.i]) cahWin(s, g, x, g.ord[a.i]); },
    reboot(s, g, x, a) { const t = teamOf(s, a.a); if (g.phase !== 'play' || a.a === g.czar || g.sub[a.a] || !(g.stars[a.a] > 0) || g.score[t] < 1) return; g.stars[a.a]--; g.score[t]--; g.hands[a.a] = []; topUp(s, g, x); },
    next(s, g, x) { if (g.phase !== 'reveal') return; if (Math.max(...g.score) >= g.cfg.target) return finish(s, g, x); g.turn++; cahRound(s, g, x); },
  } };

// ---------- Codenames ----------
const spy = (s, g, t = g.team) => at(s, t * 2 + g.spy[t]), op = (s, g, t = g.team) => at(s, t * 2 + (1 - g.spy[t]));
const left = (g, t) => g.key.filter((k, i) => k === t && !g.open[i]).length;
function cnTurn(s, g, x, t) { g.team = t; g.phase = 'clue'; g.clue = null; g.made = 0; clock(s, x, g.cfg.time); }
G.codenames = { name: 'Secret Snowmen', tag: 'One word clue, many secret agents', tint: 'green', cfg: { time: T(120, 60, 120, 180, 0) },
  help: ['Each team has a spymaster and an agent. Only spymasters see which words belong to which team.', 'On your turn the spymaster gives ONE word and a number: “Snow, 3” means three of our words relate to snow. The clue can’t be a word on the grid.', 'The agent taps words. Hit your own and keep going, up to the number plus one. Hit a grey bystander or a rival word and your turn ends.', 'Tap the coal and your team loses on the spot.', 'The team that goes first has 9 words to find, the other has 8. First to find them all wins.', 'Want the other role? Swap before your team’s first clue.'],
  init(s, g, x) {
    const d = DK().codenames; g.words = Array.from({ length: 25 }, () => card(s, x, 'cn', d));
    const f = g.first; g.key = shuffle([...Array(9).fill(f), ...Array(8).fill(1 - f), ...Array(7).fill(2), 3], x); g.open = Array(25).fill(false);
    g.spy = [Math.floor(x.rnd() * 2), Math.floor(x.rnd() * 2)]; g.clues = []; cnTurn(s, g, x, f);
  },
  who: (s, g) => g.phase === 'clue' ? [spy(s, g)] : g.phase === 'guess' ? [op(s, g)] : [],
  timeup(s, g, x) { cnTurn(s, g, x, 1 - g.team); }, skip(s, g, x) { cnTurn(s, g, x, 1 - g.team); },
  act: {
    swap(s, g, x, a) { const t = teamOf(s, a.a); if (t >= 0 && !g.clues.some(c => c.t === t)) g.spy[t] = 1 - g.spy[t]; },
    clue(s, g, x, a) {
      const w = clean(a.w, 24).toUpperCase(), n = a.n | 0;
      if (g.phase !== 'clue' || a.a !== spy(s, g) || !w || /\s/.test(w) || n < 0 || n > 9 || g.words.some((k, i) => !g.open[i] && k.toUpperCase() === w)) return;
      g.clue = { w, n, t: g.team }; g.clues.push(g.clue); g.max = n ? n + 1 : 99; g.made = 0; g.phase = 'guess'; clock(s, x, g.cfg.time);
    },
    guess(s, g, x, a) {
      if (g.phase !== 'guess' || a.a !== op(s, g) || g.open[a.i] !== false) return;
      g.open[a.i] = true; g.made++; g.hit = a.i; const k = g.key[a.i]; g.score = [0, 1].map(t => g.key.filter((q, i) => q === t && g.open[i]).length);
      if (k === 3) return finish(s, g, x, 1 - g.team);
      for (const t of [0, 1]) if (!left(g, t)) return finish(s, g, x, t);
      if (k !== g.team || g.made >= g.max) cnTurn(s, g, x, 1 - g.team);
    },
    stop(s, g, x, a) { if (g.phase === 'guess' && a.a === op(s, g) && g.made) cnTurn(s, g, x, 1 - g.team); },
  } };

// ---------- Wavelength ----------
const band = d => d <= 2.25 ? 4 : d <= 6.75 ? 3 : d <= 11.25 ? 2 : 0;
function wvTurn(s, g, x) { g.up = at(s, g.team * 2 + g.mem[g.team]); g.pair = card(s, x, 'wave', DK().wavelength); g.goal = Math.round(5 + x.rnd() * 90); g.dial = 50; g.clue = ''; g.side = null; g.phase = 'clue'; clock(s, x, g.cfg.time); }
function wvEnd(s, g, x) { g.pts = band(Math.abs(g.dial - g.goal)); g.score[g.team] += g.pts; g.opp = g.pts < 4 && g.side && (g.side === 'left') === (g.goal < g.dial) ? 1 : 0; g.score[1 - g.team] += g.opp; g.phase = 'reveal'; clock(s, x, 0); }
G.wavelength = { name: 'Mind Dial', tag: 'Read your partner’s mind on a dial', tint: 'orange', cfg: { time: T(90, 45, 90, 120, 0), target: N('Points to win', 10, 5, 10, 15) },
  help: ['The psychic sees a hidden target somewhere between two opposites, like Naughty and Nice.', 'They give one clue that sits at that exact spot on the scale. No numbers, no using the words on the card.', 'Their partner turns the dial to where they think the target is and locks it in.', 'The other team then bets whether the real target is to the left or right of the dial.', 'Bullseye is 4 points, then 3, then 2. The other team scores 1 for a correct bet, unless it was a bullseye.', 'The team that goes second starts with 1 point. Score a 4 while still behind and you go again. First to the target wins.'],
  init(s, g, x) { g.team = g.first; g.score[1 - g.first] = 1; g.mem = [0, 0]; wvTurn(s, g, x); },
  who: (s, g) => g.phase === 'clue' ? [g.up] : g.phase === 'dial' ? [mate(s, g.up)] : g.phase === 'side' ? team(s, 1 - g.team) : [],
  timeup(s, g, x) {
    if (g.phase === 'dial') { g.phase = 'side'; clock(s, x, g.cfg.time); } else if (g.phase === 'side') wvEnd(s, g, x);
    else if (g.phase === 'clue') { g.mem[g.team] ^= 1; g.team = 1 - g.team; wvTurn(s, g, x); }
  },
  skip(s, g, x) { if (g.phase === 'clue') wvTurn(s, g, x); else if (g.phase === 'reveal') this.act.next(s, g, x); else this.timeup(s, g, x); },
  act: {
    clue(s, g, x, a) { const w = clean(a.w, 60); if (g.phase === 'clue' && a.a === g.up && w) { g.clue = w; g.phase = 'dial'; clock(s, x, g.cfg.time); } },
    dial(s, g, x, a) { if (g.phase === 'dial' && a.a === mate(s, g.up) && a.d >= 0 && a.d <= 100) { g.dial = +a.d; if (a.lock) { g.phase = 'side'; clock(s, x, g.cfg.time); } } },
    side(s, g, x, a) { if (g.phase === 'side' && teamOf(s, a.a) === 1 - g.team && (a.d === 'left' || a.d === 'right')) { g.side = a.d; wvEnd(s, g, x); } },
    next(s, g, x) {
      if (g.phase !== 'reveal') return;
      const m = Math.max(...g.score); if (m >= g.cfg.target && g.score[0] !== g.score[1]) return finish(s, g, x);
      g.mem[g.team] ^= 1; if (!(g.pts === 4 && g.score[g.team] < g.score[1 - g.team])) g.team = 1 - g.team; wvTurn(s, g, x);
    },
  } };

// ---------- Catch Phrase ----------
function cpNew(s, g, x) { g.card = card(s, x, 'phrases', DK().phrases); g.n++; }
function cpReady(s, g, x) { g.up = upId(s, g, g.turn); g.phase = 'ready'; g.card = null; clock(s, x, 0); }
const LEN = { short: [25, 45], classic: [40, 75], long: [60, 100] };
G.catchphrase = { name: 'Hot Bauble', tag: 'Hot potato with a hidden timer', tint: 'pink', cfg: { len: { label: 'Fuse', def: 'classic', opts: [['short', 'Short'], ['classic', 'Classic'], ['long', 'Long']] }, target: N('Points to win', 7, 5, 7, 10) },
  help: ['The word jumps from phone to phone. Get your partner to say it, using any words except the ones on the screen, no rhymes and no first letters.', 'As soon as they say it, tap Got it and it jumps to the other team.', 'The timer is hidden and ticks faster as it runs out. Whoever is holding the word when it goes off loses the round.', 'The other team scores 1 point, and can steal a bonus point by guessing the word, one guess only.', 'First team to the target wins.'],
  init(s, g, x) { g.turn = 0; g.n = 0; cpReady(s, g, x); },
  who: (s, g) => g.phase === 'ready' || g.phase === 'play' ? [g.up] : [],
  timeup(s, g, x) { if (g.phase === 'play') { g.lost = teamOf(s, g.up); g.score[1 - g.lost]++; g.phase = 'steal'; g.bonus = 0; clock(s, x, 20); } else if (g.phase === 'steal') { g.phase = 'review'; clock(s, x, 0); } },
  skip(s, g, x) { if (g.phase === 'play') cpNew(s, g, x); else if (g.phase === 'steal') this.timeup(s, g, x); else if (g.phase === 'review') this.act.next(s, g, x); else { g.turn++; cpReady(s, g, x); } },
  act: {
    go(s, g, x, a) { if (g.phase !== 'ready' || a.a !== g.up) return; const [lo, hi] = LEN[g.cfg.len]; g.phase = 'play'; cpNew(s, g, x); clock(s, x, lo + x.rnd() * (hi - lo)); },
    got(s, g, x, a) { if (g.phase === 'play' && a.a === g.up && a.n === g.n) { g.turn++; g.up = upId(s, g, g.turn); cpNew(s, g, x); } },
    pass(s, g, x, a) { if (g.phase === 'play' && a.a === g.up && a.n === g.n) cpNew(s, g, x); },
    steal(s, g, x, a) { if (g.phase !== 'steal') return; if (a.ok) { g.score[1 - g.lost]++; g.bonus = 1; } g.phase = 'review'; clock(s, x, 0); },
    next(s, g, x) { if (g.phase !== 'review') return; if (Math.max(...g.score) >= g.cfg.target) return finish(s, g, x); g.turn++; cpReady(s, g, x); },
  } };

// ---------- 5 Second Rule ----------
function fvReady(s, g, x) { g.up = upId(s, g, g.turn + g.k); g.phase = 'ready'; clock(s, x, 0); }
function fvCard(s, g, x) { g.k = 0; g.card = card(s, x, 'five', DK().five); fvReady(s, g, x); }
G.five = { name: 'Blurt in Five', tag: 'Name three things. Quick!', tint: 'yellow', cfg: { time: T(5, 5, 7, 10), target: N('Points to win', 10, 5, 10, 15) },
  help: ['A rival reads you the prompt, like “Name 3 reindeer”, then you hit Go.', 'You have five seconds to blurt out three answers.', 'The other team decides if it counts. If it does, your team scores 1.', 'If not, the same prompt passes to the next player, who can’t repeat anything already said. If nobody manages it, the point goes back to the first player’s team.', 'First team to the target wins.'],
  init(s, g, x) { g.turn = 0; fvCard(s, g, x); },
  who: (s, g) => g.phase === 'judge' ? team(s, 1 - teamOf(s, g.up)) : g.phase === 'ready' || g.phase === 'play' ? [g.up] : [],
  timeup(s, g, x) { if (g.phase === 'play') { g.phase = 'judge'; clock(s, x, 0); } },
  skip(s, g, x) { if (g.phase === 'result') return this.act.next(s, g, x); fvCard(s, g, x); },
  act: {
    go(s, g, x, a) { if (g.phase === 'ready' && a.a === g.up) { g.phase = 'play'; clock(s, x, g.cfg.time); } },
    done(s, g, x, a) { if (g.phase === 'play' && a.a === g.up) { g.phase = 'judge'; clock(s, x, 0); } },
    judge(s, g, x, a) {
      if (g.phase !== 'judge' || teamOf(s, a.a) !== 1 - teamOf(s, g.up)) return;
      if (!a.ok) { g.k++; if (g.k < 4) return fvReady(s, g, x); }
      g.won = a.ok ? g.up : upId(s, g, g.turn); g.all = !a.ok; g.score[teamOf(s, g.won)]++; g.phase = 'result';
    },
    next(s, g, x) { if (g.phase !== 'result') return; if (Math.max(...g.score) >= g.cfg.target) return finish(s, g, x); g.turn++; fvCard(s, g, x); },
  } };

// ---------- Family Feud ----------
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
function feudMatch(q, text) {
  const t = norm(text); let best = -1, len = 0; if (t.length < 2) return -1;
  q.a.forEach((a, i) => [a[0], ...String(a[2] || '').split('|')].map(norm).forEach(k => {
    if (k.length < 2) return; const hit = k.length < 4 ? (' ' + t + ' ').includes(' ' + k + ' ') : t.includes(k); const back = t.length >= 3 && (' ' + k).includes(' ' + t);
    const L = hit ? k.length : back ? t.length : 0; if (L > len) { len = L; best = i; }
  })); return best;
}
const MULT = { 2: [1, 2], 4: [1, 1, 2, 3], 6: [1, 1, 1, 2, 2, 3] };
function fdRound(s, g, x) { g.q = deal(s, x, 'feud', DK().feud.length); g.open = DK().feud[g.q].a.map(() => false); g.strikes = 0; g.pot = 0; g.said = null; g.mem = g.round % 2; g.ctl = -1; g.mult = MULT[g.cfg.rounds][g.round]; fdFace(s, g, x); }
function fdFace(s, g, x) { g.phase = 'face'; g.face = [null, null]; g.up = null; clock(s, x, 0); }
const FQ = g => DK().feud[g.q];
function fdOpen(g, i) { g.open[i] = true; g.pot += FQ(g).a[i][1]; }
function fdEnd(s, g, x, t) { g.took = t; g.score[t] += g.pot * g.mult; g.phase = 'result'; clock(s, x, 0); }
function fdSay(s, g, x, text) {
  let i = text === null ? -1 : feudMatch(FQ(g), text); if (i >= 0 && g.open[i]) i = -1;
  g.said = { w: text === null ? 'Out of time' : clean(text, 40), i, p: g.up };
  if (g.phase === 'faceans') {
    const t = teamOf(s, g.up); g.face[t] = i < 0 ? 99 : i; if (i >= 0) fdOpen(g, i);
    if (i !== 0 && g.face[1 - t] === null) { g.up = at(s, (1 - t) * 2 + g.mem); clock(s, x, g.cfg.time); return; }
    const o = g.face[1 - t] ?? 99; if (g.face[t] === 99 && o === 99) { g.mem ^= 1; return fdFace(s, g, x); }
    g.up = at(s, (g.face[t] < o ? t : 1 - t) * 2 + g.mem); g.phase = 'choose'; clock(s, x, 0); return;
  }
  if (g.phase === 'main') {
    if (i >= 0) fdOpen(g, i); else g.strikes++;
    if (g.open.every(Boolean)) return fdEnd(s, g, x, g.ctl);
    g.up = mate(s, g.up); if (g.strikes >= 3) { g.phase = 'steal'; g.up = at(s, (1 - g.ctl) * 2 + g.mem); } clock(s, x, g.cfg.time); return;
  }
  if (g.phase === 'steal') { if (i >= 0) g.open[i] = true; fdEnd(s, g, x, i >= 0 ? 1 - g.ctl : g.ctl); }
}
G.feud = { name: 'Crowd Pleasers', tag: 'Guess the most popular answers', tint: 'red', cfg: { time: T(20, 10, 20, 30), rounds: N('Rounds', 4, 2, 4, 6) },
  help: ['Face-off: one player from each team. Hit the buzzer first and type an answer. The higher answer on the board wins control and chooses to play or pass.', 'The team in control takes turns typing answers. The app checks them against the board, so close wording and most synonyms count.', 'Three strikes and the other team gets one chance to steal the whole pot.', 'Later rounds are worth double and triple.', 'Most points after the last round wins. The point values were made up by us rather than taken from a real survey.'],
  init(s, g, x) { g.round = 0; fdRound(s, g, x); },
  who: (s, g) => g.phase === 'face' ? [at(s, g.mem), at(s, 2 + g.mem)] : g.phase === 'steal' ? team(s, 1 - g.ctl) : g.phase === 'result' || g.phase === 'over' ? [] : [g.up],
  timeup(s, g, x) { if (['faceans', 'main', 'steal'].includes(g.phase)) fdSay(s, g, x, null); },
  skip(s, g, x) { if (g.phase === 'result') return this.act.next(s, g, x); if (g.phase === 'main') return fdSay(s, g, x, null); fdRound(s, g, x); },
  act: {
    buzz(s, g, x, a) { if (g.phase === 'face' && [at(s, g.mem), at(s, 2 + g.mem)].includes(a.a)) { g.up = a.a; g.phase = 'faceans'; clock(s, x, g.cfg.time); } },
    ans(s, g, x, a) { const w = clean(a.w, 40); if (w && ['faceans', 'main', 'steal'].includes(g.phase) && (a.a === g.up || (g.phase === 'steal' && teamOf(s, a.a) === 1 - g.ctl))) { g.up = a.a; fdSay(s, g, x, w); } },
    choose(s, g, x, a) { if (g.phase !== 'choose' || a.a !== g.up) return; const t = teamOf(s, a.a); g.ctl = a.play ? t : 1 - t; g.up = at(s, g.ctl * 2 + (1 - g.mem)); g.phase = 'main'; g.said = null; if (g.open.every(Boolean)) return fdEnd(s, g, x, g.ctl); clock(s, x, g.cfg.time); },
    next(s, g, x) { if (g.phase !== 'result') return; g.round++; if (g.round >= g.cfg.rounds) return finish(s, g, x); fdRound(s, g, x); },
  } };

// ---------- Christmas trivia ----------
function tvQ(s, g, x) { g.q = deal(s, x, 'trivia', DK().trivia.length); g.opt = shuffle([0, 1, 2, 3], x); g.phase = 'ask'; g.up = null; g.tried = []; g.won = -1; clock(s, x, g.cfg.time); }
function tvMiss(s, g, x, i) {
  g.tried.push({ t: g.lock, i }); if (g.tried.length > 1) { g.phase = 'result'; clock(s, x, 0); return; }
  g.lock = 1 - g.lock; g.up = null; clock(s, x, 10);
}
G.trivia = { name: 'Christmas Trivia', tag: 'First to the buzzer wins the question', tint: 'blue', cfg: { time: T(30, 20, 30, 45), target: N('Points to win', 10, 5, 10, 15) },
  help: ['Everyone sees the question at once. Hit the buzzer the second you know it.', 'Buzz and you have 10 seconds to choose one of four answers. Whisper with your partner if you dare.', 'Right is 1 point. Wrong, and the other team gets a free go at the answers that are left.', 'First team to the target wins.'],
  init(s, g, x) { tvQ(s, g, x); },
  who: (s, g) => g.phase === 'ask' ? all(s) : g.phase === 'ans' ? (g.up ? [g.up] : team(s, g.lock)) : [],
  timeup(s, g, x) { if (g.phase === 'ask') { g.phase = 'result'; clock(s, x, 0); } else if (g.phase === 'ans') tvMiss(s, g, x, -1); },
  skip(s, g, x) { if (g.phase === 'result') return this.act.next(s, g, x); tvQ(s, g, x); },
  act: {
    buzz(s, g, x, a) { if (g.phase === 'ask' && teamOf(s, a.a) >= 0) { g.up = a.a; g.lock = teamOf(s, a.a); g.phase = 'ans'; clock(s, x, 10); } },
    ans(s, g, x, a) { if (g.phase !== 'ans' || teamOf(s, a.a) !== g.lock || (g.up && a.a !== g.up) || ![0, 1, 2, 3].includes(a.i) || g.tried.some(t => t.i === a.i)) return; if (a.i === 0) { g.won = g.lock; g.score[g.lock]++; g.phase = 'result'; clock(s, x, 0); } else tvMiss(s, g, x, a.i); },
    next(s, g, x) { if (g.phase !== 'result') return; if (Math.max(...g.score) >= g.cfg.target) return finish(s, g, x); tvQ(s, g, x); },
  } };

// ---------- In Sync ----------
function syQ(s, g, x) { g.card = card(s, x, 'sync', DK().sync); g.votes = {}; g.phase = 'vote'; clock(s, x, g.cfg.time); }
function syEnd(s, g, x) { g.hit = [0, 1].map(t => { const [a, b] = team(s, t); return g.votes[a] !== undefined && g.votes[a] === g.votes[b]; }); g.hit.forEach((h, t) => { if (h) g.score[t]++; }); g.phase = 'reveal'; g.round++; clock(s, x, 0); }
G.sync = { name: 'In Sync', tag: 'How well do you know your partner?', tint: 'pink', cfg: { time: T(20, 10, 20, 40), rounds: N('Questions', 10, 5, 10, 15) },
  help: ['Everyone gets the same question: this or that, or who in the room is most likely to do something.', 'Answer secretly. No talking, no looks across the table.', 'If you and your partner chose the same thing, your team scores 1.', 'Most points after the last question wins.'],
  init(s, g, x) { g.round = 0; syQ(s, g, x); },
  who: (s, g) => g.phase === 'vote' ? all(s).filter(p => g.votes[p] === undefined) : [],
  timeup(s, g, x) { if (g.phase === 'vote') syEnd(s, g, x); },
  skip(s, g, x) { if (g.phase === 'reveal') return this.act.next(s, g, x); syQ(s, g, x); },
  act: {
    vote(s, g, x, a) { if (g.phase !== 'vote' || g.votes[a.a] !== undefined || teamOf(s, a.a) < 0 || !(a.i >= 0 && a.i < (Array.isArray(g.card) ? 2 : 4))) return; g.votes[a.a] = a.i; if (Object.keys(g.votes).length === 4) syEnd(s, g, x); },
    next(s, g, x) { if (g.phase !== 'reveal') return; if (g.round >= g.cfg.rounds) return finish(s, g, x); syQ(s, g, x); },
  } };

// ---------- Two Truths and a Lie ----------
function liNext(s, g, x) { const o = all(s).filter(p => g.wr[p] && g.wr[p].w && !g.done.includes(p)); if (!o.length) return finish(s, g, x); g.up = o[0]; g.done.push(g.up); g.ord = shuffle([0, 1, 2], x); g.sel = null; g.phase = 'guess'; clock(s, x, g.cfg.time); }
G.lie = { name: 'Two Truths and a Lie', tag: 'Spot your friends’ fibs', tint: 'purple', cfg: { time: T(60, 30, 60, 90, 0) },
  help: ['Everyone writes three things about themselves: two true, one made up. Mark the lie.', 'One at a time, a player reads their three out loud and answers questions with a straight face.', 'The other team agrees on which one is the lie and taps it.', 'Catch the lie and your team scores 1. Fall for it and the liar’s team scores 1.', 'Most points after everyone has been questioned wins.'],
  init(s, g, x) { g.wr = {}; g.done = []; g.phase = 'write'; clock(s, x, 240); },
  who: (s, g) => g.phase === 'write' ? all(s).filter(p => !g.wr[p]) : g.phase === 'guess' ? team(s, 1 - teamOf(s, g.up)) : [],
  timeup(s, g, x) { if (g.phase === 'write') liNext(s, g, x); else if (g.phase === 'guess') { g.sel = -1; g.score[teamOf(s, g.up)]++; g.phase = 'reveal'; clock(s, x, 0); } },
  skip(s, g, x) { if (g.phase === 'guess' || g.phase === 'reveal') { liNext(s, g, x); } else { const n = Object.values(g.wr).filter(w => w.w).length; if (n) liNext(s, g, x); } },
  act: {
    write(s, g, x, a) { if (g.phase !== 'write' || g.wr[a.a] || !Array.isArray(a.w)) return; const w = a.w.slice(0, 3).map(t => clean(t, 120)); if (w.length < 3 || !w.every(Boolean) || ![0, 1, 2].includes(a.lie)) return; g.wr[a.a] = { w, lie: a.lie }; if (all(s).every(p => g.wr[p])) liNext(s, g, x); },
    guess(s, g, x, a) { if (g.phase !== 'guess' || teamOf(s, a.a) !== 1 - teamOf(s, g.up) || ![0, 1, 2].includes(a.i)) return; g.sel = a.i; const t = teamOf(s, g.up); g.score[a.i === g.wr[g.up].lie ? 1 - t : t]++; g.phase = 'reveal'; clock(s, x, 0); },
    next(s, g, x) { if (g.phase === 'reveal') liNext(s, g, x); },
  } };

const ORDER = ['taboo', 'headsup', 'cah', 'codenames', 'wavelength', 'pictionary', 'charades', 'fishbowl', 'catchphrase', 'five', 'feud', 'trivia', 'sync', 'lie'];

// ---------- the night: stars per game, worked out from the list of results ----------
const GOALS = [10, 15, 25, 0]; // stars that win the night; 0 plays on forever
function standings(s) {
  const goal = s.goal ?? 15, stars = [0, 0], wins = [0, 0], rows = []; let champ = -1, champAt = -1, run = 0, runT = -1;
  s.hist.forEach((r, i) => {
    const got = [0, 0], why = [[], []], add = (t, n, w) => { got[t] += n; why[t].push([w, n]); }, w = r.w;
    if (w < 0) { add(0, 1, 'Draw'); add(1, 1, 'Draw'); runT = -1; run = 0; }
    else {
      const l = 1 - w, W = r.score[w], L = r.score[l];
      add(w, 3, 'Win');
      if (W >= 3 && W >= 2 * L) add(w, 1, 'Landslide');
      if (stars[l] - stars[w] >= 3) add(w, 1, 'Comeback');
      if (W >= 3 && W > L && W - L <= Math.max(1, W * .1)) add(l, 1, 'So close');
      wins[w]++; run = runT === w ? run + 1 : 1; runT = w;
    }
    stars[0] += got[0]; stars[1] += got[1]; rows.push({ ...r, got, why });
    if (champ < 0 && goal && Math.max(...stars) >= goal && stars[0] !== stars[1]) { champ = stars[0] > stars[1] ? 0 : 1; champAt = i; }
  });
  return { goal, stars, wins, rows, champ, champAt, run, runT, lead: stars[0] === stars[1] ? -1 : stars[0] > stars[1] ? 0 : 1 };
}
const fresh = () => ({ goal: 15, v: 0, players: [], teams: ['Team Tinsel', 'Team Gravy'], night: [0, 0], hist: [], used: {}, seen: {}, open: true, game: null, deadline: 0, total: 0, paused: 0 });
const full = s => [0, 1, 2, 3].every(k => at(s, k));

// Mutates s. Returns true if anything may have changed.
function reduce(s, a, x) {
  const g = s.game, def = g && G[g.id], live = g && g.phase !== 'over';
  switch (a.t) {
    case 'join': {
      const name = clean(a.name, 14); if (!name || !a.id) return false;
      const p = s.players.find(p => p.id === a.id); if (p) { p.name = name; return true; }
      if (s.players.length >= 4) return false;
      const seat = [0, 2, 1, 3].find(k => !at(s, k)); s.players.push({ id: a.id, name, seat, ghost: !!a.ghost }); return true;
    }
    case 'leave': if (live) return false; s.players = s.players.filter(p => p.id !== a.id); return true;
    case 'takeover': { const p = s.players.find(p => p.id === a.id); if (p) p.ghost = a.on; return !!p; }
    case 'seat': { if (live) return false; const p = s.players.find(p => p.id === a.id); if (!p || !(a.k >= 0 && a.k < 4)) return false; const q = s.players.find(q => q.seat === a.k); if (q) q.seat = p.seat; p.seat = a.k; return true; }
    case 'shuffle': { if (live) return false; const k = shuffle([0, 1, 2, 3], x); shuffle(s.players, x).forEach((p, i) => s.players.find(q => q.id === p.id).seat = k[i]); return true; }
    case 'team': if (a.i !== 0 && a.i !== 1) return false; s.teams[a.i] = clean(a.name, 18) || ['Team Tinsel', 'Team Gravy'][a.i]; return true;
    case 'page': s.open = !!a.lobby; return true;
    case 'start': {
      if (live || !G[a.id] || !full(s)) return false; const d = G[a.id], cfg = {};
      for (const k in d.cfg) cfg[k] = d.cfg[k].opts.some(o => o[0] === (a.cfg || {})[k]) ? a.cfg[k] : d.cfg[k].def;
      s.game = { id: a.id, cfg, score: [0, 0], first: Math.floor(x.rnd() * 2), phase: '' }; s.open = false; d.init(s, s.game, x); return true;
    }
    case 'end': if (!g) return false; s.game = null; clock(s, x, 0); return true;
    case 'again': return !!g && !live && reduce(s, { t: 'start', id: g.id, cfg: g.cfg }, x);
    case 'goal': if (!GOALS.includes(a.n)) return false; s.goal = a.n; return true;
    case 'undo': { if (live || !s.hist.length) return false; const r = s.hist.pop(); if (r.w >= 0) s.night[r.w]--; if (g) { s.game = null; clock(s, x, 0); } return true; }
    case 'reset': if (live) return false; s.night = [0, 0]; s.hist = []; return true;
    case 'pause': if (!live || s.paused || !s.deadline) return false; s.paused = Math.max(1, s.deadline - x.now); s.deadline = 0; return true;
    case 'resume': if (!s.paused) return false; s.deadline = x.now + s.paused; s.paused = 0; return true;
    case 'skip': if (!live || (a.ph && a.ph !== g.phase)) return false; if (a.n !== undefined && g.n !== undefined && a.n !== g.n) return false; if (s.paused) { s.deadline = x.now + s.paused; s.paused = 0; } def.skip(s, g, x); return true;
    case 'timeup': if (!live || !s.deadline || x.now < s.deadline) return false; s.deadline = 0; def.timeup(s, g, x); return true;
  }
  if (!live || s.paused || !def.act[a.t] || !Object.hasOwn(def.act, a.t) || (a.ph && a.ph !== g.phase)) return false;
  def.act[a.t](s, g, x, a); return true;
}
root.VAULT = { GOALS, standings, G, ORDER, fresh, reduce, at, seatOf, teamOf, mate, team, all, full, spy, op, left, blanks, feudMatch, clean, upId };
})(typeof window !== 'undefined' ? window : globalThis);
