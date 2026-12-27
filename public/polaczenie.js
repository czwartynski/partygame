/* Łączność telefon <-> telewizor.
   1. WebRTC: bezpośrednio między urządzeniami; sygnal.php tylko je poznaje ze sobą.
   2. Gdy sieć na to nie pozwala: wiadomości idą przez sygnal.php (wolniej, ale działa). */
var RTC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
var ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function api(body, done) {
  var x = new XMLHttpRequest();
  x.open('POST', 'sygnal.php');
  x.setRequestHeader('Content-Type', 'application/json');
  x.timeout = 10000;
  x.onload = function () { var r = null; try { r = JSON.parse(x.responseText); } catch (e) { r = { bad: 1 }; } done(r); };
  x.onerror = x.ontimeout = function () { done(null); };
  x.send(JSON.stringify(body));
}
/* Czekamy na adresy ICE, żeby wysłać wszystko jedną wiadomością. */
function gathered(pc, done) {
  var once = false;
  function fin() { if (!once) { once = true; done(pc.localDescription.sdp); } }
  if (pc.iceGatheringState === 'complete') return fin();
  pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') fin(); });
  setTimeout(fin, 1500);
}
/* Wspólne gniazdo; długie wiadomości dzielimy, bo kanały mają limit rozmiaru. */
function Sock() { this.readyState = 0; this.heard = Date.now(); }
Sock.prototype.opened = function () { if (this.readyState === 0) { this.readyState = 1; this.heard = Date.now(); if (this.onopen) this.onopen(); } };
Sock.prototype.got = function (s) {
  this.heard = Date.now();
  if (s === 'ping') return this.send('pong');
  if (s === 'pong') return;
  if (s === 'bye') return this.close();
  if (this.readyState === 1 && this.onmessage) this.onmessage({ data: s });
};
Sock.prototype.close = function (why) {
  if (this.readyState > 1) return;
  this.readyState = 3;
  if (this.onend) this.onend();
  if (this.onclose) this.onclose({ reason: why });
};
function useChannel(sock, pc, dc) {
  var part = '';
  sock.send = function (s) {
    if (dc.readyState !== 'open') return;
    try { for (var i = 0; i < s.length || i === 0; i += 12000) dc.send((i + 12000 < s.length ? '1' : '0') + s.substr(i, 12000)); } catch (e) { sock.close(); }
  };
  sock.onend = function () { setTimeout(function () { try { pc.close(); } catch (e) { /* już zamknięte */ } }, 200); };
  dc.onmessage = function (e) { part += e.data.slice(1); if (part.length > 2000000) return sock.close(); if (e.data[0] === '0') { var s = part; part = ''; sock.got(s); } };
  dc.onclose = function () { sock.close(); };
  pc.oniceconnectionstatechange = function () { if (pc.iceConnectionState === 'failed') sock.close(); };
}

/* ---------- telewizor ---------- */
function HostNet(code, key, on) {
  var stopped = false, relays = {}, socks = [], fails = 0, bad = 0, out = {};
  function add(s) { socks.push(s); on.client(s); s.opened(); }
  function accept(o) {
    var pc = new RTC(ICE);
    pc.ondatachannel = function (e) {
      var s = new Sock(), dc = e.channel;
      useChannel(s, pc, dc);
      if (dc.readyState === 'open') add(s); else dc.onopen = function () { add(s); };
    };
    pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }).then(function () { return pc.createAnswer(); }).then(function (a) { return pc.setLocalDescription(a); })
      .then(function () { gathered(pc, function (sdp) { api({ a: 'answer', code: code, key: key, id: o.id, sdp: sdp }, function () {}); }); })
      .catch(function (e) { console.error('Połączenie z telefonem:', e); pc.close(); });
    setTimeout(function () { if (/^(new|checking|failed)$/.test(pc.iceConnectionState)) pc.close(); }, 20000);
  }
  function relay(id) {
    var s = relays[id] = new Sock();
    s.send = function (m) {
      var q = out[id] = out[id] || [];
      // Liczy się tylko najnowszy stan gry, starsze można pominąć.
      ['{"t":"state"', '{"t":"rt"'].forEach(function (h) { if (m.indexOf(h) === 0) q = out[id] = q.filter(function (x) { return x.indexOf(h) !== 0; }); }); // starsze zdjęcie stanu jest już niepotrzebne
      q.push(m);
    };
    s.onend = function () { delete relays[id]; };
    add(s);
    return s;
  }
  function poll() {
    if (stopped) return;
    var sent = out;
    out = {};
    api({ a: 'tv', code: code, key: key, rtc: !!RTC, out: sent }, function (r) {
      if (stopped) return;
      if (!r || r.bad) {
        for (var id in sent) out[id] = sent[id].concat(out[id] || []); // nic nie ginie przy chwilowym braku sieci
        if (r) { if (++bad === 2) on.broken(); } else if (++fails === 3) on.online(false);
        return setTimeout(poll, 2500);
      }
      if (r.err === 'taken') return on.taken();
      if (r.err) { if (++bad === 2) on.broken(); return setTimeout(poll, 4000); }
      if (fails >= 3 || bad >= 2) on.online(true);
      fails = bad = 0;
      (r.offers || []).forEach(function (o) { if (RTC) accept(o); });
      (r.up || []).forEach(function (u) {
        // Telefon sprzed odświeżenia telewizora: niech dołączy od nowa.
        if (!relays[u.id] && u.m === 'ping') out[u.id] = ['bye'];
        else (relays[u.id] || relay(u.id)).got(u.m);
      });
      var busy = Object.keys(relays).length;
      setTimeout(poll, busy ? 250 : socks.length ? 1500 : 900);
    });
  }
  /* Telefon, który zamilkł (zgaszony ekran), uznajemy za rozłączony. */
  var watch = setInterval(function () {
    socks = socks.filter(function (s) { if (s.readyState === 1 && Date.now() - s.heard > 12000) s.close(); return s.readyState === 1; });
  }, 2000);
  this.stop = function () { stopped = true; clearInterval(watch); socks.forEach(function (s) { s.close(); }); };
  poll();
}

/* ---------- telefon ---------- */
var relayOnly = /[?&]przez-serwer/.test(location.search);
function PadSocket(code) {
  var s = new Sock(), id = null, lastTick = Date.now();
  s.send = function () {};

  function viaServer() {
    if (s.readyState > 0) return;
    relayOnly = true; // następnym razem od razu tą drogą
    var out = [], errs = 0;
    s.send = function (m) { out.push(m); };
    (function loop() {
      if (s.readyState > 1) return;
      var sent = out;
      out = [];
      api({ a: 'pad', code: code, id: id, out: sent }, function (r) {
        if (s.readyState > 1) return;
        if (!r || r.bad) { out = sent.concat(out); if (++errs > 4) return s.close(); return setTimeout(loop, 1200); }
        if (r.err) return s.close('noroom');
        errs = 0;
        if (id === null) id = r.id;
        s.opened();
        (r.down || []).forEach(function (m) { s.got(m); });
        setTimeout(loop, 250);
      });
    })();
  }

  function direct() {
    var pc = new RTC(ICE), dc = pc.createDataChannel('gra'), done = false;
    var limit = setTimeout(giveUp, 11000);
    function giveUp() { if (done || s.readyState > 0) return; done = true; clearTimeout(limit); s.onend = null; dc.onclose = null; try { pc.close(); } catch (e) { /* nic */ } id = null; viaServer(); }
    useChannel(s, pc, dc);
    dc.onopen = function () { done = true; clearTimeout(limit); s.opened(); };
    pc.oniceconnectionstatechange = function () { if (pc.iceConnectionState === 'failed') { if (s.readyState === 0) giveUp(); else s.close(); } };
    pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () {
      gathered(pc, function (sdp) {
        api({ a: 'offer', code: code, sdp: sdp }, function (r) {
          if (done || s.readyState > 1) return;
          if (!r || r.bad) { done = true; clearTimeout(limit); return s.close(); }
          if (r.err) { done = true; clearTimeout(limit); return s.close('noroom'); }
          if (r.rtc === false) return giveUp();
          id = r.id;
          (function wait() {
            if (done || s.readyState > 0) return;
            api({ a: 'wait', code: code, id: id }, function (q) {
              if (done || s.readyState > 0) return;
              if (q && q.sdp) return pc.setRemoteDescription({ type: 'answer', sdp: q.sdp }).catch(giveUp);
              setTimeout(wait, 400);
            });
          })();
        });
      });
    }).catch(giveUp);
  }

  /* Bicie serca: szybko wykrywa zerwane połączenie, także po obudzeniu telefonu. */
  var beat = setInterval(function () {
    if (s.readyState > 1) return clearInterval(beat);
    var now = Date.now();
    if (now - lastTick > 6000) s.heard = now - 5000;
    lastTick = now;
    if (s.readyState !== 1) return;
    if (now - s.heard > 9000) return s.close();
    s.send('ping');
  }, 2000);

  setTimeout(function () { if (RTC && !relayOnly) direct(); else viaServer(); }, 0);
  return s;
}
