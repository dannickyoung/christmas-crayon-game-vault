// Joining by party code, with no accounts. Phones swap small encrypted messages through public MQTT relays.
// The code makes both the channel name and the key, so a relay sees neither names nor cards.
// Everything goes through every relay at once, so one relay failing goes unnoticed.
// Phones also open direct links to each other (WebRTC), which are far quicker. If one can't open, the relays still carry everything.
if (!window.claude) {
  const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', SIZE = 5, BEAT = 3000, GONE = 11000;
  const get = k => { try { return JSON.parse(localStorage.getItem('xv.' + k)); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem('xv.' + k, JSON.stringify(v)); } catch {} };
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
  const clean = t => String(t || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, SIZE);
  const valid = c => c.length === SIZE && [...c].every(l => LETTERS.includes(l));
  const device = get('dev') || id(); set('dev', device);

  // ---------- which party ----------
  const linked = clean(location.hash.slice(1));
  if (valid(linked)) {
    let fresh = true; try { fresh = !sessionStorage.xvParty; sessionStorage.xvParty = '1'; } catch {}
    if (fresh || linked !== get('party')) set('mode', 'live');
    set('party', linked);
  }
  const code = valid(clean(get('party'))) ? get('party') : '', hosted = get('hosted') || [], host = !!code && hosted.includes(code);
  const go = c => { set('party', c); set('mode', 'live'); history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')); location.reload(); };
  if (code && linked !== code) history.replaceState(null, '', location.pathname + location.search + '#' + code);
  addEventListener('hashchange', () => { const c = clean(location.hash.slice(1)); if (valid(c) && c !== code) go(c); });

  // ---------- one relay connection: just enough MQTT 3.1.1 to send and receive ----------
  const utf = new TextEncoder(), txt = new TextDecoder();
  const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const str = s => { const b = utf.encode(s); return cat([b.length >> 8, b.length & 255], b); };
  const packet = (type, ...body) => { const b = cat(...body), len = []; let n = b.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; len.push(d); } while (n); return cat([type], len, b); };
  function relay(url, topic, onMessage, onUp) {
    let ws, up = false, heard = 0, tries = 0, timer = 0, buf = new Uint8Array(0);
    const open = () => {
      clearTimeout(timer); up = false; buf = new Uint8Array(0); heard = Date.now(); let w;
      try { w = ws = new WebSocket(url, 'mqtt'); } catch { return again(); }
      w.binaryType = 'arraybuffer';
      w.onopen = () => w.send(packet(0x10, str('MQTT'), [4, 2, 0, 40], str('xv' + id())));
      w.onmessage = e => { if (w === ws) { heard = Date.now(); read(new Uint8Array(e.data)); } };
      w.onclose = () => { if (w === ws) { up = false; again(); } };
    };
    const again = () => { clearTimeout(timer); timer = setTimeout(open, Math.min(8000, 500 * 2 ** tries++)); };
    const read = b => {
      buf = cat(buf, b);
      for (;;) {
        let n = 0, m = 1, i = 1; if (buf.length < 2) return;
        for (;; i++) { if (i >= buf.length) return; n += (buf[i] & 127) * m; m *= 128; if (!(buf[i] & 128)) { i++; break; } }
        if (buf.length < i + n) return; const type = buf[0] >> 4, body = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2 && body[1] === 0) ws.send(packet(0x82, [0, 1], str(topic), [0]));
        if (type === 9) { up = true; tries = 0; onUp(); }
        if (type === 3) onMessage(body.slice(2 + (body[0] << 8 | body[1])));
      }
    };
    open();
    return {
      send(bytes) { if (up && ws.readyState === 1) ws.send(packet(0x30, str(topic), bytes)); },
      // our own heartbeat echoes back, so silence means the line is dead (phones freeze sockets while locked)
      check(quiet) { if (Date.now() - heard > quiet && ws?.readyState !== 0) { const w = ws; ws = null; try { w?.close(); } catch {} tries = 0; open(); } else if (ws?.readyState === 0 && Date.now() - heard > 12000) { const w = ws; ws = null; try { w.close(); } catch {} open(); } },
      get up() { return up; },
    };
  }

  // ---------- the room ----------
  async function openRoom() {
    const raw = await crypto.subtle.importKey('raw', utf.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf.encode('crayon-vault-1'), iterations: 150000 }, raw, 384));
    const topic = 'crayonvault/' + Array.from(bits.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const self = id(), peers = new Map(), watchers = [], ears = {}; let mine = {}, n = 0, sendT = 0, sentAt = 0, relays = [];
    peers.set(self, { peer: self, by: device, isMe: true, sameTab: true, presence: mine, n: 0, at: Infinity });

    async function post(m) {
      const iv = crypto.getRandomValues(new Uint8Array(12)), body = utf.encode(JSON.stringify({ ...m, from: self, dev: device }));
      const bytes = cat(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body))); if (m.k !== 's') for (const l of links.values()) if (l.ch?.readyState === 'open') try { l.ch.send(bytes); } catch {}
      relays.forEach(r => r.send(bytes));
    }

    // ---------- direct links: the phone with the smaller id calls the other ----------
    const links = new Map();
    const hangUp = p => { const l = links.get(p); links.delete(p); try { l?.pc.close(); } catch {} };
    function link(p) {
      hangUp(p); const pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }), l = { pc, ch: null, at: Date.now(), call: '', lost: false }; links.set(p, l);
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { l.lost = true; l.ch?.close(); setTimeout(callAll, 200); } };
      l.use = ch => { l.ch = ch; ch.binaryType = 'arraybuffer'; ch.onopen = beat; ch.onclose = () => { l.lost = true; setTimeout(callAll, 200); }; ch.onmessage = e => receive(new Uint8Array(e.data)); };
      return l;
    }
    // wait briefly for the network routes, then send one complete description
    const settle = async (pc, d) => { await pc.setLocalDescription(d); if (pc.iceGatheringState !== 'complete') await new Promise(r => { const t = setTimeout(r, 1500); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; }); return pc.localDescription.sdp; };
    async function call(p) { const l = link(p); l.call = id(); l.use(l.pc.createDataChannel('g')); const sdp = await settle(l.pc, await l.pc.createOffer()); if (links.get(p) === l) post({ k: 's', to: p, c: l.call, t: 'offer', sdp }); }
    async function signal(m) {
      if (m.t === 'offer') {
        if (links.get(m.from)?.call === m.c) return; const l = link(m.from); l.call = m.c; l.pc.ondatachannel = e => l.use(e.channel);
        await l.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const sdp = await settle(l.pc, await l.pc.createAnswer()); if (links.get(m.from) === l) post({ k: 's', to: m.from, c: m.c, t: 'answer', sdp });
      } else { const l = links.get(m.from); if (l?.call === m.c && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); }
    }
    const callAll = () => { // open missing links, and replace dead ones after a pause
      if (!window.RTCPeerConnection || document.hidden) return;
      for (const p of peers.keys()) { if (p === self || self > p) continue; const l = links.get(p); if (!l || (l.ch?.readyState !== 'open' && Date.now() - l.at > (l.lost ? 1500 : 7000))) call(p).catch(() => {}); }
    };
    const tell = (joined = [], left = []) => { const c = { peers: [...peers.values()], joined, left, updated: [] }; watchers.forEach(f => f(c)); };
    const beat = () => { clearTimeout(sendT); sendT = 0; sentAt = Date.now(); post({ k: 'p', n: ++n, d: mine }).catch(() => {}); };
    async function receive(bytes) {
      let m; try { m = JSON.parse(txt.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)))); } catch { return; }
      if (!m || typeof m.from !== 'string' || m.from === self) return; const isMe = m.dev === device;
      if (m.k === 's') { if (m.to === self) signal(m).catch(() => {}); return; }
      if (m.k === 'p' && m.d && typeof m.d === 'object') {
        const old = peers.get(m.from); if (old && m.n <= old.n) return;
        const p = { peer: m.from, by: m.dev, isMe, sameTab: false, presence: m.d, n: m.n, at: Date.now() }; peers.set(m.from, p);
        if (!old) { beat(); callAll(); } // say hello back straight away
        if (!old || JSON.stringify(old.presence) !== JSON.stringify(p.presence)) tell(old ? [] : [p]);
      }
      if (m.k === 'bye' && peers.delete(m.from)) { hangUp(m.from); tell([], [m.from]); }
      if (m.k === 'e') ears[m.t]?.({ topic: m.t, data: m.d, isMe, sameTab: false });
    }
    relays = RELAYS.map(u => relay(u, topic, receive, beat));
    setInterval(() => {
      beat(); relays.forEach(r => r.check(10000));
      const left = [...peers.values()].filter(p => Date.now() - p.at > GONE).map(p => p.peer); left.forEach(p => { peers.delete(p); hangUp(p); }); callAll(); if (left.length) tell([], left);
    }, BEAT);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { relays.forEach(r => r.check(4000)); beat(); callAll(); } });
    addEventListener('online', () => relays.forEach(r => r.check(0)));
    addEventListener('pagehide', () => { post({ k: 'bye' }).catch(() => {}); });
    PARTY.direct = () => [...links.values()].filter(l => l.ch?.readyState === 'open').length;
    PARTY.up = () => relays.some(r => r.up) || PARTY.direct() > 0;
    return {
      async presence(o) {
        mine = { ...mine, ...o }; for (const k in mine) if (mine[k] === null) delete mine[k]; peers.get(self).presence = mine;
        if (!sendT) sendT = setTimeout(beat, Math.max(0, (PARTY.direct() ? 30 : 60) - (Date.now() - sentAt))); tell();
      },
      emit: (t, d) => post({ k: 'e', t, d }),
      on(t, f) { ears[t] = f; },
      onPeers(f) { watchers.push(f); queueMicrotask(() => tell()); },
    };
  }

  // ---------- what the game sees ----------
  const PARTY = window.PARTY = {
    code, host, link: location.origin + location.pathname + '#' + code, up: () => false, valid, clean,
    start() { const c = Array.from(crypto.getRandomValues(new Uint32Array(SIZE)), x => LETTERS[x % LETTERS.length]).join(''); set('hosted', [...hosted, c].slice(-20)); go(c); },
    join: go, leave: () => go(''),
  };
  const saved = 'night.' + code, room = code ? openRoom() : null;
  const parts = {
    user: { isOwner: async () => host }, room,
    db: host ? { doc: () => ({ get: async () => { const d = get(saved); return { exists: !!d, data: () => d }; }, set: async d => set(saved, d) }) } : null,
  };
  window.claude = { use: async name => parts[name] ?? null };
}
