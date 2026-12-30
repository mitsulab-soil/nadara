import { $, el, today, isDate, jpDate, toast, store, download, copy, ask, readFile, str, say, contacts } from './parts.js';

// blank: 空いているときの声かけ。ng ではなく、書き方の例で返す
const F = [
  { k: 'theme', t: '何についての紙ですか', type: 'text', hint: '例: 閉店後の片づけの分担', blank: '題があると、受け取った人が何の話か分かります。' },
  { k: 'from', t: '書く人の役割', type: 'text', pair: 1, hint: '名前ではなく役割で。例: 店長', blank: 'だれが決めるのかを、役割で書いてください。' },
  { k: 'to', t: '渡す相手', type: 'text', pair: 1, hint: '影響を受ける人。例: 店の全員', blank: '影響を受ける人に届いているか、ここで確かめられます。' },
  { k: 'why', t: '目的', h: 'この紙の中身', hint: '何に困っていて、どうなるとよいのか。', blank: '「何に困っているか」だけでも書いてみてください。' },
  { k: 'can', t: '変えられること', hint: '意見しだいで、本当に変わるところ。', blank: 'もし無いなら「ありません」と書きます。無いのに意見を聞くと、相手はがっかりします。' },
  { k: 'cannot', t: '変えられないこと', hint: '理由も一緒に。あとから言うより、先に言うほうが伝わります。', blank: '予算、期限、法律、約束。動かせないものはありませんか。無ければ「ありません」と書いてください。' },
  { k: 'open', t: 'まだ決まっていないこと', hint: '分からないことを、分からないと書く欄です。', blank: '迷っていることを1つ書くと、相手も話しやすくなります。無ければ「ありません」と書いてください。' },
  { k: 'use', t: '評価に使うこと', h: '評価との関係', hint: '人の評価や、役割決めの材料にするもの。無ければ「何にも使いません」。', blank: '使わないなら「何にも使いません」と書いてください。書いていないと、相手は使われると思うかもしれません。' },
  { k: 'nouse', t: '評価に使わないこと', hint: '例: 出た意見の中身、発言した回数、欠席したこと', blank: '「出た意見は評価に使いません」と書けるなら、書いておくと安心です。' },
  { k: 'where', t: '意見を出す所', h: '返事の約束', type: 'text', hint: '例: 休憩室の箱、まとめ役への連絡', blank: '期日があるので、どこへ出せばよいかも書いてください。', opt: 1 },
  { k: 'until', t: '意見を受け取る期日', type: 'date', pair: 2, hint: '決めなくてもかまいません。', opt: 1 },
  { k: 'reply', t: '返事をする期日', type: 'date', pair: 2, hint: 'この日までに返します。', blank: '受け取った意見に、いつ返事をするかを決めてください。' },
  { k: 'how', t: '返事のしかた', type: 'text', hint: '例: 休憩室に貼り出し、朝礼でも話す', blank: '採らなかった意見にも理由を返すと、次も書いてもらえます。' },
];
const P = [['stop', '影響を受ける人が「止めたい」と言ったら、いったん止めて話し合います。'], ['same', '結果は、影響を受ける人にも同じものを渡します。']];
// あいまいな言葉と、言い換えの手がかり
const V = [
// 「検討した結果」のような、もう済んだことは拾わない
  [/(?:前向きに)?検討(?:する|中|予定|の上|したい|(?:し|いたし|致し|させて(?:いただき|頂き)?|を進め|を重ね)(?!た|まし(?!ょ))(?:て(?:い|おり|いき|まいり)ます|ます|る)?)/g, 'いつまでに、だれが決めるのかを足せませんか。'],
  [/善処(?!し(?:た|まし(?!ょ)))(?:する|(?:し|いたし|致し)ます)?|前向きに(?!検討|(?:考え|対応し|取り組み|取り組ん)(?:た(?!い)|だ|まし(?!ょ)))(?:(?:考え|対応し|取り組み)ます|考えて(?:い|いき|まいり)ます|考える|対応する|取り組む)?|(?:相談|協議|話し合い)の(?:うえ|上(?![限手位]))(?![^。\n]{0,12}た(?!い))|調整(?:する|中|予定|の上|したい|(?:し|いたし|致し|させて(?:いただき|頂き)?|を進め)(?!た|まし(?!ょ))(?:て(?:い|おり|いき|まいり)ます|ます|る)?)|考えて(?:(?:いき|行き|まいり|参り|おき|み)ます|(?:いき|行き)たい|(?:いく|行く)(?!つ))/g, 'だれが、いつまでに、何を決めるのかを書けませんか。'],
  [/適宜|随時|必要に応じて|状況に応じて|状況を見て|様子を見(?:て|ながら)|臨機応変(?:に|な)?|場合によって(?:は)?|状況(?:次第|しだい)(?:で)?|順次(?!第)/g, 'どんなときに、を1つ書けませんか。'],
  [/適切(?:に|な)|適正(?:に|な)|柔軟(?:に|な)|しっかり|きちんと|総合的(?:に|な)/g, '何をすれば、そう言えるのかを書けませんか。'],
// 「合意できれば」のような、条件の文は拾わない
  [/(?<=^|[、。・,\s「（(]|は)(?:できれば|出来れば)|なるべく|できるだけ|できる限り|可能な限り|極力|努力(?:する|します)|努め(?:る|ます)/gm, 'ここまでは約束できる、という線を書けませんか。'],
  [/なるはや|早めに|早急に|速やかに|すみやかに|近いうちに|近日中|そのうち|いずれ|後日|のちほど|後ほど|追って|おいおい|追い追い/g, '日付にできませんか。'],
  [/基本的に|原則(?:として)?/g, '例外があるなら、それも書いておくと親切です。'],
  [/ある程度|一定の|多少(?:の|は)|若干/g, '数や範囲で書けませんか。'],
  [/(?:^|[^平均対同高優上初中劣何])(等)(?![級しく分身圧号々])/gm, 'ほかに何があるかを、書き出せませんか。'],
];
const vague = s => { const r = []; for (const [re, tip] of V) for (const m of s.matchAll(re)) { const w = m[1] || m[0]; if (!r.some(x => x.w === w)) r.push({ w, i: m.index + m[0].length - w.length, tip }); } return r.sort((a, b) => a.i - b.i); };
const empty = () => Object.fromEntries([...F.map(f => [f.k, '']), ...P.map(p => [p[0], false])]);
const clean = o => { const r = empty(); for (const f of F) r[f.k] = f.type === 'date' ? (isDate(o?.[f.k]) ? o[f.k] : '') : str(o?.[f.k]); for (const [k] of P) r[k] = o?.[k] === true; return r; };
const written = o => F.some(f => o[f.k].trim()) || P.some(p => o[p[0]]);
const SAMPLE = { theme: '閉店後の片づけの分担を見直します', from: '店長', to: '店で働く全員',
  why: '片づけがいつも同じ人に寄っています。その人が休んだ日は、閉店が30分遅れました。だれが休んでも、同じ時間に帰れるようにしたいです。',
  can: '・だれが、どの日にやるか\n・片づけの順番\n・やめてもよい作業', cannot: '・閉店は21時（建物の決まり）\n・レジ締めは2人で行う（お金の間違いを防ぐため）',
  open: '・交代制にするか、曜日で決めるか\n・新しい道具を買うか。予算は2万円まで', use: '何にも使いません。', nouse: '・出た意見の中身\n・片づけに入れない日があること\n・意見を出さなかったこと',
  where: '休憩室の箱に入れるか、店長に話す', until: '2027-02-12', reply: '2027-02-19', how: '休憩室に貼り出します。採らなかった意見にも、理由を書きます。', stop: true, same: true };

let data = empty(), blankPrint = false;
const touched = new Set(), db = store('nadara-sakini-1', v => { let o = null; try { o = JSON.parse(v); } catch {} fill(clean(o)); });

function issues() {
  const r = [];
  for (const f of F) {
    const v = data[f.k].trim();
    if (!v) { if (!f.opt || f.k === 'where' && data.until) r.push({ f, blank: true, msg: f.blank }); continue; }
    if (f.type !== 'date') for (const x of vague(data[f.k])) r.push({ f, ...x, msg: x.tip });
    const c = f.type === 'date' ? [] : contacts(v); if (c.length) r.push({ f, msg: `${c.join('、')}が入っているようです。役割で書くと、だれに渡しても困りません。` });
  }
  return [...r, ...dates()];
}
// 返事の期日の前後。紙に出す前にも、もう一度確かめる
function dates() {
  const r = [], re = F.find(f => f.k === 'reply');
  if (data.reply && data.until && data.reply < data.until) r.push({ f: re, msg: '返事の期日が、意見を受け取る期日より前になっています。' });
  else if (data.reply && data.reply < today()) r.push({ f: re, msg: '返事の期日が、過ぎた日付になっています。' });
  return r;
}
function go(x) { const i = $('#f-' + x.f.k); i.focus(); if (x.w) i.setSelectionRange(x.i, x.i + x.w.length); i.scrollIntoView({ block: 'center' }); }

function form() {
  const out = []; let pair;
  for (const f of F) {
    const id = 'f-' + f.k, input = f.type ? el('input', { type: f.type, id, max: f.type === 'date' ? '2100-12-31' : null }) : el('textarea', { id, rows: 3 });
    input.setAttribute('aria-describedby', `h-${f.k} n-${f.k}`);
    input.addEventListener('input', () => { data[f.k] = input.value; changed(); });
    input.addEventListener('blur', () => { touched.add(f.k); notes(); });
    const box = el('div', {}, el('label', { htmlFor: id }, f.t), el('p', { class: 'hint', id: 'h-' + f.k, hidden: !f.hint }, f.hint || ''), input, el('ul', { class: 'notes', id: 'n-' + f.k }));
    if (f.h) out.push(el('h2', {}, f.h));
    if (f.pair) { if (pair?.n !== f.pair) { pair = { n: f.pair, e: el('div', { class: 'pair' }) }; out.push(pair.e); } pair.e.append(box); } else out.push(box);
  }
  out.push(el('fieldset', {}, el('legend', {}, '守れる約束に印を付ける', el('span', { class: 'opt' }, '紙に載ります')), P.map(([k, t]) => el('label', { class: 'check' }, el('input', { type: 'checkbox', id: 'f-' + k, onchange: e => { data[k] = e.target.checked; changed(); } }), el('span', {}, t)))));
  $('#form').append(...out); $('#form').addEventListener('submit', e => e.preventDefault());
}
function notes() {
  const all = issues();
  for (const f of F) {
    const mine = all.filter(x => x.f === f && (!x.blank || touched.has(f.k))), ul = $('#n-' + f.k), sig = JSON.stringify(mine.map(x => [x.w, x.i, x.msg]));
    if (ul.dataset.sig === sig) continue; ul.dataset.sig = sig;
    ul.replaceChildren(...mine.map(x => el('li', {}, x.w && el('button', { type: 'button', class: 'txt', 'aria-label': `「${x.w}」の場所を選ぶ`, onclick: () => go(x) }, `「${x.w}」`), x.w ? ' ' : '', x.msg)));
  }
  const b = all.filter(x => x.blank).length, n = all.length - b;
  $('#count').textContent = !all.length ? '空いている欄も、あいまいな言葉も見つかりませんでした。最後に、受け取る人の気持ちで一度読んでください。' : [b && `空いている欄が${b}つ`, n && `確かめたいところが${n}つ`].filter(Boolean).join('、') + 'あります。このまま渡すこともできます。';
  $('#review').disabled = !all.length; if (!all.length) $('#list').hidden = true;
  $('#list').replaceChildren(...all.map(x => el('li', {}, el('button', { type: 'button', class: 'txt', onclick: () => go(x) }, x.f.t), ` ${x.w ? `「${x.w}」` : ''}${x.msg}`)));
}
function paper(o, { sample, blank } = {}) {
  const T = k => F.find(f => f.k === k).t, val = k => (F.find(f => f.k === k).type === 'date' ? jpDate(o[k]) : o[k].trim());
  const v = k => el('p', { class: 'v' + (val(k) ? '' : ' none') }, val(k) || (blank ? '' : 'まだ書いていません')), b = k => el('div', {}, el('h3', {}, T(k)), v(k));
  const pr = P.filter(p => blank || o[p[0]]);
  return [sample && el('p', { class: 'mark' }, '見本'), blank && el('p', { class: 'kind' }, '先に書く1枚'), blank && el('h3', {}, T('theme')), el('p', { class: 't' }, val('theme') || (blank ? '' : '（題はまだありません）')),
    el('p', { class: 'meta' }, el('span', {}, '書いた役割: ' + (val('from') || (blank ? '' : '未記入'))), el('span', {}, '渡す相手: ' + (val('to') || (blank ? '' : '未記入')))),
    el('div', { class: 'b' }, b('why')), el('div', { class: 'b duo' }, b('can'), b('cannot')), el('div', { class: 'b' }, b('open')), el('div', { class: 'b duo' }, b('use'), b('nouse')),
    el('div', { class: 'b' }, el('h3', {}, '返事の約束'), (val('where') || blank) && el('p', {}, '意見を出す所: ' + val('where')), (val('until') || blank) && el('p', {}, '意見の受け取り: ' + (blank ? '　　　年　　月　　日まで' : val('until') + 'まで')), el('p', {}, '返事をする日: ' + (blank ? '　　　年　　月　　日まで' : val('reply') ? val('reply') + 'まで' : 'まだ決めていません')), (val('how') || blank) && el('p', { class: 'v' }, '返事のしかた: ' + val('how'))),
    pr.length > 0 && el('div', { class: 'b' }, el('h3', {}, '約束'), blank ? pr.map(p => el('p', {}, '□ ' + p[1])) : el('ul', {}, pr.map(p => el('li', {}, p[1]))))].filter(Boolean);
}
// A4の中身は幅178mm・高さ265mm。入るまで文字を小さくし、8.5ptでも入らなければ知らせる
function fit(o, opt = {}) {
  const m = el('div', { class: 'paper measure' + (opt.blank ? ' blank' : '') }, paper(o, opt)), c = el('div', { class: 'clip', 'aria-hidden': 'true' }, m); document.body.append(c);
  const max = 262 * 96 / 25.4; let s = 11.5, ok, h; for (; ; s -= .5) { m.style.fontSize = s + 'pt'; h = m.getBoundingClientRect().height; ok = h <= max; if (ok || s <= 8.5) break; }
  c.remove(); return { s, ok, n: Math.ceil(h / max) };
}
function draw() {
  const p = $('#paper'), o = blankPrint ? empty() : data, r = fit(o, { blank: blankPrint });
  p.classList.toggle('blank', blankPrint); p.style.setProperty('--pfs', r.s + 'pt'); p.replaceChildren(...paper(o, { blank: blankPrint }));
  $('#fit').textContent = r.ok ? '印刷すると、A4の紙1枚に収まります。' : 'いまの長さだと、A4の紙1枚に収まりません。大事なところを残して短くすると、読んでもらいやすくなります。'; $('#fit').classList.toggle('warn', !r.ok);
}
function changed() { db.write(data); blankPrint = false; draw(); notes(); }
function fill(o) { data = o; touched.clear(); for (const f of F) $('#f-' + f.k).value = o[f.k]; for (const [k] of P) $('#f-' + k).checked = o[k]; blankPrint = false; draw(); notes(); }
function text() {
  const d = k => jpDate(data[k]), v = k => data[k].trim() || 'まだ書いていません', L = ['先に書く1枚', data.theme.trim() || '（題はまだありません）', '', '書いた役割: ' + v('from'), '渡す相手: ' + v('to')];
  for (const k of ['why', 'can', 'cannot', 'open', 'use', 'nouse']) L.push('', '■ ' + F.find(f => f.k === k).t, v(k));
  L.push('', '■ 返事の約束', ...(data.where.trim() ? ['意見を出す所: ' + data.where.trim()] : []), ...(data.until ? ['意見の受け取り: ' + d('until') + 'まで'] : []), '返事をする日: ' + (data.reply ? d('reply') + 'まで' : 'まだ決めていません'), '返事のしかた: ' + v('how'));
  const p = P.filter(p => data[p[0]]); if (p.length) L.push('', '■ 約束', ...p.map(p => '・' + p[1]));
  return L.join('\n') + '\n';
}

form(); fill(clean(db.read())); document.fonts?.ready.then(draw);
$('#sample').onclick = () => ask('見本', [say('架空のお店の記入例です。あなたの記入には入りません。'), el('div', { class: 'paper' }, paper(SAMPLE, { sample: true }))], [['見本を閉じる', true, 'go']]);
$('#review').onclick = () => { $('#list').hidden = false; for (const f of F) touched.add(f.k); notes(); $('#list button')?.focus(); };
// 期日が合わないとき、A4に収まらないときだけ、出す前に確かめる。戻るときは直す欄へ移る
async function datesOk(verb) {
  const [x] = dates(); if (!x) return true;
  if (await ask('返事の期日を確かめてください', say(x.msg + `いまの期日は、${jpDate(data.reply)}です。`), [['戻って直す', null], [`このまま${verb}`, true]])) return true;
  go(x); return false;
}
async function fitOk() {
  const r = fit(data); if (r.ok) return true; const n = r.n > 2 ? `${r.n}枚ほど` : '2枚';
  if (await ask('A4の紙1枚に収まりません', say(`${n}で印刷しますか。短くすると、読んでもらいやすくなります。`), [['戻って短くする', null], [`${n}で印刷する`, true]])) return true;
  go({ f: F.filter(f => !f.type).reduce((a, b) => data[b.k].length > data[a.k].length ? b : a) }); return false;
}
$('#print').onclick = async () => { if (await datesOk('印刷する') && await fitOk()) { blankPrint = false; draw(); print(); } };
$('#blank').onclick = () => { blankPrint = true; draw(); print(); };
addEventListener('afterprint', () => { if (blankPrint) { blankPrint = false; draw(); } });
$('#copy').onclick = async () => { if (await datesOk('コピーする')) await copy(text()); };
$('#save').onclick = () => { download(`先に書く1枚_${today()}.json`, JSON.stringify({ kind: 'nadara-sakini', v: 1, data }, null, 2), 'application/json'); toast('控えを保存しました。'); };
$('#load').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  let o; try { o = await readFile(e.target); if (!o) return; if (o.kind !== 'nadara-sakini' || !o.data) throw 0; } catch { return void ask('読み込めませんでした', say('「先に書く1枚」で保存した控えのファイルを選んでください。いまの記入は、そのまま残っています。'), [['閉じる', true]]); }
  if (written(data) && !await ask('控えを読み込みますか', say('いま書いてある内容は、控えの内容に置きかわります。'), [['読み込む', true, 'go'], ['やめる', null]])) return;
  fill(clean(o.data)); db.write(data); toast('控えを読み込みました。');
};
$('#clear').onclick = async () => { if (await ask('すべて消しますか', say('この端末に残っている記入を消します。元には戻せません。'), [['すべて消す', true, 'danger'], ['やめる', null]])) { fill(empty()); db.clear(); $('#list').hidden = true; toast('すべて消しました。'); } };
// 動いた印。遅れて動いたときは、開き方の知らせを消す
document.documentElement.dataset.ready = '1'; $('#noapp').hidden = true;
