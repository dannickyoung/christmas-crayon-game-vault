// Screens, live sync and phone sensors. Rules live in games.js, cards in decks-*.js, pictures in art.js.
// The host's page is the referee: it applies everyone's moves, saves the night and broadcasts it.
// Friends send moves through room presence. net.js carries the messages.
{
const V = window.VAULT, { G, ORDER, at, seatOf, teamOf, mate, team, all, full } = V;
const $ = q => document.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('xv.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('xv.' + k, JSON.stringify(v)); } catch {} } };
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36).padStart(2, '0')).join('');

let me = store.get('pid') || rid(); store.set('pid', me);
const PARTY = window.PARTY; // party code, link and relays, from net.js
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const homeScreen = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let mode = store.get('mode') === 'local' ? 'local' : 'live';
let S = V.fresh(), owner = false, lead = false, loaded = false, dead = false, room = null, db = null, skew = 0, skews = [];
let held = null, drafts = {}, ui = { sel: [], help: null, setup: null, cfg: {}, pick: null, lie: null, num: 1 }, muted = !!store.get('mute');
let lastN = Date.now(), q = [], peers = [];
const local = () => mode === 'local';
const boss = () => local() || (owner && lead && loaded);
const now = () => Date.now() - (boss() ? 0 : skew);
const P = id => S.players.find(p => p.id === id) || { name: 'Someone' };
const nm = id => esc(P(id).name), tn = t => esc(S.teams[t]);
const hostHere = () => peers.some(p => p.presence.host && !p.presence.away);

// ---------- sending and applying moves ----------
function send(a) {
  a = { ...a, by: me, m: (lastN = Math.max(lastN + 1, Date.now())) };
  if (boss()) return apply(a);
  if (!room) return toast('Not connected yet');
  q.push(a); while (q.length > 5 || (q.length > 1 && JSON.stringify(q).length > 1700)) q.shift();
  room.presence({ q }).catch(() => toast('That tap didn’t get through. Try again.'));
}
function apply(a) {
  const c = structuredClone(S); if (a.a && a.by !== a.a && a.by !== me && !local()) return;
  if (!V.reduce(c, a, { now: Date.now(), rnd: Math.random })) return;
  c.v = Math.max(S.v + 1, Date.now()); take(c); save(); if (!local()) shout();
}
let writing = false, dirty = false;
async function save() {
  if (local()) return store.set('local', S);
  store.set('backup', S); dirty = true; if (writing || !db) return; writing = true;
  while (dirty) { dirty = false; try { await db.doc('live/state').set(S); } catch (e) { if (e.code === 'unavailable' || e.code === 'resource_exhausted') { await new Promise(r => setTimeout(r, 900)); dirty = true; } else break; } }
  writing = false;
}
let shoutT = 0;
function shout() {
  if (!room || local()) return; const { used, seen, ...rest } = S, t = JSON.stringify(rest), size = PARTY ? 30000 : 1100, k = Math.ceil(t.length / size);
  for (let i = 0; i < k; i++) room.emit('st', { v: S.v, i, k, s: t.slice(i * size, (i + 1) * size), now: Date.now() }).catch(() => {});
}
let parts = { v: 0 };
function hear(m) {
  const d = m.data; if (!d || boss() || local() || m.sameTab) return;
  skews.push(Date.now() - d.now); if (skews.length > 20) skews.shift(); skew = Math.min(...skews);
  if (d.v <= S.v || d.v < parts.v) return; if (d.v > parts.v) parts = { v: d.v, a: [], c: 0 };
  if (parts.a[d.i] === undefined) { parts.a[d.i] = d.s; parts.c++; }
  if (parts.c === d.k) { try { take(JSON.parse(parts.a.join(''))); } catch {} }
}
function hearPeers(c) {
  peers = c.peers; const mineHosts = peers.filter(p => p.isMe && p.presence.host).sort((a, b) => !!a.presence.away - !!b.presence.away || b.presence.host - a.presence.host || (a.peer < b.peer ? -1 : 1));
  if (owner && mineHosts.length) { const l = mineHosts[0].sameTab; if (l !== lead) { lead = l; if (l && !local()) reload(); } }
  if (boss() && !local()) {
    for (const p of peers) {
      if (p.sameTab || !Array.isArray(p.presence.q)) continue;
      for (const a of p.presence.q) {
        if (!a || typeof a.by !== 'string' || !(a.m > (S.seen[a.by] || 0))) continue;
        S.seen = { ...S.seen, [a.by]: Math.min(a.m, Date.now() + 6e5) };
        if (!p.isMe && ['end', 'reset', 'takeover', 'undo', 'goal'].includes(a.t) && !(a.t === 'end' && S.game?.phase === 'over')) continue;
        if (!p.isMe && ['join', 'leave'].includes(a.t) && a.id !== a.by) continue;
        apply(a);
      }
    }
    if (c.joined.length) { clearTimeout(shoutT); shoutT = setTimeout(shout, 350); }
  }
  liveInk(); render();
}
async function reload() { // the referee picks up the saved night
  loaded = false; const my = reload.n = (reload.n || 0) + 1; let s, d;
  for (let i = 0; db && !s && i < 4; i++) try { s = await db.doc('live/state').get(); } catch { await new Promise(r => setTimeout(r, 600 * (i + 1))); }
  if (local() || my !== reload.n) return;
  try { d = s.exists && s.data(); if (d && d.v >= S.v) S = structuredClone(d); else if (d) S = { ...S, used: d.used, seen: d.seen }; }
  catch { const b = store.get('backup'); if (b && b.v >= S.v) S = b; }
  S = { ...V.fresh(), ...S }; loaded = true; take(S, true); shout();
}
function take(n, force) {
  if (!force && n.v <= S.v) return; const o = S; S = n; const g = S.game, og = o.game;
  if (!g || !og || g.id !== og.id || g.phase !== og.phase || g.up !== og.up || g.black !== og.black) { ui.sel = []; ui.lie = null; }
  if (g && og && g.id === og.id) sounds(g, og); if (g && !og) { ui.setup = null; ui.help = null; ui.card = false; }
  if (!g && og) held = null; render();
  if (g && og && g.id === og.id && g.phase !== 'over') document.querySelectorAll('.bar .sc b').forEach((b, t) => { const d = g.score[t] - og.score[t]; if (d > 0) { b.classList.add('pop'); b.insertAdjacentHTML('beforeend', `<i class="plus">+${d}</i>`); } });
}

// ---------- sound ----------
let ac; const wake = () => { try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch {} };
function beep(...ns) { if (muted || !ac) return; let t = ac.currentTime; for (const [f, d, w = 'triangle'] of ns) { const o = ac.createOscillator(), v = ac.createGain(); o.type = w; o.frequency.value = f; v.gain.setValueAtTime(.22, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .7; } }
const DING = [[880, .12], [1318, .22]], BUZZ = [[130, .5, 'sawtooth']], POP = [[420, .1]], ALARM = [[620, .18, 'square'], [470, .18, 'square'], [620, .18, 'square'], [470, .35, 'square']], TADA = [[523, .15], [659, .15], [784, .15], [1046, .5]];
function sounds(g, o) {
  if (g.phase === 'over' && o.phase !== 'over') return beep(...TADA);
  const l = (g.log || []).length - (o.log || []).length;
  if (l > 0) { const r = g.log.at(-1).r; if (r === 'buzz') { flash('BUZZED!', 'red'); navigator.vibrate?.(250); } return beep(...(r === 'got' ? DING : r === 'buzz' ? BUZZ : POP)); }
  if (o.phase === 'play' && ['review', 'steal'].includes(g.phase)) return beep(...ALARM);
  if (o.phase === 'play' && g.phase === 'judge' && g.id === 'five') return beep(...ALARM);
  if ((g.strikes || 0) > (o.strikes || 0) || (g.tried || []).length > (o.tried || []).length) { if (g.strikes) flash('✗'.repeat(g.strikes), 'red'); return beep(...BUZZ); }
  if (g.score[0] + g.score[1] > o.score[0] + o.score[1]) return beep(...DING);
  if (g.up !== o.up || g.phase !== o.phase || g.n !== o.n || g.flip !== o.flip) beep(...POP);
}
let flashT; function flash(t, c) { const e = $('#flash'); e.textContent = t; e.className = 'on t-' + c; clearTimeout(flashT); flashT = setTimeout(() => e.className = '', 750); }
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 3200); }

// ---------- whose screen is this ----------
const GATE = { cah: ['play', 'judge'], codenames: ['clue', 'guess'], wavelength: ['clue', 'dial'], fishbowl: ['write'], sync: ['vote'], lie: ['write'] };
const mine = () => local() ? S.players.map(p => p.id) : [...(seatOf(S, me) >= 0 ? [me] : []), ...(owner ? S.players.filter(p => p.ghost && p.id !== me).map(p => p.id) : [])];
function actor() { const g = S.game, m = mine(); if (!g) return null; const w = G[g.id].who(S, g).filter(p => m.includes(p)); return !local() && w.includes(me) ? me : w[0] || (local() ? null : m.includes(me) ? me : null); }
const rival = t => { const m = mine(); return !local() && m.includes(me) && teamOf(S, me) === t ? me : m.find(p => teamOf(S, p) === t); };

// ---------- html bits ----------
const btn = (label, a, c = '', off) => `<button type="button" class="b ${c}" data-a="${esc(JSON.stringify(a))}"${off ? ' disabled' : ''}>${label}</button>`;
const uib = (label, u, c = '', x = '') => `<button type="button" class="b ${c}" data-u="${esc(u)}" ${x}>${label}</button>`;
const inp = (id, ph, max, x = '') => `<input id="${id}" maxlength="${max}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off" ${x}>`;
const wait = t => `<p class="wait">${t}</p>`;
const turnline = (t, txt) => `<p class="turn t${t}">${txt}</p>`;

const codeBox = c => `<p class="code" aria-label="Party code">${[...c].map(l => `<b>${l}</b>`).join('')}</p>`;
const fullTip = () => isIOS && !homeScreen ? `<details class="note tip"><summary>Want it full screen?</summary><ol><li>In Safari, tap Share. It may be inside the ••• button.</li><li>Choose Add to Home Screen, then Add.</li><li>Open Game Vault from your Home Screen${PARTY?.code ? ` and type the code ${PARTY.code}` : ''}.</li></ol><p>Do this before you join. The Home Screen version starts fresh.</p></details>` : '';
function landing() {
  const inGame = S.players.some(p => p.id === me), seatsFull = S.players.length >= 4, party = PARTY?.code, name = inp('name', 'Your name', 14, 'autocapitalize="words" enterkeyhint="go"');
  let st = '', form;
  if (PARTY && !party) form = `<form data-f="party">${name}<button class="b red big" value="start">Start a party</button><p class="or">or join a friend’s</p><div class="inline">${inp('code', 'Party code', 5, 'autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"')}<button class="b green" value="join">Join</button></div></form>`;
  else if (seatsFull && !inGame) form = `<div class="note"><b>All four spots are taken.</b> Already playing? Tap your name to come back.<div class="row">${S.players.map(p => uib(esc(p.name), 'iam:' + p.id, 'small')).join('')}</div></div>`;
  else form = `<form data-f="join">${name}<button class="b red big"${ui.joining ? ' disabled' : ''}>${ui.joining ? 'Joining…' : 'Join the party'}</button></form>`;
  if (party && !owner) st = !PARTY.up() ? wait('Connecting…') : !hostHere() ? wait('Looking for the host. Check the code, and ask them to keep the game open on their phone.') : '';
  else if (!PARTY && !owner && room && !hostHere()) st = wait('Waiting for the host to open the vault');
  return `<main class="land"><header class="scene">${ART.scene}</header><section class="paper door"><h1>Christmas Crayon Game Vault</h1>${party ? `<p class="lead">You’re joining party</p>${codeBox(party)}` : `<p class="lead">${ORDER.length} party games, four players, two teams.</p>`}
  ${form}${st}${fullTip()}
  ${party ? uib('Use a different code', 'leave', 'plain') : ''}${uib('Play on one phone instead', 'local', 'plain')}</section></main>`;
}
function lobby() {
  const seat = k => { const p = S.players.find(p => p.seat === k), on = ui.pick && ui.pick === p?.id;
    return `<button type="button" class="seat ${p ? '' : 'empty'} ${on ? 'on' : ''}" data-u="seat:${k}">${p ? `<b>${esc(p.name)}</b><small>${p.id === me && !local() ? 'you' : p.ghost ? 'plays on host’s phone' : on ? 'now tap a spot' : 'tap to move'}</small>` : `<b>Empty spot</b><small>${ui.pick ? 'tap to move here' : 'waiting for a friend'}</small>`}</button>`; };
  const n = S.players.length, picked = ui.pick && S.players.find(p => p.id === ui.pick);
  const add = (local() || owner) && n < 4 ? `<form data-f="ghost" class="inline">${inp('ghost', local() ? 'Player ' + (n + 1) + ' name' : 'Add a friend with no phone', 14, 'autocapitalize="words"')}<button class="b green">Add</button></form>` : '';
  return `<main class="wrap"><h1>Pick your teams</h1><p>Tap a player, then tap the spot you want them in.</p>
  <div class="teams">${[0, 1].map(t => `<section class="team c${t}"><label for="team${t}">Team name</label><input id="team${t}" data-team="${t}" maxlength="18" value="${tn(t)}" autocomplete="off">${seat(t * 2)}${seat(t * 2 + 1)}</section>`).join('')}</div>
  ${picked && (local() || owner || picked.id === me) ? `<div class="row">${btn('Remove ' + esc(picked.name), { t: 'leave', id: picked.id }, 'small')}${owner && !local() && picked.id !== me ? btn(picked.ghost ? 'They have a phone' : 'Play them from my phone', { t: 'takeover', id: picked.id, on: !picked.ghost }, 'small') : ''}</div>` : ''}
  ${add}<div class="row">${btn('Shuffle teams', { t: 'shuffle' }, '', n < 2)}${btn(full(S) ? 'Open the vault' : `${n} of 4 players in`, { t: 'page' }, 'red big', !full(S))}</div>
  ${!local() && PARTY?.code ? `<section class="note invite"><b>${n < 4 ? 'Get your friends in' : 'Party code'}</b>${codeBox(PARTY.code)}${n < 4 ? `<div class="qr">${qr(PARTY.link)}</div><p>Point a phone camera at the square, or send the link.</p>` : ''}<div class="row">${uib('Send the link', 'share', 'green big')}</div>${owner ? '<p>Your phone runs the games, so keep this page open and your screen on.</p>' : ''}</section>` : ''}
  <div class="row">${local() ? uib('Play on separate phones', 'live', 'plain') : uib('Play on one phone instead', 'local', 'plain')}${!local() && PARTY?.code ? uib('Leave this party', 'leave', 'plain') : ''}</div></main>`;
}
const qr = t => { if (qr.t !== t) { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); qr.t = t; qr.s = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } return qr.s; };
// ---------- the scoreboard ----------
const STAR = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7.2.8-5.400 4.900 1.600 7.100L12 17.800l-6.400 3.600 1.600-7.100L1.800 9.400 9 8.600z"/></svg>';
const CROWN = '<svg class="crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M4 21L2 7l7.500 5L16 2.500 22.500 12 30 7l-2 14z"/></svg>';
const stars = n => `<span class="stars" role="img" aria-label="${n} star${n === 1 ? '' : 's'}">${STAR.repeat(n)}</span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function raceLine(t) {
  if (t.champ >= 0) return `<b>${tn(t.champ)}</b> are the Champions of Christmas!`;
  const aim = t.goal ? `First to ${t.goal} stars wins the night.` : 'Most stars wins the night.';
  if (!t.rows.length) return `${aim} Win a game to earn 3.`;
  if (t.lead < 0) return `All square. ${aim}`;
  const gap = t.stars[t.lead] - t.stars[1 - t.lead], need = t.goal - t.stars[t.lead];
  return `<b>${tn(t.lead)}</b> lead by ${gap}${t.run > 2 && t.runT === t.lead ? `, with ${t.run} wins in a row` : ''}. ${t.goal && need <= 3 ? 'One more win takes the night!' : aim}`;
}
function board(t = V.standings(S)) {
  const max = t.goal || Math.max(10, ...t.stars);
  return `<section class="tally" aria-label="Scoreboard">${[0, 1].map(k => `<div class="side c${k}">${(t.champ >= 0 ? t.champ : t.lead) === k ? CROWN : ''}<h2>${tn(k)}</h2><p class="total">${t.stars[k]}${STAR}</p><small>${team(S, k).map(nm).join(' and ')}</small><small>${plural(t.wins[k], 'game')} won</small><div class="track"><i style="width:${Math.min(100, t.stars[k] / max * 100)}%"></i></div></div>`).join('')}<p class="race">${raceLine(t)}</p></section>`;
}
function vault() {
  const t = V.standings(S), last = {}; t.rows.forEach(r => last[r.id] = r.w);
  return `<main class="wrap"><h1 class="vh">The vault is open</h1>${board(t)}${uib('Score card', 'scores', 'cardbtn')}
  <div class="grid">${ORDER.map(id => `<article class="tile t-${G[id].tint}">${last[id] === undefined ? '' : `<span class="won ${last[id] < 0 ? '' : 'c' + last[id]}">${last[id] < 0 ? 'Draw' : 'Won'}<span class="sr"> ${last[id] < 0 ? '' : 'by ' + tn(last[id])}</span></span>`}<button type="button" class="open" data-u="setup:${id}"><span class="ic">${ART.icons[id]}</span><b>${G[id].name}</b><small>${G[id].tag}</small></button><button type="button" class="qm" data-u="help:${id}" aria-label="How to play ${G[id].name}">?</button></article>`).join('')}</div>
  <div class="row">${btn('Change teams', { t: 'page', lobby: true })}</div>
  <p class="fine">Homemade party games for friends, with our own cards and drawings.</p></main>`;
}
function scoreCard() {
  const t = V.standings(S), boss = owner || local(), idle = !S.game || S.game.phase === 'over';
  const rows = t.rows.map((r, i) => `<li><span class="ic">${ART.icons[r.id]}</span><div><b>${G[r.id].name}</b><small>${r.w < 0 ? 'Draw' : tn(r.w) + ' won'}, ${r.score[0]} to ${r.score[1]}</small></div>${[0, 1].map(k => `<span class="got c${k}" aria-label="${tn(k)}: ${plural(r.got[k], 'star')}">+${r.got[k]}</span>`).join('')}</li>`).reverse().join('');
  return `<div class="veil" data-u="close"><section class="sheet scorecard" role="dialog" aria-modal="true" aria-label="Score card"><h2>Score card</h2>${board(t)}
  ${rows ? `<ol class="games">${rows}</ol>` : '<p>No games finished yet. Pick one from the vault.</p>'}
  <h3>How to earn stars</h3><ul class="how"><li>${stars(3)}<span>Win a game</span></li><li>${stars(1)}<span>Each, for a draw</span></li><li>${stars(1)}<span>Landslide: win with at least double their score</span></li><li>${stars(1)}<span>So close: lose by a single point, or by a tenth in big-score games</span></li><li>${stars(1)}<span>Comeback: win when you’re 3 or more stars behind</span></li></ul>
  ${boss ? `<fieldset><legend>Stars to win the night</legend>${V.GOALS.map(n => `<button type="button" class="chip ${t.goal === n ? 'on' : ''}" aria-pressed="${t.goal === n}" data-a="${esc(JSON.stringify({ t: 'goal', n }))}">${n || 'No limit'}</button>`).join('')}</fieldset>` : ''}
  ${boss && idle && t.rows.length ? (ui.sure ? `<div class="note"><b>${ui.sure === 'undo' ? `Remove the last result, ${G[t.rows.at(-1).id].name}?` : 'Clear every result and start again?'}</b><div class="row">${uib('Keep it', 'sure:')}${uib(ui.sure === 'undo' ? 'Remove it' : 'Start a new night', 'wipe:' + ui.sure, 'red')}</div></div>` : `<div class="row">${uib('Undo last game', 'sure:undo', 'small')}${uib('Start a new night', 'sure:reset', 'small')}</div>`) : ''}
  ${uib('Close', 'close', 'red big')}</section></div>`;
}
const cfgOf = id => { const c = {}; for (const k in G[id].cfg) c[k] = (ui.cfg[id] || {})[k] ?? G[id].cfg[k].def; return c; };
function sheet() {
  if (ui.card) return scoreCard(); const id = ui.help || ui.setup; if (!id) return ''; const d = G[id], c = cfgOf(id);
  return `<div class="veil" data-u="close"><section class="sheet t-${d.tint}" role="dialog" aria-modal="true" aria-label="${d.name}"><span class="ic">${ART.icons[id]}</span><h2>${ui.help ? 'How to play ' : ''}${d.name}</h2>
  ${ui.help ? `<ol class="rules">${d.help.map(h => `<li>${h}</li>`).join('')}</ol>${uib('Got it', 'close', 'red big')}` : `<p>${d.tag}.${d.adult ? ' Adults only.' : ''}</p>${Object.entries(d.cfg).map(([k, o]) => `<fieldset><legend>${o.label}</legend>${o.opts.filter((p, i) => o.opts.findIndex(r => r[0] === p[0]) === i).map(([v, l]) => `<button type="button" class="chip ${c[k] === v ? 'on' : ''}" aria-pressed="${c[k] === v}" data-u="${esc('cfg:' + id + ':' + k + ':' + JSON.stringify(v))}">${l}</button>`).join('')}</fieldset>`).join('')}
  <div class="row">${uib('How to play', 'help:' + id)}${btn('Start game', { t: 'start', id, cfg: c }, 'red big')}</div>${uib('Close', 'close', 'plain')}`}</section></div>`;
}

// ---------- game screens: (g, who I am acting as) => html ----------
const fit = (w, a, b) => `style="font-size:min(${a}px,${(b / Math.max(4, ...String(w).split(/\s+/).map(x => x.length))).toFixed(1)}vw)"`;
const word = (w, c = '') => `<div class="word ${c}" ${fit(w, 54, 135)}>${esc(w)}</div>`;
const next = (l = 'Next') => btn(l, { t: 'next' }, 'red big');
const MARK = { got: 'Got it', pass: 'Skipped', buzz: 'Buzzed' };
function clueScreen(o) {
  return (g, A) => {
    const mineTurn = A === g.up || (local() && ['ready', 'play', 'count'].includes(g.phase)), a = mineTurn ? g.up : null, m = mate(S, g.up), foe = rival(1 - g.team);
    if (g.phase === 'ready') return `${turnline(g.team, `${tn(g.team)}: ${nm(g.up)} ${o.verb}, ${nm(m)} ${o.mateVerb || 'guesses'}`)}${o.pre ? o.pre(g, a) : ''}${a ? `<p>${local() ? `Hand the phone to ${nm(g.up)}.` : o.tip}</p>${btn(o.go || 'Start my turn', { t: 'go', a: g.up }, 'red huge')}` : `${wait(`Waiting for ${nm(g.up)} to start`)}<div class="hush"><span class="ic">${ART.icons[g.id]}</span></div>`}`;
    if (g.phase === 'review') { const d = G[g.id].tally(g); return `${turnline(g.team, `Time! ${nm(g.up)} got ${d[g.team]}`)}<ul class="log">${g.log.map((l, i) => `<li><button type="button" class="r-${l.r}" data-a="${esc(JSON.stringify({ t: 'fix', i }))}"><span>${esc(l.w)}</span><b>${MARK[l.r]}</b></button></li>`).join('') || '<li class="wait">No cards this turn</li>'}</ul>${g.log.length ? '<p>Wrong call? Tap a card to change it.</p>' : ''}<p class="pts">${tn(0)} +${d[0]}, ${tn(1)} +${d[1]}</p>${next('Next turn')}`; }
    return o.play(g, a, m, foe);
  };
}
const gp = (g, a, p = 'Skip') => `<div class="two">${btn(p, { t: 'pass', a, n: g.n }, 'big')}${btn('Got it', { t: 'got', a, n: g.n }, 'green big')}</div>`;
const RD = ['', 'Round 1: describe it', 'Round 2: one word only', 'Round 3: act it out'];
const hidden = (g, m, t) => `${turnline(g.team, t)}<div class="hush"><span class="ic">${ART.icons[g.id]}</span></div>`;
const cahCard = (i, x = '') => `<div class="wc" ${x}>${esc(DECKS.white[i])}</div>`;
const black = (g, cards) => { let t = esc(g.black), k = 0; const f = cards || []; t = t.replace(/____/g, () => f[k] !== undefined ? `<u>${esc(DECKS.white[f[k++]].replace(/\.$/, '').replace(/^(An?|The|Being|Having|My|Your|Some) /, m => m.toLowerCase()))}</u>` : (k++, '<i class="blank"></i>')); return `<div class="bc">${t}${k === 0 && f.length ? ` <u>${esc(DECKS.white[f[0]])}</u>` : ''}${g.pick > 1 ? '<small>Pick 2</small>' : ''}</div>`; };
function cnGrid(g, showKey, a) { return `<div class="cn">${g.words.map((w, i) => { const k = g.key[i], seen = g.open[i] || showKey || g.phase === 'over'; return `<button type="button" class="k${seen ? k : 'x'} ${g.open[i] ? 'open' : ''}" style="font-size:min(15px,${(27 / w.length).toFixed(2)}vw)" ${a && !g.open[i] ? `data-a="${esc(JSON.stringify({ t: 'guess', a, i }))}"` : 'disabled'}>${esc(w)}</button>`; }).join('')}</div>`; }
function dialSvg(g, show, v) {
  const pt = (d, r) => { const a = Math.PI * (1 - d / 100); return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 - r * Math.sin(a)).toFixed(1)}`; };
  const wedge = (a, b, c) => { a = Math.max(0, a); b = Math.min(100, b); return a >= b ? '' : `<path d="M200 200 L${pt(a, 172)} A172 172 0 0 1 ${pt(b, 172)}Z" fill="${c}" stroke="#2b2430" stroke-width="2"/>`; };
  const w = [[-11.25, -6.75, '#ffc814', 2], [-6.75, -2.25, '#ff8a1f', 3], [-2.25, 2.25, '#e0262f', 4], [2.25, 6.75, '#ff8a1f', 3], [6.75, 11.25, '#ffc814', 2]];
  return `<div class="dialbox"><svg class="dial" viewBox="0 0 400 226" role="img" aria-label="Dial"><path d="M14 200 A186 186 0 0 1 386 200Z" fill="url(#h-blue)" stroke="#2b2430" stroke-width="6"/><path d="M28 200 A172 172 0 0 1 372 200Z" fill="#fffdf7"/>${show ? w.map(([a, b, c, n]) => wedge(g.goal + a, g.goal + b, c) + (g.goal + (a + b) / 2 > 1 && g.goal + (a + b) / 2 < 99 ? `<text x="${pt(g.goal + (a + b) / 2, 150).split(' ')[0]}" y="${+pt(g.goal + (a + b) / 2, 150).split(' ')[1] + 5}" text-anchor="middle" font-size="16" fill="${n === 4 ? '#fff' : '#2b2430'}">${n}</text>` : '')).join('') : ''}${v === null ? '' : `<g id="needle" style="transform:rotate(${v * 1.8 - 90}deg);transform-origin:200px 200px"><path d="M200 200 L200 42" stroke="#2b2430" stroke-width="8" stroke-linecap="round"/><path d="M188 58 L200 28 L212 58Z" fill="#2b2430"/></g>`}<circle cx="200" cy="200" r="24" fill="url(#h-red)" stroke="#2b2430" stroke-width="5"/></svg><div class="ends"><b>${esc(g.pair[0])}</b><b>${esc(g.pair[1])}</b></div></div>`;
}
const TILT = () => tilt.on ? '<p class="ok">Tilt is on. Try it now: tip the phone up, then well down.</p><p id="tiltnow" class="ok" aria-live="off">Level</p>' : `<p>${tilt.msg || (tilt.step2() ? 'When your iPhone asks about motion, choose Allow.' : 'Turn on tilt so you can point the phone up for correct and down for pass.')}</p>${tilt.busy ? '' : uib(tilt.msg ? 'Try tilt again' : tilt.step2() ? 'Finish turning on tilt' : 'Turn on tilt', 'tilt', 'green')}`;
const BARS = () => isIOS && !homeScreen ? '<p class="small">Safari’s bars in the way? Turn on Portrait Lock in Control Centre. The word still shows sideways, only bigger.</p>' : '';

const SCREEN = {
  taboo: clueScreen({ verb: 'gives clues', tip: 'Keep your screen away from your partner. Rivals see your card on their own phones.',
    play(g, a, m, foe) {
      if (!a && foe !== me) return hidden(g, m, `${nm(g.up)} is giving you clues. Shout your guesses!`);
      const c = g.card, buzz = foe ? btn('BUZZ!', { t: 'buzz', a: foe, n: g.n }, 'buzz') : '';
      return `${turnline(g.team, a ? `Make ${nm(m)} say it` : `Watch ${nm(g.up)}. Hit buzz if they slip.`)}<div class="tcard"><div class="thead" ${fit(c[0], 44, 150)}>${esc(c[0])}</div><ul>${c.slice(1).map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>${a ? gp(g, a, 'Skip (+1 to rivals)') : ''}${buzz}`;
    } }),
  headsup: clueScreen({ verb: 'guesses', mateVerb: 'gives clues', tip: 'Turn your phone sideways, then hold it to your forehead.', go: 'Ready, start the countdown',
    pre: (g, a) => `<div class="chips">${Object.keys(DECKS.headsup).map(c => a ? `<button type="button" class="chip ${g.cat === c ? 'on' : ''}" data-a="${esc(JSON.stringify({ t: 'cat', a, c }))}">${esc(c)}</button>` : g.cat === c ? `<span class="chip on">${esc(c)}</span>` : '').join('')}</div>${a ? TILT() + BARS() : ''}`,
    play(g, a, m) {
      if (g.phase === 'count') return `${turnline(g.team, a ? 'Phone on your forehead' : `${nm(g.up)} is getting ready`)}<div class="word" id="bignum"></div>`;
      const can = !local() && teamOf(S, me) === g.team;
      return `${turnline(g.team, can ? `Get ${nm(g.up)} to say` : `${nm(g.up)} is guessing`)}${word(g.card)}${can ? gp(g, me, 'Pass') : ''}`;
    } }),
  pictionary: clueScreen({ verb: 'draws', tip: 'No letters, no numbers, no talking.',
    play: (g, a, m) => `${turnline(g.team, a ? `Draw: ${esc(g.card)}` : `${nm(g.up)} is drawing. ${nm(m)} guesses out loud.`)}<div class="pad"><canvas id="pad" width="900" height="900" ${a ? 'data-draw="1"' : ''}></canvas></div>${a ? `<div class="pens">${PENS.map((c, i) => `<button type="button" data-u="pen:${i}" aria-label="Crayon ${i + 1}" class="${ink.c === i ? 'on' : ''}" style="background:${c}"></button>`).join('')}${uib('Undo', 'undo', 'small')}${uib('Clear', 'clear', 'small')}</div>${gp(g, a)}` : ''}` }),
  charades: clueScreen({ verb: 'acts', tip: 'Not a sound. Read the prompt, put the phone down and perform.',
    play: (g, a, m) => a ? `${turnline(g.team, `Act it out for ${nm(m)}`)}${word(g.card)}${gp(g, a)}` : hidden(g, m, `${nm(g.up)} is acting. ${nm(m)}, start guessing!`) }),
  fishbowl(g, A) {
    if (g.phase === 'write') return A && !g.wr[A] ? `<h2>${nm(A)}, write 5 slips</h2><p>People, things, phrases, in-jokes. Everyone will have to describe and act them.</p><form data-f="slips" class="stack">${[1, 2, 3, 4, 5].map(i => `<div class="inline">${inp('slip' + i, 'Slip ' + i, 40)}<button type="button" class="b small" data-u="idea:slip${i}">Idea</button></div>`).join('')}<button class="b red big">Drop them in the bowl</button></form>` : wait(`In the bowl: ${Object.keys(g.wr).length} of 4 players`);
    return `<p class="rd">${RD[g.round]}. ${g.bowl.length + (g.card ? 1 : 0)} slips left.</p>` + fishClue(g, A);
  },
  cah(g, A) {
    const cz = nm(g.czar);
    if (g.phase === 'play') {
      const waiting = all(S).filter(p => p !== g.czar && !g.sub[p]).length, h = A && g.hands[A];
      if (!A || A === g.czar || g.sub[A]) return `<p class="turn dark">${A === g.czar ? 'You’re the Judge' : `${cz} is the Judge`}</p>${black(g, A && g.sub[A])}${wait(`Waiting for ${waiting} ${waiting === 1 ? 'answer' : 'answers'}`)}`;
      return `<p class="turn dark">${nm(A)}, play ${g.pick === 2 ? 'two cards in order' : 'your funniest card'}</p>${black(g, ui.sel)}<div class="hand">${h.map(i => { const k = ui.sel.indexOf(i); return `<button type="button" class="wc ${k >= 0 ? 'on' : ''}" data-u="card:${i}">${esc(DECKS.white[i])}${k >= 0 && g.pick > 1 ? `<small>${k + 1}</small>` : ''}</button>`; }).join('')}</div><div class="sticky">${btn('Play it', { t: 'play', a: A, c: ui.sel }, 'red big', ui.sel.length !== g.pick)}</div>${g.stars[A] > 0 ? btn('Trade 1 point for ten new cards', { t: 'reboot', a: A }, 'small') : ''}`;
    }
    if (g.phase === 'judge') { const c = A === g.czar;
      return `<p class="turn dark">${c ? (g.flip < 3 ? 'Turn them over and read them out' : 'Tap your favourite') : `${cz} is judging`}</p><div class="subs">${g.ord.map((p, i) => i < g.flip ? (c && g.flip === 3 ? `<button type="button" data-a="${esc(JSON.stringify({ t: 'choose', a: A, i }))}">${black(g, g.sub[p])}</button>` : black(g, g.sub[p])) : '<div class="bc back">The Naughty List</div>').join('')}</div>${c && g.flip < 3 ? btn('Turn over the next one', { t: 'flip', a: A, i: g.flip }, 'red big') : ''}`; }
    return `<p class="turn dark">${nm(g.win)} takes the Naughty Point for ${tn(teamOf(S, g.win))}</p>${black(g, g.sub[g.win])}<p class="fine">${all(S).filter(p => p !== g.czar && p !== g.win).map(p => `${nm(p)}: ${g.sub[p].map(i => esc(DECKS.white[i])).join(' / ')}`).join('<br>')}</p>${next('Next round')}`;
  },
  codenames(g, A) {
    const t = teamOf(S, A), isSpy = A && A === V.spy(S, g, t), active = A && (g.phase === 'clue' ? A === V.spy(S, g) : A === V.op(S, g)), l = [0, 1].map(k => V.left(g, k));
    const role = A && !g.clues.some(c => c.t === t) ? btn(`Swap roles with ${nm(mate(S, A))}`, { t: 'swap', a: A }, 'small') : '';
    return `${turnline(g.team, g.phase === 'clue' ? (active ? 'Give your partner a clue' : `${nm(V.spy(S, g))} is thinking of a clue`) : `${esc(g.clue.w)}, ${g.clue.n || 'unlimited'}. ${active ? 'Tap your guesses' : `${nm(V.op(S, g))} is guessing`}`)}<p class="left"><span class="c0">${tn(0)}: ${l[0]} left</span><span class="c1">${tn(1)}: ${l[1]} left</span></p>${cnGrid(g, isSpy && (!local() || g.phase === 'clue'), g.phase === 'guess' && active ? A : null)}
    ${g.phase === 'clue' && active ? `<form data-f="clue" class="inline">${inp('clue', 'One word clue', 24, 'autocapitalize="characters"')}<div class="num"><button type="button" class="b small" data-u="num:-1" aria-label="Fewer">−</button><b>${ui.num || '∞'}</b><button type="button" class="b small" data-u="num:1" aria-label="More">+</button></div><button class="b red">Send</button></form>` : ''}${g.phase === 'guess' && active && g.made ? btn('Stop guessing', { t: 'stop', a: A }, 'big') : ''}${role}${g.clues.length ? `<p class="fine">Clues so far: ${g.clues.map(c => `<span class="c${c.t}">${esc(c.w)} ${c.n || '∞'}</span>`).join(', ')}</p>` : ''}`;
  },
  wavelength(g, A) {
    const m = mate(S, g.up), clue = `<p class="clue">“${esc(g.clue)}”</p>`;
    if (g.phase === 'clue') return A === g.up ? `${turnline(g.team, `${nm(A)}, only you can see the target`)}${dialSvg(g, true, null)}<form data-f="wave" class="inline">${inp('wave', 'A clue that sits on the target', 60)}<button class="b red">Send</button></form>` : `${turnline(g.team, `${nm(g.up)} is thinking of a clue for ${nm(m)}`)}${dialSvg(g, false, null)}`;
    if (g.phase === 'dial') return `${turnline(g.team, A === m ? `${nm(m)}, find the spot` : `${nm(m)} is turning the dial`)}${clue}${dialSvg(g, A === g.up && !local(), g.dial)}${A === m ? `<input type="range" id="dial" min="0" max="100" step="0.5" value="${g.dial}" aria-label="Dial">${uib('Lock it in', 'lock', 'red big')}` : ''}`;
    if (g.phase === 'side') return `${turnline(1 - g.team, `${tn(1 - g.team)}: is the target left or right of the needle?`)}${clue}${dialSvg(g, A === g.up && !local(), g.dial)}${A && teamOf(S, A) === 1 - g.team ? `<div class="two">${btn('Left', { t: 'side', a: A, d: 'left' }, 'big')}${btn('Right', { t: 'side', a: A, d: 'right' }, 'big')}</div>` : wait('The other team is deciding')}`;
    return `${turnline(g.team, g.pts === 4 ? 'Bullseye! 4 points' : g.pts ? `${g.pts} points for ${tn(g.team)}` : 'Missed it')}${clue}${dialSvg(g, true, g.dial)}<p class="pts">${g.opp ? `${tn(1 - g.team)} called the side: +1` : ''}</p>${next()}`;
  },
  catchphrase(g, A) {
    const t = teamOf(S, g.up), mineTurn = A === g.up || local();
    if (g.phase === 'ready') return `${turnline(t, `${nm(g.up)} starts, ${nm(mate(S, g.up))} guesses`)}${mineTurn ? btn('Light the fuse', { t: 'go', a: g.up }, 'red huge') : wait(`Waiting for ${nm(g.up)}`)}`;
    if (g.phase === 'play') return mineTurn ? `${turnline(t, `${nm(g.up)}, make ${nm(mate(S, g.up))} say it`)}${word(g.card)}${gp(g, g.up)}` : hidden(g, 0, `${nm(g.up)} has the bomb. ${teamOf(S, A) === t ? 'Guess, quick!' : 'You could be next.'}`);
    if (g.phase === 'steal') return `${turnline(1 - g.lost, `Boom! It went off on ${tn(g.lost)}`)}${A && teamOf(S, A) === 1 - g.lost && !local() ? '<p>One guess to steal a bonus point. What was the word?</p>' : `${word(g.card)}<p>${tn(1 - g.lost)} get one guess for a bonus point.${local() ? ' Keep the screen hidden from them.' : ' Did they say it?'}</p><div class="two">${btn('Missed it', { t: 'steal' }, 'big')}${btn('They got it', { t: 'steal', ok: 1 }, 'green big')}</div>`}`;
    return `${turnline(1 - g.lost, `${tn(1 - g.lost)} score ${1 + g.bonus}`)}${word(g.card)}${next('Next round')}`;
  },
  five(g, A) {
    const t = teamOf(S, g.up), a = A === g.up || local();
    if (g.phase === 'ready') return `${turnline(t, `${nm(g.up)}, you’re on the spot${g.k ? '. No repeats!' : ''}`)}${word(g.card, 'mid')}${a ? btn('Go!', { t: 'go', a: g.up }, 'red huge') : wait(`Read it out loud to ${nm(g.up)}`)}`;
    if (g.phase === 'play') return `${turnline(t, `Go ${nm(g.up)}!`)}${word(g.card, 'mid')}<div class="five" id="bignum"></div>${a ? btn('Done, that’s three', { t: 'done', a: g.up }, 'green big') : ''}`;
    if (g.phase === 'judge') { const j = rival(1 - t); return `${turnline(1 - t, `${tn(1 - t)}: did ${nm(g.up)} name three in time?`)}${word(g.card, 'mid')}${j ? `<div class="two">${btn('No', { t: 'judge', a: j }, 'big')}${btn('Yes', { t: 'judge', a: j, ok: 1 }, 'green big')}</div>` : wait('The other team is deciding')}`; }
    return `${turnline(teamOf(S, g.won), `${g.all ? 'Nobody managed it. ' : ''}Point to ${tn(teamOf(S, g.won))}`)}${word(g.card, 'mid')}${next()}`;
  },
  feud(g, A) {
    const b = DECKS.feud[g.q], end = g.phase === 'result', a = ['faceans', 'main'].includes(g.phase) ? (A === g.up ? A : null) : g.phase === 'steal' ? rival(1 - g.ctl) : null, f = [at(S, g.mem), at(S, 2 + g.mem)];
    const say = g.phase === 'face' ? `Face-off: ${nm(f[0])} against ${nm(f[1])}` : g.phase === 'steal' ? `${tn(1 - g.ctl)} can steal with one answer` : g.phase === 'choose' ? `${nm(g.up)} won the face-off` : end ? `${tn(g.took)} take ${g.pot * g.mult}` : `${nm(g.up)}, your answer`;
    const tm = end ? g.took : g.phase === 'steal' ? 1 - g.ctl : g.up ? teamOf(S, g.up) : 0;
    return `${turnline(tm, say)}<h2 class="q">${esc(b.q)}</h2><ol class="board">${b.a.map((x, i) => `<li class="${g.open[i] ? 'open' : ''}">${g.open[i] || end ? `<span>${esc(x[0])}</span><b>${x[1]}</b>` : `<span class="num">${i + 1}</span>`}</li>`).join('')}</ol><p class="pts">Pot ${g.pot}${g.mult > 1 ? ` ×${g.mult}` : ''} <span class="x">${'✗'.repeat(g.strikes)}</span>${g.said && !end ? ` ${nm(g.said.p)} said “${esc(g.said.w)}”` : ''}</p>
    ${g.phase === 'face' ? `<div class="two">${f.filter(p => mine().includes(p)).map(p => btn(local() ? nm(p) : 'BUZZ!', { t: 'buzz', a: p }, 'buzz c' + teamOf(S, p))).join('') || wait('Hands on buzzers')}</div>` : ''}${a ? `<form data-f="feud" class="inline">${inp('feud', 'Type an answer', 40)}<button class="b red">Say it</button></form>` : ''}${g.phase === 'choose' && A === g.up ? `<div class="two">${btn('Pass', { t: 'choose', a: A }, 'big')}${btn('Play', { t: 'choose', a: A, play: 1 }, 'green big')}</div>` : ''}${end ? next(g.round + 1 >= g.cfg.rounds ? 'Final score' : 'Next round') : ''}`;
  },
  trivia(g, A) {
    const b = DECKS.trivia[g.q], end = g.phase === 'result', a = g.phase === 'ans' ? (g.up ? (mine().includes(g.up) ? g.up : null) : rival(g.lock)) : null;
    const say = g.phase === 'ask' ? 'Buzz when you know it' : end ? (g.won < 0 ? 'Nobody got it' : `Point to ${tn(g.won)}`) : `${g.up ? nm(g.up) : tn(g.lock)}: which one?`;
    return `${turnline(end ? Math.max(0, g.won) : g.phase === 'ans' ? g.lock : 2, say)}<h2 class="q">${esc(b.q)}</h2>${g.phase === 'ask' ? `<div class="two">${local() ? [0, 1].map(t => btn(tn(t), { t: 'buzz', a: at(S, t * 2) }, 'buzz c' + t)).join('') : seatOf(S, me) >= 0 ? btn('BUZZ!', { t: 'buzz', a: me }, 'buzz') : ''}</div>` : `<div class="opts">${g.opt.map(i => { const no = g.tried.some(t => t.i === i); return `<button type="button" class="b big ${end && i === 0 ? 'green' : ''} ${no ? 'no' : ''}" ${a && !no ? `data-a="${esc(JSON.stringify({ t: 'ans', a, i }))}"` : 'disabled'}>${esc(b.a[i])}</button>`; }).join('')}</div>`}${end ? next('Next question') : ''}`;
  },
  sync(g, A) {
    const two = Array.isArray(g.card), lab = i => two ? esc(g.card[i]) : nm(at(S, i)), n = two ? 2 : 4;
    const head = `<p class="rd">Question ${Math.min(g.cfg.rounds, g.round + (g.phase === 'vote' ? 1 : 0))} of ${g.cfg.rounds}</p><h2 class="q">${two ? 'This or that?' : esc(g.card.replace(/\??$/, '?'))}</h2>`;
    if (g.phase === 'vote') return head + (A && g.votes[A] === undefined ? `<p>${nm(A)}, answer secretly. Match ${nm(mate(S, A))}.</p><div class="opts">${Array.from({ length: n }, (_, i) => btn(lab(i), { t: 'vote', a: A, i }, 'big')).join('')}</div>` : wait(`${Object.keys(g.votes).length} of 4 answered`));
    return `${head}<div class="teams">${[0, 1].map(t => `<section class="team c${t}"><h3>${g.hit[t] ? 'In sync! +1' : 'Not this time'}</h3>${team(S, t).map(p => `<p><b>${nm(p)}</b>: ${g.votes[p] === undefined ? 'no answer' : lab(g.votes[p])}</p>`).join('')}</section>`).join('')}</div>${next(g.round >= g.cfg.rounds ? 'Final score' : 'Next question')}`;
  },
  lie(g, A) {
    if (g.phase === 'write') return A && !g.wr[A] ? `<h2>${nm(A)}, two truths and a lie</h2><p>Write three things about you, then mark which one is the lie.</p><form data-f="lie" class="stack">${[0, 1, 2].map(i => `<div class="inline">${inp('lie' + i, 'Something about you', 120)}<button type="button" class="b small ${ui.lie === i ? 'red' : ''}" aria-pressed="${ui.lie === i}" data-u="lie:${i}">${ui.lie === i ? 'Lie' : 'Truth'}</button></div>`).join('')}<button class="b red big">I’m ready to fib</button></form>` : wait(`${Object.keys(g.wr).length} of 4 ready`);
    const w = g.wr[g.up], t = teamOf(S, g.up), a = g.phase === 'guess' && rival(1 - t), end = g.phase === 'reveal';
    return `${turnline(end ? (g.sel === w.lie ? 1 - t : t) : 1 - t, end ? (g.sel === w.lie ? `Caught! Point to ${tn(1 - t)}` : `Fooled! Point to ${tn(t)}`) : `${nm(g.up)} reads these out. ${tn(1 - t)}, find the lie.`)}<div class="opts">${g.ord.map(i => `<button type="button" class="b big ${end && i === w.lie ? 'red' : ''}" ${a ? `data-a="${esc(JSON.stringify({ t: 'guess', a, i }))}"` : 'disabled'}>${esc(w.w[i])}${end && i === w.lie ? ' (the lie)' : ''}</button>`).join('')}</div>${end ? next() : ''}`;
  },
};
const fishClue = clueScreen({ verb: 'gives clues', tip: 'Same slips, new rules each round.', play: (g, a, m) => a ? `${turnline(g.team, `Make ${nm(m)} say it`)}${word(g.card)}${gp(g, a)}` : hidden(g, m, `${nm(g.up)} is up. ${nm(m)}, start guessing!`) });

function over(g) {
  const w = g.winner, t = V.standings(S), r = t.rows.at(-1), crowned = t.champ >= 0 && t.champAt === t.rows.length - 1, boss = owner || local(); if (!r) return `<div class="end"><h1>Game over</h1>${btn('Back to the vault', { t: 'home' }, 'red big')}</div>`;
  const award = k => `<div class="award c${k}"><h2>${tn(k)}</h2><p class="final">${r.score[k]}</p>${r.got[k] ? `<div class="gain">${stars(r.got[k])}</div>${r.why[k].map(([n, v]) => `<small>${n} +${v}</small>`).join('')}` : '<small>No stars this time</small>'}</div>`;
  return `<div class="end result">${crowned ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 41) % 100}%;animation-delay:${(i * 137) % 1300}ms"></i>`).join('')}</div>${CROWN}<h1>Champions of Christmas!</h1><p class="champs"><b>${tn(t.champ)}</b><br>${team(S, t.champ).map(nm).join(' and ')} win the night with ${t.stars[t.champ]} stars.</p>`
    : `<span class="ic">${ART.icons[g.id]}</span><h1 class="w${w}">${w < 0 ? 'It’s a draw' : `${tn(w)} win!`}</h1><p>${w < 0 ? 'A star each, and nobody gets bragging rights.' : `${team(S, w).map(nm).join(' and ')} take ${G[g.id].name}.`}</p>`}
  <div class="awards">${award(0)}${award(1)}</div>${g.id === 'codenames' ? cnGrid(g, true) : ''}<h3>${crowned ? 'Final standings' : 'The night so far'}</h3>${board(t)}
  <div class="row foot">${crowned && boss ? uib('Start a new night', 'wipe:reset') : btn('Play again', { t: 'again' })}${btn(crowned ? 'Keep playing' : 'Back to the vault', { t: 'home' }, 'red big')}</div></div>`;
}
// what the running game is counting towards
function aim(g) {
  const c = g.cfg; if (c.target) return `First to ${c.target}`;
  if (g.id === 'feud') return `Round ${Math.min(g.round + 1, c.rounds)} of ${c.rounds}${g.mult > 1 ? `, points ×${g.mult}` : ''}`;
  if (g.id === 'codenames') return 'Find all your words';
  if (c.rounds && g.id !== 'sync' && g.turn >= 0) return `Turn ${Math.min(g.turn + 1, c.rounds * 4)} of ${c.rounds * 4}`;
  return '';
}
const fill = (g, t) => { const max = g.cfg.target || (g.id === 'codenames' ? g.key.filter(k => k === t).length : 0); return max ? `<i class="fill" style="width:${Math.min(100, g.score[t] / max * 100)}%"></i>` : ''; };
function gameView() { ui.gating = false;
  const g = S.game, d = G[g.id], A = actor();
  const live = g.phase !== 'over', T = S.deadline || S.paused;
  const bar = `<header class="bar"><div class="sc c0${g.score[0] > g.score[1] ? ' lead' : ''}"><small>${tn(0)}</small><b>${g.score[0]}</b>${fill(g, 0)}</div><button type="button" id="clock" class="clock" ${T && live ? `data-a='{"t":"${S.paused ? 'resume' : 'pause'}"}'` : 'disabled'} aria-label="Timer, tap to pause"></button><div class="sc c1${g.score[1] > g.score[0] ? ' lead' : ''}"><small>${tn(1)}</small><b>${g.score[1]}</b>${fill(g, 1)}</div></header>
  <nav class="tools"><b>${d.name}${live && aim(g) ? `<small>${aim(g)}</small>` : ''}</b><button type="button" class="qm" data-u="help:${g.id}" aria-label="How to play">?</button>${live ? btn('Skip', { t: 'skip', n: g.n }, 'small') : ''}${uib(muted ? 'Sound off' : 'Sound on', 'mute', 'small')}${live && (owner || local()) ? uib('End', 'askend', 'small') : ''}</nav>`;
  let body;
  if (!live) body = over(g);
  else if (S.paused) body = `<div class="end"><h2>Paused</h2>${btn('Carry on', { t: 'resume' }, 'red huge')}</div>`;
  else {
    const need = (GATE[g.id] || []).includes(g.phase) && A && A !== held && (local() || A !== me || held) && G[g.id].who(S, g).includes(A);
    if (need && !(A === me && !held && !local()) && (ui.gating = local() || true)) body = `<div class="end"><span class="ic">${ART.icons[g.id]}</span><h2>Pass the phone to ${nm(A)}</h2><p>Everyone else, look away.</p>${uib(`I’m ${nm(A)}`, 'gate:' + A, 'red huge')}</div>`;
    else body = SCREEN[g.id](g, A);
  }
  return `${bar}<main class="wrap play g-${g.id} p-${g.phase}">${body}</main>`;
}
const confirmEnd = () => ui.end ? `<div class="veil"><section class="sheet" role="dialog" aria-modal="true"><h2>End this game?</h2><p>The score won’t count.</p><div class="row">${uib('Keep playing', 'noend')}${btn('End game', { t: 'end' }, 'red')}</div></section></div>` : '';

// ---------- render: only touches the page when the html changed, and keeps what people are typing ----------
let last = '';
function html() {
  const joined = local() || S.players.some(p => p.id === me);
  const away = !local() && !owner && joined && (room ? !hostHere() : false) ? '<p class="away">The host’s phone is asleep. The game carries on when it’s back.</p>' : '';
  if (!joined && !(dead && S.game)) return landing();
  const w = !joined ? `<div class="away">Watching only ${uib('Play on this phone', 'local', 'small')}</div>` : '';
  return away + w + (S.game ? gameView() : S.open || !full(S) ? lobby() : vault()) + sheet() + confirmEnd();
}
function render() {
  const h = html(); if (h !== last) {
    last = h; const f = document.activeElement, id = f?.id, sel = f && 'selectionStart' in f ? [f.selectionStart, f.selectionEnd] : null, y = $('.sheet')?.scrollTop;
    const key = S.game ? S.game.id + S.game.phase + S.game.up : S.open ? 'l' : 'v'; if (render.k !== key) { render.k = key; scrollTo(0, 0); }
    $('#app').innerHTML = h;
    for (const k in drafts) { const e = document.getElementById(k); if (e && e.type !== 'range') e.value = drafts[k]; }
    if (id && id !== 'app') { const e = document.getElementById(id); if (e && /INPUT/.test(e.tagName)) { e.focus({ preventScroll: true }); try { sel && e.setSelectionRange(...sel); } catch {} } }
    if (y) { const e = $('.sheet'); if (e) e.scrollTop = y; } paint();
  }
  stage(); tickView(); autoTilt();
}
let lastSec = -1;
function tickView() {
  const c = $('#clock'); if (!c || !S.game) return; const g = S.game, ms = S.paused || (S.deadline ? S.deadline - now() : 0), s = Math.max(0, Math.ceil(ms / 1000)), hide = g.id === 'catchphrase' && g.phase === 'play';
  c.textContent = S.paused ? 'Paused' : !S.deadline ? '–' : hide ? 'Tick…' : s >= 100 ? `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : s;
  c.classList.toggle('hot', !hide && !!S.deadline && s <= 10);
  for (const b of document.querySelectorAll('#bignum')) b.textContent = g.phase === 'count' ? (s > 3 ? 'Ready?' : s || 'Go') : s;
  $('#stime').textContent = g.phase === 'play' ? s : '';
  if (!S.deadline || S.paused) return;
  if (hide) { const gap = Math.max(170, Math.min(1000, ms / 32)); if (Date.now() - lastSec > gap) { lastSec = Date.now(); beep([1100, .04, 'square']); } }
  else if (s !== lastSec && s <= 5 && s > 0) { lastSec = s; beep([900, .07, 'square']); }
}
let beat = Date.now();
setInterval(() => { const dt = Date.now() - beat; beat += dt; if (local() && ui.gating && S.deadline) S.deadline += dt; if (boss() && S.game && S.deadline && Date.now() >= S.deadline) apply({ t: 'timeup', by: me }); tickView(); }, 120);

// ---------- Heads Up: sideways stage and tilt ----------
const tilt = { on: false, msg: '', busy: false, right: 0, armed: false, zero: null, t: 0, step2: () => !!iosAsk && (PARTY || permState === 'granted') };
// newer Chrome has requestPermission too, but only iPhones need it
const iosAsk = isIOS && [window.DeviceOrientationEvent, window.DeviceMotionEvent].find(D => typeof D?.requestPermission === 'function');
let perms = null, permState = '', permsReady = Promise.resolve();
const readPerm = async () => { try { const r = await perms?.state?.('motion'); permState = typeof r === 'string' ? r : r?.state || r?.motion || ''; } catch {} return permState; };
function onTilt(e) {
  if (e.beta == null || e.gamma == null) return; tilt.t = Date.now();
  const b = e.beta * Math.PI / 180, c = e.gamma * Math.PI / 180; tilted(Math.cos(b) * Math.cos(c), -Math.cos(b) * Math.sin(c));
}
// phones that only report gravity; iPhones report it with the opposite sign
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.z == null || Date.now() - tilt.t < 1000) return;
  const n = Math.hypot(a.x, a.y, a.z); if (n < 5 || n > 16) return; const k = (isIOS ? -1 : 1) / n; tilted(a.z * k, a.x * k);
}
const DOWN = 50; // degrees below upright, held for a moment, so a dip of the head isn't a pass
// up: 1 = screen faces the ceiling, 0 = upright on the forehead, -1 = screen faces the floor
function tilted(up, side) {
  if (!tilt.on) { tilt.on = true; tilt.msg = ''; tilt.busy = false; store.set('tilt', 1); render(); }
  if (Math.abs(side) > .5 && Math.sign(side) !== tilt.right) { tilt.right = Math.sign(side); stage(); }
  const deg = Math.asin(Math.max(-1, Math.min(1, up))) * 180 / Math.PI, now = $('#tiltnow');
  if (now) { const w = deg > 35 ? 'Up: correct!' : deg < -DOWN ? 'Down: pass' : 'Level'; if (now.textContent !== w) now.textContent = w; }
  const g = S.game, st = $('#stage'); if (!g || g.id !== 'headsup' || g.phase !== 'play' || st.hidden || S.paused) { tilt.armed = false; tilt.zero = null; return; }
  if (tilt.zero === null) tilt.zero = Math.abs(deg) < 35 ? Math.max(-20, Math.min(20, deg)) : 0; // foreheads slope
  const d = deg - tilt.zero;
  if (Math.abs(d) < 25) { if (!tilt.armed && Date.now() - (judge.at || 0) > 400) { tilt.armed = true; st.className = ''; stage(); } }
  else if (tilt.armed && d > 35) { tilt.armed = false; judge(true); }
  if (deg > -DOWN || !tilt.armed) tilt.low = 0; else if (!tilt.low) tilt.low = Date.now(); else if (Date.now() - tilt.low > 180) { tilt.armed = false; tilt.low = 0; judge(false); }
}
const listen = () => { addEventListener('deviceorientation', onTilt); addEventListener('devicemotion', onMotion); };
function judge(ok) {
  const g = S.game, st = $('#stage'); if (!g || g.phase !== 'play' || judge.n === g.n + ':' + g.turn) return; judge.n = g.n + ':' + g.turn; judge.at = Date.now(); tilt.armed = false;
  st.className = ok ? 'ok' : 'no'; $('#sword').textContent = ok ? 'Correct!' : 'Pass'; $('#sword').style.fontSize = '20cqw'; navigator.vibrate?.(ok ? 80 : [40, 60, 40]);
  send({ t: ok ? 'got' : 'pass', a: g.up, n: g.n, ph: 'play' });
  if (!tilt.on) setTimeout(() => { st.className = ''; stage(); }, 450);
  setTimeout(() => { if (S.game === g) { judge.n = ''; st.className = ''; stage(); } }, 2500);
}
function stage() {
  const g = S.game, st = $('#stage'), show = !!g && g.id === 'headsup' && ['count', 'play'].includes(g.phase) && !S.paused && !ui.help && !ui.end && (local() || mine().includes(g.up) && (g.up === me || P(g.up).ghost));
  if (st.hidden === show) st.hidden = !show; if (!show) { st.className = ''; return; }
  const W = innerWidth, H = innerHeight, rot = H > W; st.style.cssText = `width:${rot ? H : W}px;height:${rot ? W : H}px;transform:translate(-50%,-50%) rotate(${rot ? (tilt.right < 0 ? -90 : 90) : 0}deg)`;
  if (st.className) return;
  const e = $('#sword'); if (g.phase === 'count') { e.innerHTML = '<span id="bignum"></span>'; e.style.fontSize = '20cqw'; $('#shint').textContent = 'Hold it to your forehead, screen facing out'; }
  else { const t = g.card, L = Math.max(5, ...t.split(/\s+/).map(x => x.length)); e.textContent = t; e.style.fontSize = `min(${t.length > 14 ? 25 : 36}cqh,${(125 / L).toFixed(1)}cqw)`; $('#shint').textContent = tilt.on ? 'Up for correct, down to pass' : 'Tap right for correct, left to pass'; }
}
// the holder's prep screen asks by itself, once; a "no" is remembered and only the button asks again
async function autoTilt() {
  if (tilt.auto || tilt.on || tilt.busy || store.get('tiltno')) return; const g = S.game;
  if (!g || g.id !== 'headsup' || g.phase !== 'ready' || !(local() || g.up === me)) return;
  tilt.auto = true; await permsReady; if (tilt.on || tilt.busy || (!perms && iosAsk) || permState === 'granted' && iosAsk) return;
  await askTilt(); if (tilt.msg) store.set('tiltno', 1);
}
// iPhones show their prompt only from a tap, so "Ready" doubles as that tap
const readyTap = () => iosAsk && !tilt.on && !tilt.tried && (permState === 'granted' || !perms) && S.game?.id === 'headsup' && S.game.phase === 'ready';
async function askTilt() {
  const say = m => { if (tilt.on) return; tilt.busy = false; tilt.msg = m; render(); };
  const TAP = ' You can still play: tap the right side for correct, the left side to pass.';
  const APP = 'Tilt doesn’t work here. Try opening the link in Safari.' + TAP;
  if (!window.DeviceOrientationEvent && !window.DeviceMotionEvent) return say(APP);
  tilt.msg = '';
  // iPhones only show their own prompt straight from a tap, so nothing may be awaited before this
  const ask = () => iosAsk.requestPermission().then(r => { if (r === 'granted') { listen(); setTimeout(() => say('No tilt signal is arriving.' + TAP), 2500); return true; } say('Your iPhone is blocking motion. Close this tab completely, open the link again and choose Allow.' + TAP); return true; }, () => false);
  if (iosAsk && permState === 'granted') { tilt.busy = true; if (!await ask()) say('Your iPhone didn’t allow motion that time. Tap to try again.' + TAP); return; }
  tilt.busy = true; await Promise.race([permsReady, new Promise(r => setTimeout(r, 4000))]);
  if (perms) {
    await readPerm(); if (permState === 'unavailable') return say(APP);
    if (permState !== 'granted') {
      store.set('tilt', 1); try { if (writing || dirty) await save(); } catch {}
      try { await Promise.race([perms.request(['motion']), new Promise(r => setTimeout(r, 30000))]); } catch {} // allowing reloads the page
      await readPerm(); if (permState !== 'granted') return say('Motion isn’t allowed yet. Tap to try again.' + TAP);
    }
    if (iosAsk) { tilt.busy = false; return render(); } // now shows "Finish turning on tilt"
  } else if (iosAsk) { if (!await ask()) say(APP); return; }
  listen(); setTimeout(() => say(APP), 2500);
}

// ---------- Pictionary: ink travels as a short tail of points in presence ----------
const PENS = ['#2b2430', '#e0262f', '#1f9d4d', '#2f9be6', '#ff8a1f', '#8a4b25'];
let ink = { k: '', s: '', c: 0 }, seenInk = { k: '', s: '' };
const inkKey = () => { const g = S.game; return g && g.id === 'pictionary' && g.phase === 'play' ? g.turn + '.' + g.n + '.' + g.up : ''; };
const e2 = n => Math.max(0, Math.min(1259, Math.round(n))).toString(36).padStart(2, '0');
function inkSend() { if (room && !local()) { const o = Math.max(0, ink.s.length - 1800); room.presence({ ink: { k: ink.k, o, s: ink.s.slice(o) } }).catch(() => {}); } }
function liveInk() {
  const k = inkKey(); if (!k) return; const p = peers.find(p => !p.sameTab && p.presence.ink?.k === k); if (!p) return; const d = p.presence.ink;
  if (typeof d.s !== 'string' || d.s.length > 4000 || !(d.o >= 0)) return; if (seenInk.k !== k) seenInk = { k, s: '' };
  const s = seenInk.s.slice(0, d.o) + d.s; if (s !== seenInk.s) { seenInk.s = s; paint(); }
}
function paint() {
  const c = $('#pad'); if (!c) return; const k = inkKey(), mineDraw = c.dataset.draw; if (mineDraw && ink.k !== k) { ink.k = k; ink.s = ''; }
  const s = mineDraw ? ink.s : seenInk.k === k ? seenInk.s : '', x = c.getContext('2d'); x.clearRect(0, 0, 900, 900); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 11; let open = false;
  for (let i = 0; i + 4 <= s.length; i += 4) {
    if (s[i] === 'z') { if (open) x.stroke(); x.beginPath(); x.strokeStyle = PENS[+s[i + 3]] || PENS[0]; open = 'new'; continue; }
    const X = parseInt(s.substr(i, 2), 36) * .7, Y = parseInt(s.substr(i + 2, 2), 36) * .7; if (!open) { x.beginPath(); x.strokeStyle = PENS[0]; open = 'new'; }
    if (open === 'new') { x.moveTo(X, Y); x.lineTo(X + .1, Y); open = true; } else x.lineTo(X, Y);
  } if (open) x.stroke();
}
let pen = null; const padAt = e => { const r = $('#pad').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1285, (e.clientY - r.top) / r.height * 1285]; };
addEventListener('pointerdown', e => { wake(); const c = e.target.closest?.('#pad[data-draw]'); if (!c) return; e.preventDefault(); paint(); pen = padAt(e); ink.s += 'zz0' + ink.c + e2(pen[0]) + e2(pen[1]); paint(); inkSend(); });
addEventListener('pointermove', e => { if (!pen || !$('#pad[data-draw]')) return; const p = padAt(e); if (Math.hypot(p[0] - pen[0], p[1] - pen[1]) < 9) return; pen = p; ink.s += e2(p[0]) + e2(p[1]); paint(); inkSend(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => pen = null);

// ---------- taps, typing, forms ----------
const UI = {
  local() { mode = 'local'; store.set('mode', 'local'); if (owner) room?.presence({ away: 1 }).catch(() => {}); S = { ...V.fresh(), ...store.get('local') }; held = null; ui.pick = null; },
  async share() { const d = { title: 'Christmas Crayon Game Vault', text: `Join my party! Code: ${PARTY.code}`, url: PARTY.link }; try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(PARTY.link); toast('Link copied'); } catch (e) { if (e.name !== 'AbortError') toast(`Tell them the code: ${PARTY.code}`); } },
  leave() { if (!owner && S.players.some(p => p.id === me)) send({ t: 'leave', id: me }); setTimeout(PARTY.leave, 400); },
  live() { mode = 'live'; store.set('mode', 'live'); if (owner) room?.presence({ away: null }).catch(() => {}); held = null; ui.pick = null; S = store.get('backup') && owner ? store.get('backup') : V.fresh(); boot2(); },
  iam(id) { me = id; store.set('pid', id); room?.presence({ pid: me }); }, seat(k) { k = +k; const p = S.players.find(p => p.seat === k); if (!ui.pick) { if (p) ui.pick = p.id; } else { if (p?.id !== ui.pick) send({ t: 'seat', id: ui.pick, k }); ui.pick = null; } },
  setup(id) { ui.setup = id; ui.help = null; }, help(id) { ui.help = id; }, scores() { ui.card = true; ui.sure = ''; }, sure(k) { ui.sure = k; }, wipe(k) { ui.sure = ''; ui.card = false; send({ t: k }); if (S.game) send({ t: 'end' }); }, close() { if (ui.card) { ui.card = false; ui.sure = ''; } else if (ui.help) ui.help = null; else ui.setup = null; },
  cfg(v) { const [id, k, ...r] = v.split(':'); (ui.cfg[id] ||= {})[k] = JSON.parse(r.join(':')); },
  card(i) { i = +i; const k = ui.sel.indexOf(i), n = S.game.pick; if (k >= 0) ui.sel.splice(k, 1); else { while (ui.sel.length >= n) ui.sel.pop(); ui.sel.push(i); } },
  gate(id) { held = id; ui.sel = []; drafts = {}; if (local() && S.deadline) S.deadline = Date.now() + S.total * 1000; }, mute() { muted = !muted; store.set('mute', muted); }, askend() { ui.end = true; }, noend() { ui.end = false; },
  num(d) { ui.num = Math.max(0, Math.min(9, ui.num + +d)); }, lie(i) { ui.lie = +i; }, tilt: askTilt,
  idea(id) { const l = DECKS.slips; drafts[id] = l[Math.random() * l.length | 0]; const e = document.getElementById(id); if (e) e.value = drafts[id]; },
  lock() { const e = $('#dial'); send({ t: 'dial', a: actor(), ph: 'dial', d: +e.value, lock: 1 }); },
  pen(i) { ink.c = +i; }, clear() { ink.s = ''; paint(); inkSend(); }, undo() { let i = -1; for (let j = 0; j < ink.s.length; j += 4) if (ink.s[j] === 'z') i = j; ink.s = i > 0 ? ink.s.slice(0, i) : ''; paint(); inkSend(); },
};
document.addEventListener('click', e => {
  wake(); if (e.target.classList?.contains('veil') && !e.target.dataset.u) return;
  const s = !e.target.closest('#spause') && e.target.closest('#stage'); if (s) { if (S.game?.phase !== 'play') return; const r = s.getBoundingClientRect(), rot = innerHeight > innerWidth, f = rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; return judge(rot && tilt.right < 0 ? f < .5 : f > .5); }
  const b = e.target.closest('[data-a],[data-u]'); if (!b || b.disabled) return;
  if (b.classList.contains('veil') && e.target !== b) return;
  if (b.dataset.u) { const [k, ...r] = b.dataset.u.split(':'); UI[k]?.(r.join(':')); return render(); }
  if (JSON.parse(b.dataset.a).t === 'go' && readyTap()) {
    tilt.tried = true; const go = () => b.isConnected ? b.click() : [...document.querySelectorAll('#app [data-a]')].find(x => JSON.parse(x.dataset.a).t === 'go')?.click();
    iosAsk.requestPermission().then(x => { if (x === 'granted') listen(); else tilt.msg = 'Your iPhone is blocking motion, so tap instead: right side for correct, left side to pass.'; }, () => {}).then(go); return;
  }
  const a = JSON.parse(b.dataset.a), g = S.game; if (a.t === 'home') a.t = 'end';
  if (a.t === 'end') ui.end = false; if (a.t === 'leave') ui.pick = null;
  if (g && !['pause', 'resume', 'end', 'again'].includes(a.t)) a.ph = g.phase; if (!boss()) { b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 900); } send(a);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { UI.close(); ui.end = false; render(); } });
let teamT; document.addEventListener('input', e => {
  const i = e.target; if (i.id === 'dial') { const n = $('#needle'); if (n) n.style.transform = `rotate(${i.value * 1.8 - 90}deg)`; if (!local()) room?.presence({ dial: { v: +i.value, k: S.game.goal + S.game.clue } }).catch(() => {}); return; }
  if (i.dataset.team) { clearTimeout(teamT); const f = () => send({ t: 'team', i: +i.dataset.team, name: i.value }); drafts[i.id] = i.value; teamT = setTimeout(() => { f(); delete drafts[i.id]; }, 700); return; }
  if (i.id) drafts[i.id] = i.value;
});
document.addEventListener('change', e => { if (e.target.id === 'dial') send({ t: 'dial', a: actor(), ph: 'dial', d: +e.target.value }); });
document.addEventListener('submit', e => {
  e.preventDefault(); wake(); const f = e.target.dataset.f, v = id => (document.getElementById(id)?.value || '').trim(), done = (...k) => k.forEach(x => { delete drafts[x]; const i = document.getElementById(x); if (i) i.value = ''; }), A = actor(), ph = S.game?.phase;
  if (f === 'party') {
    const n = v('name'), c = PARTY.clean(v('code')), join = e.submitter?.value === 'join' || (c && e.submitter?.value !== 'start'); if (!n) { toast('Type your name first'); return $('#name').focus(); }
    if (join && !PARTY.valid(c)) { toast('The code is five letters'); return $('#code').focus(); }
    store.set('name', n); store.set('autojoin', Date.now()); return join ? PARTY.join(c) : PARTY.start();
  }
  if (f === 'join') { const n = v('name'); if (!n) return $('#name').focus(); store.set('name', n); ui.joining = true; clearTimeout(ui.jt); ui.jt = setTimeout(() => { ui.joining = false; render(); }, 6000); send({ t: 'join', id: me, name: n }); }
  if (f === 'ghost') { const n = v('ghost'); if (!n) return; send({ t: 'join', id: rid(), name: n, ghost: !local() }); done('ghost'); $('#ghost')?.focus(); }
  if (f === 'slips') { const w = [1, 2, 3, 4, 5].map(i => v('slip' + i)); if (w.some(x => !x)) return toast('Fill in all five, or tap Idea'); send({ t: 'slips', a: A, ph, w }); done(...[1, 2, 3, 4, 5].map(i => 'slip' + i)); }
  if (f === 'lie') { const w = [0, 1, 2].map(i => v('lie' + i)); if (w.some(x => !x)) return toast('Write all three first'); if (ui.lie === null) return toast('Mark which one is the lie'); send({ t: 'write', a: A, ph, w, lie: ui.lie }); done('lie0', 'lie1', 'lie2'); ui.lie = null; }
  if (f === 'clue') { const w = v('clue'); if (!w) return; if (/\s/.test(w)) return toast('One word only'); if (S.game.words.some((k, i) => !S.game.open[i] && k === w.toUpperCase())) return toast('That word is on the grid'); send({ t: 'clue', a: A, ph, w, n: ui.num }); done('clue'); }
  if (f === 'wave') { const w = v('wave'); if (!w) return; send({ t: 'clue', a: A, ph, w }); done('wave'); }
  if (f === 'feud') { const w = v('feud'), g = S.game; if (!w) return; send({ t: 'ans', a: g.phase === 'steal' ? rival(1 - g.ctl) : A, ph, w }); done('feud'); }
  render();
});
addEventListener('resize', stage);
document.addEventListener('visibilitychange', () => { if (owner) room?.presence({ away: document.hidden || local() ? 1 : null }).catch(() => {}); if (!document.hidden) { stayAwake(); if (boss()) shout(); } });
const stayAwake = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };

// ---------- start ----------
let booted = false;
async function boot2() {
  if (booted) { if (owner) reload(); else if (db) db.doc('live/state').get().then(s => { if (s.exists && !local()) take(s.data()); }).catch(() => {}); return; } booted = true;
  const c = window.claude, use = n => Promise.resolve(c?.use?.(n)).catch(() => null);
  permsReady = use('permissions').then(async p => { perms = p; await readPerm(); if (permState === 'granted' && !iosAsk && store.get('tilt')) listen(); render(); });
  const [user, d, r] = await Promise.all([use('user'), use('db'), use('room')]); db = d; room = r;
  owner = !!(await user?.isOwner?.().catch(() => false));
  if (owner) { lead = true; if (!local()) await reload(); }
  else if (db) db.doc('live/state').onSnapshot(s => { if (s.exists && !local() && !owner) take(s.data()); }, () => {});
  if (room) {
    const gone = () => { room = null; peers = []; if (!owner) dead = true; render(); };
    room.on('st', hear, () => {}); room.onPeers(hearPeers, gone);
    room.onPeers(() => { const g = S.game, n = $('#needle'); if (!g || g.phase !== 'dial' || !n || $('#dial')) return; const p = peers.find(p => p.presence.dial?.k === g.goal + g.clue); if (p && p.presence.dial.v >= 0 && p.presence.dial.v <= 100) n.style.transform = `rotate(${p.presence.dial.v * 1.8 - 90}deg)`; }, () => {});
    room.presence({ pid: me, ...(owner ? { host: Date.now(), ...(local() ? { away: 1 } : {}) } : {}) }).catch(() => {}); if (owner) shout();
  } else if (!owner) dead = true;
  drafts.name ??= store.get('name') || ''; last = ''; render(); stayAwake();
  if (PARTY?.code && room && Date.now() - (store.get('autojoin') || 0) < 60000) { store.set('autojoin', 0); if (!S.players.some(p => p.id === me)) { ui.joining = true; ui.jt = setTimeout(() => { ui.joining = false; render(); }, 12000); render(); send({ t: 'join', id: me, name: store.get('name') || 'Friend' }); } }
}
if (PARTY) {
  let was = false; setInterval(() => { // repeat the state so a missed message heals itself, and say when the link is down
    if (boss() && !local() && peers.length > 1) shout();
    const up = PARTY.up(), inParty = !local() && S.players.some(p => p.id === me), e = $('#net');
    const t = !PARTY.code || !inParty ? '' : !up ? 'Reconnecting…' : !owner && !hostHere() ? 'Waiting for the host’s phone…' : ''; if (e.textContent !== t) e.textContent = t;
    if (up !== was) { was = up; render(); }
  }, 2000);
}
$('#defs').innerHTML = ART.defs;
if (local()) S = { ...V.fresh(), ...store.get('local') };
drafts.name = store.get('name') || ''; render(); boot2();
}
