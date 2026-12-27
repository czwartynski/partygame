/* Wspólne dla TV i telefonu. Celowo prosta składnia: starsze telewizory. */
var GAMES = {};
var COLORS = ['#ff6b4a', '#ffc233', '#5fd38d', '#5bb8ff', '#d58bff', '#ff8fc0', '#a9e34b', '#f3e3c3'];
var SUITS = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
var FACES = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function $(id) { return document.getElementById(id); }

/* Gracze po id; pamiętamy też tych, którzy wyszli w trakcie gry. */
var People = {
  map: {},
  set: function (list) { list.forEach(function (p) { People.map[p.id] = p; }); },
  get: function (id) { return People.map[id] || { id: id, name: '?', avatar: '👤', color: 7 }; }
};
function color(id) { return COLORS[People.get(id).color % COLORS.length]; }
function face(id) { var p = People.get(id); return '<span class="face" style="background:' + color(id) + '">' + esc(p.avatar) + '</span>'; }
function nameOf(id) { return esc(People.get(id).name); }

/* Karta animuje się tylko przy pierwszym pokazaniu. */
var seenCards = {};
function cardHtml(c, key, cls) {
  var k = key + ':' + (c ? c.join('-') : 'x');
  var fresh = key && !seenCards[k];
  if (key) seenCards[k] = 1;
  cls = 'card ' + (cls || '') + (fresh ? ' deal' : '');
  if (!c) return '<span class="' + cls + ' back"></span>';
  var red = c[1] === 1 || c[1] === 2;
  return '<span class="' + cls + (red ? ' red' : '') + '"><b>' + (FACES[c[0]] || c[0]) + '</b><i>' + SUITS[c[1]] + '</i></span>';
}
function clockHtml(clock) {
  if (!clock) return '';
  return '<span class="clock"><i style="animation-duration:' + clock.total + 'ms;animation-delay:-' + (clock.total - clock.left) + 'ms"></i></span>';
}
/* Gry pogrupowane w kategorie, w kolejności z listy. */
function groups(list) {
  var out = [];
  list.forEach(function (g) {
    var c = out.filter(function (x) { return x.name === g.cat; })[0];
    if (!c) out.push(c = { name: g.cat, list: [] });
    c.list.push(g);
  });
  return out;
}
/* Ustawienia gry w rzędach [nagłówek, przyciski]; btn(k, i, napis, wybrany). Wybór wielokrotny dzieli się na kategorie. */
function optRows(s, btn) {
  var rows = [];
  s.opts.forEach(function (o) {
    var p = s.pick[o.k], cats = [];
    if (o.unless && s.pick[o.unless].length) return;
    if (!o.multi) return rows.push([o.name, o.values.map(function (v, i) { return btn(o.k, i, v, p === i); }).join('')]);
    rows.push([o.name, btn(o.k, -1, p.length ? 'Losuj zamiast wybierać (wybrane: ' + p.length + ')' : 'Losowo albo wybierz niżej', !p.length)]);
    o.cats.forEach(function (c) { if (cats.indexOf(c) < 0) cats.push(c); });
    cats.forEach(function (c) { rows.push([c, o.values.map(function (v, i) { return o.cats[i] === c ? btn(o.k, i, v, p.indexOf(i) >= 0) : ''; }).join('')]); });
  });
  return rows;
}
function plural(n, one, few, many) {
  if (n === 1) return one;
  var d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

/* Połączenie, które samo wraca po zgaszeniu ekranu lub zaniku Wi-Fi.
   connect() zwraca gniazdo o budowie WebSocketu. */
function Link(connect, onOpen, onMessage, onStatus) {
  var self = this, ws = null, wait = 500, timer = null, stopped = true;
  function open() {
    clearTimeout(timer);
    if (stopped || (ws && ws.readyState < 2)) return;
    var s = ws = connect();
    s.onopen = function () { if (s !== ws) return; wait = 500; onStatus(true); onOpen(); };
    s.onmessage = function (e) { if (s === ws) onMessage(JSON.parse(e.data)); };
    s.onclose = function (e) {
      if (stopped || s !== ws) return;
      onStatus(false, e && e.reason);
      if (stopped) return;
      timer = setTimeout(open, wait); wait = Math.min(wait * 1.7, 5000);
    };
  }
  self.send = function (m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  self.stop = function () { stopped = true; clearTimeout(timer); if (ws) ws.close(); };
  self.start = function () { stopped = false; open(); };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) open(); });
  window.addEventListener('online', open);
}
/* Ekran nie gaśnie w trakcie gry (działa na stronach https). */
function stayAwake() {
  function ask() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').catch(function () {}); }
  document.addEventListener('visibilitychange', ask);
  ask();
}

var toastTimer;
function toast(m) {
  var t = $('toast');
  t.textContent = m;
  t.className = 'on';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.className = ''; }, 3200);
}
/* Rysuje widok tylko wtedy, gdy faktycznie się zmienił. */
function sameView(a, b) {
  function strip(k, v) { return k === 'clock' ? (v ? v.total : 0) : v; }
  return JSON.stringify(a, strip) === JSON.stringify(b, strip);
}

/* Grafika 3D na telefonie: duży plik pobieramy dopiero, gdy gra go potrzebuje. */
function with3d(fn) {
  if (window.G3) return G3.on() && G3.load().then(fn);
  var s = document.createElement('script');
  s.src = 'grafika.js'; s.onload = function () { if (G3.on()) G3.load().then(fn); };
  document.head.appendChild(s);
}
