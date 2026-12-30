// sakini と hikitsugi で共有する小さな部品。外部への通信はしない。
export const $ = s => document.querySelector(s);
// 文字は必ず文字のまま入れる(HTMLとして解釈させない)
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && !k.includes('-') && !['list', 'form'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return e;
}
export const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
export const isDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return false; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3]; };
export const jpDate = s => { if (!isDate(s)) return ''; const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日（${'日月火水木金土'[new Date(y, m - 1, d).getDay()]}）`; };

let timer;
export function toast(msg, action, fn) {
  const t = $('#toast'); clearTimeout(timer);
  t.replaceChildren(el('span', {}, msg), ...(action ? [el('button', { type: 'button', onclick: () => { t.replaceChildren(); fn(); } }, action)] : []));
  timer = setTimeout(() => t.replaceChildren(), action ? 12000 : 5000);
}
export function store(key, onOther) {
  let failed = false;
  const fail = () => { failed = true; $('#saved').textContent = 'この端末では自動保存ができません。閉じる前に「控えを保存」を押してください。'; $('#saved').classList.add('warn'); };
  addEventListener('storage', e => { if (e.key === key || e.key === null) onOther(e.key ? e.newValue : null); });
  return {
    read() { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { if (!(e instanceof SyntaxError)) fail(); return null; } },
    write(o) { try { localStorage.setItem(key, JSON.stringify(o)); if (failed) { failed = false; $('#saved').classList.remove('warn'); } $('#saved').textContent = '書いた内容を、この端末に自動で保存しています。'; } catch { fail(); } },
    clear() { try { localStorage.removeItem(key); $('#saved').textContent = 'この端末に残っている記入はありません。'; } catch { fail(); } },
  };
}
export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = el('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function copy(text, html) {
  try {
    if (html && globalThis.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(text);
    toast('文章をコピーしました。');
  } catch {
    const ta = el('textarea', { readOnly: true, value: text, 'aria-label': 'コピーする文章', style: 'max-height:50vh' });
    const p = ask('自動でコピーできませんでした', [el('p', {}, '下の文章を選んで、手でコピーしてください。'), ta], [['閉じる', true]]); ta.focus(); ta.select(); await p;
  }
}
// 文章を1文ごとに改行し、読点の区切りで折り返す
export const say = (t, props) => el('p', props, t.match(/[^。]+。?/g).map(s => el('span', { class: 's' }, s.match(/[^、]+、?/g).map(c => el('span', { class: 'c' }, c)))));
// 確かめる窓。buttons は [文字, 返す値, class]。Escと閉じるは null
// foot はボタンのすぐ上に、いつも見せておくもの
export function ask(title, body, buttons, ready, foot) {
  return new Promise(done => {
    const from = document.activeElement; let out = null;
    const h = el('h2', { id: 'ask-title', tabIndex: -1 }, title);
    const d = el('dialog', { 'aria-labelledby': 'ask-title', onclose: () => { d.remove(); if (from?.isConnected) from.focus(); done(out); } }, h, body,
      el('div', { class: 'foot' }, foot, el('div', { class: 'acts' }, buttons.map(([t, v, c]) => el('button', { type: 'button', class: c, onclick: () => { out = v; d.close(); } }, t)))));
    document.body.append(d); ready?.(d); d.showModal(); h.focus(); d.scrollTop = 0;
  });
}
export async function readFile(input) {
  const f = input.files[0]; input.value = ''; if (!f) return null;
  if (f.size > 3e6) throw Error('ファイルが大きすぎます');
  return JSON.parse(await f.text());
}
export const str = v => typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, 20000) : '';
