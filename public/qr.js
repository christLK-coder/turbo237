// Générateur de QR code minimal, fait pour le projet (aucune dépendance, fonctionne hors ligne).
// Mode octets, correction d'erreur L, versions 1 à 5 (jusqu'à 106 caractères : largement assez pour une adresse).
const CAP = [0, 19, 34, 55, 80, 108], ECC = [0, 7, 10, 15, 20, 26];
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1; while (v <= 5 && bytes.length + 2 > CAP[v]) v++;
  if (v > 5) return null;
  // --- données : mode (0100), longueur, octets, terminaison, bourrage ---
  const bits = []; const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, CAP[v] * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let k = 0; data.length < CAP[v]; k++) data.push(k % 2 ? 0x11 : 0xec);
  // --- Reed-Solomon sur GF(256) ---
  const exp = new Uint8Array(512), log = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) exp[i] = exp[i - 255]; }
  const mul = (a, b) => a && b ? exp[log[a] + log[b]] : 0, n = ECC[v];
  let gen = [1]; for (let i = 0; i < n; i++) { const g = new Array(gen.length + 1).fill(0); for (let j = 0; j < gen.length; j++) { g[j] ^= gen[j]; g[j + 1] ^= mul(gen[j], exp[i]); } gen = g; }
  const rem = new Array(n).fill(0);
  for (const d of data) { const f = d ^ rem.shift(); rem.push(0); for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f); }
  const all = [...data, ...rem];
  // --- matrice : motifs fixes ---
  const S = 17 + 4 * v, M = Array.from({ length: S }, () => new Uint8Array(S)), F = Array.from({ length: S }, () => new Uint8Array(S));
  const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < S && y < S) { M[y][x] = d ? 1 : 0; F[y][x] = 1; } };
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } };
  finder(3, 3); finder(S - 4, 3); finder(3, S - 4);
  for (let i = 8; i < S - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  if (v >= 2) { const c = S - 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
  // --- information de format (niveau L, masque 0) ---
  const fd = 1 << 3; let r = fd; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
  const fb = ((fd << 10) | r) ^ 0x5412, bit = i => (fb >> i) & 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(S - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, S - 15 + i, bit(i));
  set(8, S - 8, 1);
  // --- données en zigzag + masque 0 ---
  let k = 0;
  for (let right = S - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < S; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? S - 1 - vert : vert;
      if (F[y][x]) continue;
      const b = k < all.length * 8 ? (all[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++;
      M[y][x] = b ^ ((x + y) % 2 === 0 ? 1 : 0);
    }
  }
  return M;
}
// dessine le QR dans un canevas (fond blanc, marge réglementaire de 4 modules)
export function drawQR(cv, text, px = 5) {
  const M = qrMatrix(text); if (!M) return false;
  const S = M.length, W = (S + 8) * px; cv.width = cv.height = W;
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, W, W); c.fillStyle = '#111';
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (M[y][x]) c.fillRect((x + 4) * px, (y + 4) * px, px, px);
  return true;
}
