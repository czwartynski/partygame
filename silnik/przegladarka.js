'use strict';
// Punkt wejścia dla telewizora. `npm run buduj` skleja to w public/silnik.js.
const QR = require('qrcode/lib/core/qrcode');
const { Room, newCode } = require('./pokoj');
const { token } = require('./los');

function qrSvg(text) {
  const { size, data } = QR.create(text, { errorCorrectionLevel: 'M' }).modules;
  let d = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="Kod QR"><path fill="#10262b" d="${d}"/></svg>`;
}
self.Silnik = { Room, newCode, token, qrSvg };
