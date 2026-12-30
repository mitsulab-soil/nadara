import { newKeys, seal, open, findCodes, countCut, id, toHash, fromHash, lock, unlock, LIMIT } from '../kit.js';
const $ = i => document.getElementById(i), KEY = 'nadara-shitami-1', CH = ['賛成', '条件つき賛成', '迷う', '反対'];
const NOTE = 'これは話し合いの下見です。正式な採決ではありません。';
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const cut = (s, n) => typeof s === 'string' ? [...s].slice(0, n).join('') : '';
const say = (i, t) => { $(i).textContent = ''; requestAnimationFrame(() => { $(i).textContent = t; }); };
const choices = (box, name) => box.replaceChildren(...CH.map((c, i) => el('label', {}, el('input', { type: 'radio', name, value: i }), c)));
const picked = name => { const r = document.querySelector(`input[name=${name}]:checked`); return r ? +r.value : -1; };
async function copy(text, field) { try { await navigator.clipboard.writeText(text); return true; } catch { if (field) { field.focus(); field.select(); try { return document.execCommand('copy'); } catch { } } return false; } }

const due = (lim, dst) => [['締切', lim], ['返す先', dst]].filter(x => x[1]).flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]);

/* ---------- 答える人の画面 ---------- */
function answer() {
  $('host').hidden = true; $('ans').hidden = false;
  const j = fromHash(location.hash);
  if (!j || !['t', 'p', 'r'].every(k => typeof j[k] === 'string' && j[k])) { $('bad').hidden = false; return; }
  $('gf').hidden = false; $('gt').textContent = cut(j.t, 80); $('gn').textContent = cut(j.n, 300); const lim = cut(j.d, 40).trim(), dst = cut(j.b, 40).trim();
  $('gd').replaceChildren(...due(lim, dst)); $('gd').hidden = !lim && !dst;
  $('gto').textContent = `このコードを、集計する人にだけ送ってください。${dst ? `返す先は「${dst}」です。` : ''}${lim ? `締切は「${lim}」です。` : ''}みんなが見る場所には貼らないでください。`; choices($('gc'), 'gc');
  $('gf').oninput = () => { if (!$('gout').hidden) { $('gout').hidden = true; $('gcode').value = ''; say('gm', '答えを変えたので、もう一度コードを作ってください。'); } };
  $('gf').onsubmit = async e => {
    e.preventDefault(); const c = picked('gc');
    if (c < 0) { say('gm', '4つの中から、いまの考えを選んでください。'); $('gc').querySelector('input').focus(); return; }
    try { $('gcode').value = await seal(j.p, j.r, { c, r: cut($('gr').value.trim(), 100), o: +$('go').checked }); $('gout').hidden = false; say('gm', '回答コードができました。まだ送られていません。'); }
    catch { say('gm', 'コードを作れませんでした。リンクが欠けていないか、配った人に確かめてください。'); }
  };
  $('gcopy').onclick = async () => say('gm', await copy($('gcode').value, $('gcode')) ? 'コピーしました。集計する人に送ってください。' : 'コードを長押しして、コピーしてください。');
}

/* ---------- 集計する人の画面 ---------- */
const blank = () => ({ t: '', n: '', lim: '', dst: '', m: '', nx: '', old: null, hide: false, key: null, v: [] });
function clean(d) {
  const s = blank(); if (!d || typeof d !== 'object') return s;
  s.t = cut(d.t, 80); s.n = cut(d.n, 300); s.nx = cut(d.nx, 300); s.lim = cut(d.lim, 40); s.dst = cut(d.dst, 40); if (d.old && typeof d.old.t === 'string') s.old = { t: cut(d.old.t, 80), n: cut(d.old.n, 300) }; s.m = +d.m > 0 ? Math.min(200, Math.floor(+d.m)) : ''; s.hide = !!d.hide;
  if (d.key && ['pub', 'prv', 'room'].every(k => typeof d.key[k] === 'string')) s.key = { pub: d.key.pub, prv: d.key.prv, room: d.key.room };
  if (Array.isArray(d.v)) s.v = d.v.filter(x => x && CH[x.c]).slice(0, LIMIT.people).map(x => ({ id: cut(x.id, 40) || id(6), c: +x.c, r: cut(x.r, 100), o: +!!x.o, h: cut(x.h, 40), e: cut(x.e, 200), k: [1, 2].includes(x.k) ? x.k : 0 }));
  return s;
}
const sample = () => clean({
  t: '夏祭りを、2日間から1日に減らす', n: '決まっていること：8月に開く。予算は去年と同じ。\nまだ変えられること：日数、出店の数、準備の分担。', lim: '1月20日の夜8時まで', dst: '紙は集会所の回収箱、コードは書記へ', m: 20,
  nx: '1日にした場合の分担表を作り、来月の集まりでもう一度話す。子どもの出し物は残す方向で考える。',
  v: [...Array(8)].map(() => ({ c: 0 })).concat([
    { c: 0, r: '準備の日が減るなら続けられる', e: '準備の日が減れば、続けやすい。', k: 1 },
    { c: 1, r: 'うちの子の太鼓の発表は残してほしい', e: '子どもの出し物の時間は残してほしい。', k: 1 }, { c: 1, r: '片づけを当番制にするなら', e: '片づけを交代制にするなら賛成。', k: 1 }, { c: 1 }, { c: 1 },
    { c: 2, r: '去年の雨の日のことを考えると…', e: '雨で中止になったときの備えが気になる。', k: 1 }, { c: 2, o: 1 }, { c: 2 },
    { c: 3, r: '前の会長と始めた2日目の夜店がなくなるのは反対', e: '2日目の夜店は残してほしい。', k: 1 }, { c: 3 }])
});
let real = blank(), S, demo = false, fixing = false; // fixing: 誤字を直している間だけtrue
const TXT = ['t', 'n', 'lim', 'dst', 'm', 'nx'];
try { real = clean(JSON.parse(localStorage.getItem(KEY))); } catch { }
S = real;
function save() { if (demo) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { say('m7', 'この端末には保存できませんでした。閉じる前に、結果を印刷するかコピーしてください。'); } }

function fields() { for (const k of TXT) $(k).value = S[k]; $('hide').checked = S.hide; }
function drawMotion() {
  // 答えが付いた後、またはリンクを配った後は、議案を別のものに替えられないようにする
  const f = !!S.key, held = f || S.v.length > 0, full = !!(S.lim.trim() && S.dst.trim()); if (!held) fixing = false;
  for (const k of ['t', 'n']) $(k).readOnly = held && !fixing; $('frozen').hidden = !held || fixing; $('fixing').hidden = !fixing;
  $('frw').textContent = S.v.length ? `答えが${S.v.length}人分あるので、議案と補足は変えられないようにしています。` : 'リンクを作ったので、議案と補足は変えられないようにしています。';
  $('lk').hidden = !f || !full; $('lkn').hidden = !f || full; $('mk').hidden = f;
  $('url').value = f && full ? location.href.split('#')[0] + toHash({ t: S.t, n: S.n, d: S.lim, b: S.dst, p: S.key.pub, r: S.key.room }) : '';
  $('sheets').textContent = S.m ? `${S.m}人に配るなら、${Math.ceil(S.m / 2)}枚です。` : '';
}
function drawVotes() {
  drawMotion(); const n = S.v.length, c = CH.map((_, i) => S.v.filter(x => x.c === i).length), o = S.v.filter(x => x.o).length;
  $('cnt').textContent = !n ? 'まだ答えはありません。' : `${n}人分が集まりました。${S.m ? (n > S.m ? `配った${S.m}人より多くなっています。二重に入れていないか確かめてください。` : n < S.m ? `まだの人は${S.m - n}人です。` : '全員分がそろいました。') : ''}${o ? `別の案も考えてほしい人は${o}人です。` : ''}`;
  $('bars').replaceChildren(...(n ? bars(c, n) : []));
  $('vl').replaceChildren(...S.v.map((x, i) => el('li', {}, el('span', { textContent: `${i + 1}. ${CH[x.c]}${x.o ? '（別の案も）' : ''}${x.r ? '：' + x.r : ''}` }), el('button', { type: 'button', className: 'txt', textContent: '取り消す', ariaLabel: `${i + 1}番目の票を取り消す`, onclick: () => { if (!confirm(`${i + 1}番目の票を取り消しますか。`)) return; S.v = S.v.filter(y => y.id !== x.id); save(); drawVotes(); drawFix(); drawSheet(); $('det').querySelector('summary').focus(); } }))));
  $('det').hidden = !n;
}
const bars = (c, n) => c.map((x, i) => el('div', { className: 'bar' }, el('span', { textContent: CH[i] }), el('span', {}, Object.assign(el('i'), { style: `width:${x / n * 100}%` })), el('b', { textContent: x + '人' })));
const plain = t => t.normalize('NFKC').replace(/[\s、。,.]/g, '');
function drawFix() {
  const L = S.v.filter(x => x.r).sort((a, b) => b.c - a.c), P = []; // 反対・迷う・条件つきから先に見る
  const count = () => { const d = L.filter(x => x.k).length; $('fxn').textContent = !L.length ? '' : d === L.length ? `${d}件すべてが済みました。「5. 結果を配る」へ進めます。` : `${L.length}件のうち${d}件が済みました。残り${L.length - d}件。`; };
  $('fx').replaceChildren(...(L.length ? L.map((x, i) => {
    const st = el('p', { className: 'sub', role: 'status' }), ta = el('textarea', { id: 'e-' + x.id, value: x.e, maxLength: 200, style: 'min-height:80px' });
    const ok = el('input', { type: 'checkbox' }), no = el('input', { type: 'checkbox' }), sm = el('span', { className: 'one' }), sum = el('summary', {}, el('b', { textContent: `${i + 1}件目・${CH[x.c]}` }), sm);
    const show = () => { ok.checked = x.k === 1; no.checked = x.k === 2; ok.disabled = !x.e.trim(); st.textContent = x.k === 1 ? '結果に載せます。' : x.k === 2 ? '文は載せず、「載せなかった意見」の件数に入れます。' : 'まだ結果に載りません。'; sm.textContent = x.k === 1 ? '済み：' + x.e.trim() : x.k === 2 ? '済み。載せない' : 'まだ：' + x.r; };
    const upd = () => { show(); count(); save(); drawSheet(); };
    // 済んだら1行に畳み、次の「まだ」を開く。印を外した時は開いたまま
    const mark = k => { x.k = k; upd(); if (!k) return; box.open = false; const nx = [...P.slice(i + 1), ...P.slice(0, i)].find(y => !y.x.k), to = nx || P[i]; if (nx) nx.box.open = true; to.sum.focus({ preventScroll: true }); to.box.scrollIntoView({ block: nx ? 'start' : 'nearest' }); };
    ta.oninput = () => { x.e = ta.value; if (x.k === 1) x.k = 0; upd(); };
    ok.onchange = () => { if (ok.checked && plain(x.e) === plain(x.r) && !confirm('元の文と同じです。このまま載せても、書いた人が分かりませんか。\n分からないと確かめたときだけ、「OK」を押してください。')) { ok.checked = false; ta.focus(); return; } mark(ok.checked ? 1 : 0); }; no.onchange = () => mark(no.checked ? 2 : 0);
    const box = el('details', { className: 'fix' }, sum, el('span', { className: 'sub', textContent: '元の文（配りません）' }), el('blockquote', { textContent: x.r }),
      el('label', { htmlFor: ta.id, textContent: '配る文' }), ta,
      el('button', { type: 'button', className: 'txt', textContent: '元の文を写して直す', onclick: () => { if (ta.value.trim() && !confirm('いまの「配る文」を、元の文に置きかえますか。')) return; ta.value = x.e = x.r; if (x.k === 1) x.k = 0; upd(); ta.focus(); } }),
      el('label', { className: 'chk' }, ok, '書いた人が分からない文だと確かめた'), el('label', { className: 'chk' }, no, '直しても分かるので、載せない'), st);
    show(); P.push({ x, box, sum }); return box;
  }) : [el('p', { textContent: '理由が書かれた票が集まると、ここに並びます。' })]));
  count(); const f = P.find(y => !y.x.k); if (f) f.box.open = true;
}
// 並び順から書いた人を推測できないよう、文の順に並べ替える
const said = f => S.v.filter(x => x.r && x.k === 1 && x.e.trim() && f(x)).map(x => x.e.trim()).sort((a, b) => a.localeCompare(b, 'ja'));
function result() {
  const n = S.v.length, c = CH.map((_, i) => S.v.filter(x => x.c === i).length);
  return { n, c, yes: said(x => x.c === 0), other: said(x => x.c > 0), out: S.v.filter(x => x.r && x.k === 2).length, wait: S.v.filter(x => x.r && !x.k).length, alt: S.v.filter(x => x.o).length };
}
const waitText = r => `まだ載せていない理由：${r.wait}件（言い直しと確認が済んでいません）`;
const fixText = () => !S.old || (S.old.t === S.t && S.old.n === S.n) ? '' : S.old.t !== S.t ? `答えを集め始めた後に、議案の字句を直しました。直す前の議案：${S.old.t}` : '答えを集め始めた後に、補足の字句を直しました。';
const who = n => `答えた人：${n}人${S.m > n ? `（配った人数は${S.m}人。まだ答えていない人は${S.m - n}人）` : ''}`;
const Y = '賛成の理由', N = '条件・迷い・反対の理由', head = () => (demo ? '【見本】' : '') + (S.t.trim() || '（議案がまだ書かれていません）');
function drawSheet() {
  const r = result(), ul = a => el('ul', {}, ...a.map(t => el('li', { textContent: t }))), k = [el('h3', { textContent: head() }), el('p', { className: 'warn', textContent: NOTE }), ...(fixText() ? [el('p', { textContent: fixText() })] : []), el('p', { textContent: who(r.n) })];
  if (r.n && !S.hide) { k.push(...bars(r.c, r.n)); if (r.alt) k.push(el('p', { textContent: `別の案も考えてほしい：${r.alt}人` })); }
  // 理由が多いと2枚になるので、いちばん読んでほしい所を先に置く
  if (S.nx.trim()) k.push(el('h4', { textContent: '次にすること' }), el('p', { id: 'sn', textContent: S.nx.trim() }));
  if (r.yes.length) k.push(el('h4', { textContent: Y }), ul(r.yes)); if (r.other.length) k.push(el('h4', { textContent: N }), ul(r.other));
  if (r.yes.length || r.other.length) k.push(el('p', { className: 'sub', textContent: '書いた人が分からないかを確かめ、必要なものは言い方を直しています。' }));
  if (r.out) k.push(el('p', { textContent: `書いた人が分かるおそれがあり、載せなかった意見：${r.out}件` }));
  if (r.wait) k.push(el('p', { textContent: waitText(r) }));
  $('sheet').replaceChildren(...k); $('few').hidden = !(r.n && !S.hide && (r.n < 5 || r.c.some(x => x === 1 || x === 2)));
}
const text = () => { const r = result(), L = a => a.map(t => '・' + t); return [head(), NOTE, ...(fixText() ? [fixText()] : []), '', who(r.n), ...(r.n && !S.hide ? [...CH.map((x, i) => `${x}：${r.c[i]}人`), ...(r.alt ? [`別の案も考えてほしい：${r.alt}人`] : [])] : []), ...(S.nx.trim() ? ['', '次にすること', S.nx.trim()] : []), ...(r.yes.length ? ['', Y, ...L(r.yes)] : []), ...(r.other.length ? ['', N, ...L(r.other)] : []), ...(r.out ? ['', `書いた人が分かるおそれがあり、載せなかった意見：${r.out}件`] : []), ...(r.wait ? ['', waitText(r)] : [])].join('\n'); };
const waiting = () => { const w = result().wait; return !w || confirm(`まだ確かめていない理由が${w}件あります。文は載らず、「まだ載せていない理由：${w}件」と出ます。このまま進めますか。`); };
function ballots() {
  const note = S.n.trim().split(/\n+/).length > 6 ? S.n.trim().replace(/\n+/g, '　') : S.n.trim();
  const one = () => el('div', { className: 'b' }, el('p', { className: 'fine', textContent: `${demo ? '【見本】' : ''}話し合いの下見票　正式な採決ではありません` }), el('h2', { className: S.t.length > 40 ? 'long' : '', textContent: S.t.trim() }), el('p', { className: note.length > 150 ? 'note long' : 'note', textContent: note, style: 'white-space:pre-line' }),
    el('p', { textContent: 'いまの考えに、ひとつだけ丸をつけてください。' }), el('div', { className: 'o' }, ...CH.map(c => el('span', { textContent: '○ ' + c }))), el('p', { textContent: '□ 別の案も考えてほしい' }),
    el('p', { textContent: '理由（書かなくてもかまいません。名前は書かないでください）' }), el('div', { className: 'l' }), el('div', { className: 'l' }), el('p', { textContent: '理由は、書いた人が分からないかを確かめ、必要なら言い方を直して配ります。', className: 'fine' }),
    el('div', { className: 'd' }, ...[['締切', S.lim], ['返す先', S.dst]].map(([a, b]) => el('span', {}, el('b', { textContent: a }), b.trim() || el('i')))));
  const box = $('ballots'), B = [one(), one()]; box.replaceChildren(...B); box.classList.add('fit');
  // 大きい字から順に試し、票の中に収まる最初の大きさで刷る
  for (const c of ['', 'mid', 'tight', 'tight least']) { for (const b of B) b.className = 'b ' + c; if (B.every(b => b.getBoundingClientRect().bottom - b.lastChild.getBoundingClientRect().bottom >= 14)) break; }
  const small = parseFloat(getComputedStyle(B[0].querySelector('.note')).fontSize) < 12.5; box.classList.remove('fit'); // 9ptは12px。いちばん小さい字になったか
  return !small ? '' : note.length > 150 ? '補足が長いため、字が小さくなります。150字くらいまでに縮めると読みやすくなります。' : note ? '議案や補足が長いため、字が小さくなります。縮めると読みやすくなります。' : '';
}
const print = mode => { document.body.dataset.print = mode; window.print(); };
// 印刷の画面を閉じる合図は機種で時期が違うため、次に触った時に戻す
for (const t of ['input', 'pointerdown', 'keydown']) addEventListener(t, () => { delete document.body.dataset.print; }, true);

function draw() { fixing = false; fields(); drawMotion(); drawVotes(); drawFix(); drawSheet(); $('demo').hidden = !demo; $('demoOn').hidden = demo; $('wipe').disabled = $('bs').disabled = $('bf').disabled = demo; for (const i of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) $(i).textContent = ''; $('codes').value = ''; $('vf').reset(); }
function host() {
  choices($('vc'), 'vc');
  for (const k of TXT) $(k).oninput = () => { S[k] = k === 'm' ? (+$(k).value > 0 ? Math.min(200, Math.floor(+$(k).value)) : '') : $(k).value; save(); if (k === 'm') drawVotes(); else if (k !== 'nx') drawMotion(); drawSheet(); };
  $('m').onchange = () => { $('m').value = S.m; };
  $('hide').onchange = () => { S.hide = $('hide').checked; save(); drawSheet(); };
  $('demoOn').onclick = () => { demo = true; S = sample(); draw(); $('demoOff').focus(); };
  $('demoOff').onclick = () => { demo = false; S = real; draw(); $('demoOn').focus(); };
  const need = i => { if (S.t.trim()) return true; say(i, '先に「1. 議案を書く」に、議案を入れてください。'); $('t').focus(); return false; };
  $('pb').onclick = () => { if (!need('m2')) return; const small = ballots(), m = [small, !S.lim.trim() || !S.dst.trim() ? '締切か返す先が空です。票の空いた所に手で書くか、「1. 議案を書く」に入れて刷り直してください。' : ''].join(''); say('m2', m); if (small && !confirm(small + 'このまま印刷しますか。')) return; print('ballot'); };
  $('mk').onclick = async () => {
    if (!need('m2')) return; if (demo) return say('m2', '見本では、リンクは作れません。見本を閉じてから使ってください。');
    for (const [k, t] of [['lim', '締切'], ['dst', '返す先']]) if (!S[k].trim()) { say('m2', `先に「1. 議案を書く」に、${t}を入れてください。`); $(k).focus(); return; }
    if (!crypto.subtle) return say('m2', 'このブラウザでは、リンクで集める方法を使えません。紙の票を使ってください。');
    const at = S, k = await newKeys(); if (S !== at) return; S.key = { ...k, room: id() }; save(); drawMotion(); say('m2', 'リンクができました。コピーして配ってください。');
  };
  $('typo').onclick = () => { fixing = true; if (!S.old) S.old = { t: S.t, n: S.n }; save(); drawMotion(); say('m1', ''); $('t').focus(); };
  $('fixed').onclick = () => { if (!S.t.trim()) { say('m1', '議案を入れてください。'); $('t').focus(); return; } fixing = false; drawMotion(); drawSheet(); say('m1', '議案と補足を、また変えられないようにしました。'); $('typo').focus(); };
  $('anew').onclick = () => {
    if (!confirm(`集まった答え${S.v.length}人分と、「次にすること」を消します。前に配ったリンクの答えも読めなくなります。元には戻せません。新しく始めますか。`)) return;
    Object.assign(S, { v: [], key: null, old: null, nx: '', hide: false }); save(); draw(); say('m1', '前の答えを消しました。議案を書き直せます。'); $('t').focus();
  };
  $('cu').onclick = async () => say('m2', await copy($('url').value, $('url')) ? 'リンクをコピーしました。' : 'リンクを長押しして、コピーしてください。');
  $('vf').onsubmit = e => {
    e.preventDefault(); const c = picked('vc'); if (c < 0) { say('m3', '4つの中から、票の答えを選んでください。'); $('vc').querySelector('input').focus(); return; }
    if (!need('m3')) return;
    if (S.v.length >= LIMIT.people) return say('m3', `${LIMIT.people}人分までです。`);
    S.v.push({ id: id(6), c, r: $('vr').value.trim(), o: +$('vo').checked, h: '', e: '', k: 0 }); save(); $('vf').reset(); drawVotes(); drawFix(); drawSheet(); say('m3', `「${CH[c]}」を足しました。いま${S.v.length}人分です。`); $('vc').querySelector('input').focus();
  };
  $('rd').onclick = async () => {
    if (demo) return say('m4', '見本では、回答コードは読めません。'); if (!S.key) return say('m4', '先に「2. 配る」で、案内のリンクを作ってください。');
    const L = findCodes($('codes').value), lost = countCut($('codes').value), lostText = lost ? `途中で切れたコードが${lost}件あります。送った人に、もう一度送ってもらってください。` : '';
    if (!L.length) return say('m4', lostText || '回答コードが見つかりません。「NR1.」から最後の「.」まで貼れているか確かめてください。');
    $('rd').disabled = true; const at = S; let add = 0, dup = 0, bad = 0, full = 0;
    for (const code of L) { const h = code.slice(-25); if (at.v.some(x => x.h === h)) { dup++; continue; } if (at.v.length >= LIMIT.people) { full++; continue; }
      try { const o = await open(at.key.prv, at.key.room, code); if (!Number.isInteger(o?.c) || !CH[o.c]) throw 0; at.v.push({ id: id(6), c: o.c, r: cut(o.r, 100).trim(), o: +!!o.o, h, e: '', k: 0 }); add++; } catch { bad++; } }
    $('rd').disabled = false; if (S !== at) { try { localStorage.setItem(KEY, JSON.stringify(at)); } catch { } return; }
    save(); if (!bad && !full && !lost) $('codes').value = ''; drawVotes(); drawFix(); drawSheet();
    say('m4', [add && `${add}人分を足しました。`, dup && `${dup}件は、前に足したものと同じでした。`, bad && `${bad}件は読めませんでした。別の集まりの回答か、文字が欠けています。`, lostText, full && `${LIMIT.people}人を超えた${full}件は足していません。`].filter(Boolean).join(''));
  };
  $('pr').onclick = () => { if (waiting()) print('result'); };
  $('cr').onclick = async () => { if (waiting()) say('m5', await copy(text()) ? '結果の文をコピーしました。' : 'コピーできませんでした。上の結果を選んでコピーしてください。'); };
  $('bs').onclick = async () => { try { say('m6', '控えを作っています。'); const u = URL.createObjectURL(new Blob([await lock(S, $('pw').value)], { type: 'application/json' })); el('a', { href: u, download: '下見票の控え.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); say('m6', '控えを保存しました。'); } catch (e) { say('m6', e.message); } };
  $('bf').onchange = async () => { const f = $('bf').files[0]; if (!f) return; try { if (f.size > 2e6) throw Error('控えファイルではありません'); const d = clean(await unlock(await f.text(), $('pw').value)); if ((S.t || S.v.length) && !confirm('いまの記入を、控えの内容に置きかえますか。')) return; S = real = d; save(); draw(); say('m6', '控えから戻しました。'); } catch (e) { say('m6', e.message); } finally { $('bf').value = ''; } };
  $('wipe').onclick = () => { if (!confirm('議案、集まった答え、リンクの鍵をすべて消しますか。元には戻せません。')) return; try { localStorage.removeItem(KEY); } catch { } S = real = blank(); $('pw').value = ''; draw(); say('m7', 'この端末から、すべて消しました。'); };
  // 別のタブで変わったら、古い内容で上書きしないよう読み直す
  addEventListener('storage', e => { if (e.key !== KEY && e.key !== null) return; try { real = clean(JSON.parse(localStorage.getItem(KEY))); } catch { real = blank(); } if (!demo) { S = real; draw(); } });
  draw();
}
const guest = () => /[#&]j=/.test(location.hash), mode = guest();
addEventListener('hashchange', () => { if (mode || guest()) location.reload(); }); // 手順への移動では読み直さない
mode ? answer() : host();
