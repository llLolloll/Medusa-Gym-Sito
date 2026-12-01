/* Suoni di Medusa (ANTEPRIMA). Tutto generato in codice con Web Audio: nessun file audio da scaricare.
   Spenti di base. Si accendono solo con il bottone (il browser non permette audio senza un gesto).
   5 livelli come nel video: ambiente, click, hover, transizioni, particelle. Piu' il sacco e la campana. */
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { window.MSFX = { play: function () {}, set: function () {}, isOn: function () { return false; } }; return; }
  var ctx = null, master = null, white = null, brown = null, amb = null, on = false, vol = 0.9;
  var fine = matchMedia('(pointer: fine)').matches;

  function init() {
    if (ctx) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = vol; master.connect(comp); comp.connect(ctx.destination);
    var n = ctx.sampleRate * 2, w = ctx.createBuffer(1, n, ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate);
    var dw = w.getChannelData(0), db = b.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { var r = Math.random() * 2 - 1; dw[i] = r; last = (last + 0.02 * r) / 1.02; db[i] = last * 3.5; }
    white = w; brown = b;
  }
  function g(v) { var x = ctx.createGain(); x.gain.value = v == null ? 1 : v; return x; }
  function env(node, t, a, peak, d) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noise(buf, t, dur) { var s = ctx.createBufferSource(); s.buffer = buf || white; s.loop = true; s.start(t, Math.random()); s.stop(t + dur + 0.05); return s; }
  function filt(type, f, q) { var x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; }
  function osc(type, f) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  function pan(v) { if (!ctx.createStereoPanner) return g(1); var p = ctx.createStereoPanner(); p.pan.value = v; return p; }

  // colpo sordo: tonfo (sinusoide che scende) + schiocco di pelle (rumore filtrato)
  function thud(t, f0, f1, dec, amp, snap) {
    var o = osc('sine', f0), go = g(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.8);
    env(go, t, 0.004, amp, dec); o.connect(go).connect(master); o.start(t); o.stop(t + dec + 0.1);
    var s = noise(white, t, 0.12), bp = filt('bandpass', 1500, 0.9), gs = g(); env(gs, t, 0.002, amp * snap, 0.05);
    s.connect(bp).connect(gs).connect(master);
  }
  // catena del sacco: tintinnii metallici brevi
  function chain(t, amp) {
    for (var i = 0; i < 6; i++) {
      var tt = t + 0.03 + Math.random() * 0.22, f = 2600 + Math.random() * 3800, o = osc('triangle', f), go = g();
      env(go, tt, 0.002, amp * (0.4 + Math.random() * 0.6), 0.09 + Math.random() * 0.12);
      o.connect(go).connect(master); o.start(tt); o.stop(tt + 0.3);
    }
  }
  // campana del ring: parziali metalliche non armoniche
  function bell(t, amp) {
    [[1, 1], [2.76, 0.55], [5.4, 0.32], [8.93, 0.18], [13.3, 0.08]].forEach(function (p) {
      var o = osc('sine', 1040 * p[0]), go = g(); env(go, t, 0.003, amp * p[1], 1.6 / Math.sqrt(p[0]));
      o.connect(go).connect(master); o.start(t); o.stop(t + 1.8);
    });
    var s = noise(white, t, 0.03), hp = filt('highpass', 3000), gs = g(); env(gs, t, 0.001, amp * 0.5, 0.02); s.connect(hp).connect(gs).connect(master);
  }

  // velocita' di scroll: se si scorre veloce il soffio delle sezioni si abbassa (non diventa un rumore continuo)
  var lastSY = window.scrollY, lastST = performance.now(), sv = 0;
  addEventListener('scroll', function () { var n = performance.now(), dy = Math.abs(window.scrollY - lastSY), dt = Math.max(16, n - lastST); sv = sv * 0.6 + (dy / dt) * 0.4; lastSY = window.scrollY; lastST = n; }, { passive: true });
  function fastK() { if (performance.now() - lastST > 250) sv = 0; return sv > 3 ? 0.35 : sv > 1.5 ? 0.6 : 1; }   // scroll fermo: velocita' azzerata
  var S = {
    // CLICK: jab secco sul pao
    jab: function (t) { thud(t, 190, 70, 0.11, 0.42, 0.35); },
    // HOVER: velcro/fruscio leggerissimo
    hover: function (t) {
      var s = noise(white, t, 0.09), hp = filt('bandpass', 3800 + Math.random() * 1500, 1.4), gs = g(), p = pan(Math.random() * 0.6 - 0.3);
      env(gs, t, 0.012, 0.045, 0.06); s.connect(hp).connect(gs).connect(p).connect(master);
    },
    // TRANSIZIONE tra sezioni: soffio d'aria che sale
    whoosh: function (t, o) {
      var d = 0.5, s = noise(white, t, d), bp = filt('bandpass', 300, 1.2), gs = g();
      bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(1900, t + d * 0.8);
      env(gs, t, d * 0.45, 0.075 * ((o && o.amp) || 1) * fastK(), d * 0.5); s.connect(bp).connect(gs).connect(master);
    },
    // il pugno della scena 3D che colpisce il sacco
    hit: function (t) { thud(t, 120, 38, 0.32, 0.9, 0.55); chain(t, 0.035); },
    // il sacco colpito col mouse (s = forza 0..1)
    bag: function (t, o) { var s = Math.max(0.2, Math.min(1, (o && o.s) || 0.5)); thud(t, 105, 42, 0.24, 0.3 + 0.5 * s, 0.4); chain(t, 0.012 + 0.02 * s); },
    // campana del ring (n colpi)
    bell: function (t, o) { var n = (o && o.n) || 2; for (var i = 0; i < n; i++) bell(t + i * 0.3, 0.07); },
    // PARTICELLE: crepitio elettrico + scintillio che sale
    sizzle: function (t) {
      for (var i = 0; i < 26; i++) {
        var tt = t + Math.random() * 0.9, s = noise(white, tt, 0.01), hp = filt('highpass', 2500 + Math.random() * 4000), gs = g();
        env(gs, tt, 0.001, 0.02 + Math.random() * 0.05, 0.004 + Math.random() * 0.01); s.connect(hp).connect(gs).connect(pan(Math.random() * 1.4 - 0.7)).connect(master);
      }
      var o = osc('sine', 900), go = g(); o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(2600, t + 1.0);
      env(go, t, 0.25, 0.02, 0.8); o.connect(go).connect(master); o.start(t); o.stop(t + 1.2);
    },
    // accensione: due scatti di interruttore e il neon che si accende
    power: function (t) {
      thud(t, 900, 400, 0.03, 0.12, 0.6); thud(t + 0.09, 900, 400, 0.03, 0.1, 0.6);
      var o = osc('sawtooth', 100), lp = filt('lowpass', 500), go = g(); env(go, t + 0.12, 0.05, 0.05, 0.5);
      o.connect(lp).connect(go).connect(master); o.start(t + 0.1); o.stop(t + 0.8);
    },
    // vecchio "tic" del sito (easter egg della Medusa)
    tick: function (t, o) { var f = (o && o.f) || 1200, oo = osc('sine', f), go = g(); env(go, t, 0.002, (o && o.v) || 0.04, (o && o.d) || 0.04); oo.connect(go).connect(master); oo.start(t); oo.stop(t + 0.2); }
  };

  // AMBIENTE: sala in sottofondo (rumore scuro, quasi impercettibile) + ronzio dei neon che "respira"
  function ambStart() {
    if (amb) return;
    var t = ctx.currentTime, out = g(0.0001);
    var s = ctx.createBufferSource(); s.buffer = brown; s.loop = true; var lp = filt('lowpass', 420); var gs = g(fine ? 0.05 : 0.03);
    s.connect(lp).connect(gs).connect(out);
    var h = osc('sawtooth', 100), hl = filt('lowpass', 320), hg = g(0.012), lfo = osc('sine', 0.17), lg = g(0.005);
    lfo.connect(lg).connect(hg.gain); h.connect(hl).connect(hg).connect(out);
    out.connect(master); s.start(); h.start(); lfo.start();
    out.gain.exponentialRampToValueAtTime(1, t + 2.5);
    amb = { out: out, stop: function () { var tt = ctx.currentTime; out.gain.cancelScheduledValues(tt); out.gain.setValueAtTime(out.gain.value, tt); out.gain.exponentialRampToValueAtTime(0.0001, tt + 0.6); setTimeout(function () { try { s.stop(); h.stop(); lfo.stop(); } catch (e) {} }, 700); } };
  }
  function ambStop() { if (amb) { amb.stop(); amb = null; } }

  var last = {};
  function play(name, o) {
    if (!on || !ctx || ctx.state !== 'running' || !S[name]) return;
    var now = performance.now(), gap = { hover: 70, whoosh: 900, bag: 140, bell: 2500, sizzle: 1500, hit: 400 }[name] || 0;
    if (last[name] && now - last[name] < gap) return; last[name] = now;
    S[name](ctx.currentTime + 0.005, o);
  }
  var listeners = [];
  function set(v) {
    on = !!v;
    try { localStorage.setItem('msfx', on ? '1' : '0'); } catch (e) {}
    if (on) {
      init(); var p = ctx.resume ? ctx.resume() : null;
      var go = function () { if (on) { S.power(ctx.currentTime + 0.01); } };   // ambiente tolto su richiesta di Lollo (30/11)
      if (p && p.then) p.then(go); else go();
    } else ambStop();
    listeners.forEach(function (f) { f(on); });
  }
  window.MSFX = { play: play, set: set, isOn: function () { return on; }, onChange: function (f) { listeners.push(f); }, setAmbient: function (v) { if (!ctx) return; if (v && on) ambStart(); else ambStop(); } };

  // chi li aveva accesi nella visita precedente li ritrova accesi al primo tocco/click (lo scroll non basta per il browser)
  var want = false; try { want = localStorage.getItem('msfx') === '1'; } catch (e) {}
  if (want) {
    var arm = function (e) { removeEventListener('pointerdown', arm, true); removeEventListener('keydown', arm, true); if (e && e.target && e.target.closest && e.target.closest('#soundToggle')) return; set(true); };   // se il primo tocco e' proprio sul bottone, decide il bottone
    addEventListener('pointerdown', arm, true); addEventListener('keydown', arm, true);
  }

  // CLICK e HOVER su tutto cio' che si tocca
  var SEL = 'a,button,summary,label,[role="button"],.cc,.tcard,.chip,.faq-q,.rcard,.gi,.champ,.spot,.stat';
  addEventListener('pointerdown', function (e) { var t = e.target.closest && e.target.closest(SEL); if (t && !t.closest('#fxp')) play('jab'); }, true);
  if (fine) document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest(SEL); if (t && !t.contains(e.relatedTarget) && !t.closest('#fxp')) play('hover'); });

  // TRANSIZIONI: soffio quando una sezione nuova entra in scena
  if ('IntersectionObserver' in window) {
    var seen = new WeakSet();
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && !seen.has(en.target)) { seen.add(en.target); play('whoosh'); setTimeout(function () { seen.delete(en.target); }, 4000); } }); }, { threshold: 0.3 });
    var watch = function () { document.querySelectorAll('main section[id], body > section[id]').forEach(function (s) { io.observe(s); }); };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watch); else watch();
  }
  document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
})();
