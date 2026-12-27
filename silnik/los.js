'use strict';
/** Losowanie działające tak samo w przeglądarce telewizora i w testach. */
const root = typeof self !== 'undefined' ? self : global;
function int(n) {
  if (!root.crypto || !root.crypto.getRandomValues) return Math.floor(Math.random() * n);
  const a = new Uint32Array(1), max = Math.floor(4294967296 / n) * n;
  do root.crypto.getRandomValues(a); while (a[0] >= max);
  return a[0] % n;
}
const token = (len = 24) => Array.from({ length: len }, () => int(16).toString(16)).join('');
module.exports = { int, token };
