// なめらかな道具の共通部品。外部への通信はしない。ブラウザとNodeの両方で動く。
// 流れ: 預かり役が鍵を作る → 公開鍵入りの案内リンクを配る → 参加者が端末内で暗号化 → 回答コードを預かり役へ送る → 預かり役が開く
const enc = new TextEncoder(), dec = new TextDecoder(), C = globalThis.crypto;
export const LIMIT = { people: 200, text: 600, code: 12000 };

export const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const id = (n = 12) => b64(C.getRandomValues(new Uint8Array(n)));
const EC = { name: 'ECDH', namedCurve: 'P-256' };

export async function newKeys() {
  const k = await C.subtle.generateKey(EC, true, ['deriveBits']);
  return { pub: b64(await C.subtle.exportKey('raw', k.publicKey)), prv: b64(await C.subtle.exportKey('pkcs8', k.privateKey)) };
}
async function aes(prv, pub, eph, room) {
  const bits = await C.subtle.deriveBits({ name: 'ECDH', public: pub }, prv, 256);
  const h = await C.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return C.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: eph, info: enc.encode('nameraka1|' + room) }, h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// 256バイト単位に長さをそろえ、文字数から書いた人を推測しにくくする
function pad(o) { const j = enc.encode(JSON.stringify(o)), n = Math.ceil((j.length + 4) / 256) * 256, b = new Uint8Array(n); new DataView(b.buffer).setUint32(0, j.length); b.set(j, 4); return b; }
function unpad(b) { const n = new DataView(b.buffer, b.byteOffset).getUint32(0); if (n > b.length - 4) throw Error('壊れた回答コードです'); return JSON.parse(dec.decode(b.subarray(4, 4 + n))); }

export async function seal(pub, room, obj) {
  const e = await C.subtle.generateKey(EC, true, ['deriveBits']), eph = new Uint8Array(await C.subtle.exportKey('raw', e.publicKey));
  const key = await aes(e.privateKey, await C.subtle.importKey('raw', unb64(pub), EC, false, []), eph, room);
  const iv = C.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, pad(obj)));
  const out = new Uint8Array(77 + ct.length); out.set(eph); out.set(iv, 65); out.set(ct, 77);
  return 'NR1.' + b64(out) + '.';
}
export async function open(prv, room, code) {
  const m = /^NR1\.([\w-]+)\.$/.exec(code.replace(/\s+/g, '')); if (!m) throw Error('回答コードの形ではありません');
  if (code.length > LIMIT.code) throw Error('回答コードが長すぎます');
  const b = unb64(m[1]); if (b.length < 100) throw Error('回答コードが途中で切れています');
  const eph = b.slice(0, 65), k = await C.subtle.importKey('pkcs8', unb64(prv), EC, false, ['deriveBits']);
  try { return unpad(new Uint8Array(await C.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(65, 77) }, await aes(k, await C.subtle.importKey('raw', eph, EC, false, []), eph, room), b.slice(77)))); }
  catch { throw Error('この集まりの回答ではないか、途中で文字が欠けています'); }
}
// メールやチャットの本文をまるごと貼っても、中の回答コードだけを拾う。
// 先に「NR1.」の位置で区切る。途中で切れたコードが、次の正しいコードを巻き込まないようにするため
const pieces = t => (t || '').replace(/[\s\u200b\ufeff>]+/g, '').split(/(?=NR1\.[\w-])/).filter(x => /^NR1\.[\w-]/.test(x)).map(x => (/^NR1\.[\w-]+\./.exec(x) || [''])[0]);
export const findCodes = t => [...new Set(pieces(t).filter(Boolean))];
export const countCut = t => pieces(t).filter(x => !x).length; // 終わりの「.」が無い、途中で切れたコードの数

// 預かり役の控え(秘密鍵入り)を合言葉で守って保存する
async function passKey(pass, salt) { const k = await C.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']); return C.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
export async function lock(obj, pass) { if ([...pass].length < 8) throw Error('合言葉は8文字以上にしてください'); const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12)); return JSON.stringify({ v: 'nameraka-box-1', salt: b64(salt), iv: b64(iv), data: b64(await C.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt), enc.encode(JSON.stringify(obj)))) }); }
export async function unlock(text, pass) { let o; try { o = JSON.parse(text); } catch { throw Error('控えファイルではありません'); } if (o.v !== 'nameraka-box-1') throw Error('控えファイルではありません'); try { return JSON.parse(dec.decode(await C.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await passKey(pass, unb64(o.salt)), unb64(o.data)))); } catch { throw Error('合言葉が違うか、ファイルが壊れています'); } }

export const toHash = o => '#j=' + b64(enc.encode(JSON.stringify(o)));
export const fromHash = h => { const m = /[#&]j=([\w-]+)/.exec(h || ''); if (!m) return null; try { return JSON.parse(dec.decode(unb64(m[1]))); } catch { return null; } };

export const median = a => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length ? (s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2) : 0; };
