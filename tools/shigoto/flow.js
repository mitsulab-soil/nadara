// 仕事さがし・AIの線引きに共通の流れ。集める人が設定 → 書く人が端末内で暗号化 → 集める人が取り込む。外部への通信はしない。
import { newKeys, seal, open, findCodes, lock, unlock, toHash, fromHash, id, LIMIT } from '../kit.js';

export const h = (tag, props, ...kids) => {
  const e = document.createElement(tag), late = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked') late[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); Object.assign(e, late); return e;
};
const cut = /[\u0000-\u0009\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g;
export const clip = (s, n) => [...(typeof s === 'string' ? s : '').replace(/\r\n?/g, '\n').replace(cut, '')].slice(0, n).join('').trim();
export const num = (v, a, b) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= a && n <= b ? n : null; };
export const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${+m[1]}年${+m[2]}月${+m[3]}日` : ''; };
export const today = () => { const d = new Date(); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; };
let seq = 0, timer;
export const uid = () => 'f' + ++seq;
export const say = t => { const e = document.getElementById('live'); e.textContent = ''; clearTimeout(timer); requestAnimationFrame(() => { e.textContent = t; }); timer = setTimeout(() => { e.textContent = ''; }, 5000); };

// 人名らしい語の目安。止めずに、書き換えを促すだけ
const NAMES = /佐藤|鈴木|高橋|田中|伊藤|渡辺|渡邊|山本|中村|小林|加藤|吉田|山田|佐々木|山口|松本|井上|木村|斎藤|斉藤|清水|山崎|阿部|池田|橋本|山下|石川|中島|前田|藤田|後藤|小川|岡田|長谷川|村上|近藤|石井|坂本|遠藤|青木|藤井|西村|福田|太田|三浦|藤原|松田|岡本|中川|中野|原田|小野|田村|竹内|金子|和田|中山|石田|上田|森田/;
const PLAIN = /(お客|お得意|お取引先|取引先|皆|みな|みんな|奥|お母|お父|母|父|お子|子ども|子供|お医者|業者|職人|大家|店員|会員|利用者|患者|保護者|各|神|王|同|仕|模|多)(さん|さま|様|ちゃん)/g;
export const nameHit = t => {
  const s = (t || '').normalize('NFKC'), a = NAMES.exec(s); if (a) return a[0];
  const b = /[一-龥々ァ-ヶーA-Za-zぁ-ん]{1,4}(さん|くん|ちゃん|さま|様|氏)(?![一-龥ぁ-ん]{0,1}ん)/.exec(s.replace(PLAIN, '＿')); if (b && !/(たくさん|いくさん|氏名)/.test(b[0] + s.slice(b.index + b[0].length, b.index + b[0].length + 1))) return b[0];
  const c = /[\w.+-]+@[\w-]+\.\w+|0\d{1,4}-?\d{1,4}-?\d{3,4}/.exec(s); return c ? c[0] : '';
};

// 入力の誤りは、その欄のすぐ下に出す。直し始めたら消す
const faultBox = i => h('p', { class: 'ferr', id: i + 'e' });
export function fault(i, text) {
  const e = document.getElementById(i), p = document.getElementById(i + 'e'); if (!e || !p) return null;
  const ids = (e.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== p.id); if (text) ids.unshift(p.id);
  p.textContent = text || ''; ids.length ? e.setAttribute('aria-describedby', ids.join(' ')) : e.removeAttribute('aria-describedby'); text ? e.setAttribute('aria-invalid', 'true') : e.removeAttribute('aria-invalid'); return e;
}
const unfault = i => { if (document.getElementById(i + 'e')?.textContent) fault(i, ''); };
const unfaultAll = () => { for (const p of document.querySelectorAll('.ferr:not(:empty)')) fault(p.id.slice(0, -1), ''); };
const goFault = i => { const e = document.getElementById(i), f = e?.matches('fieldset') ? e.querySelector('input') : e; if (!f) return; f.focus({ preventScroll: true }); (e.matches('fieldset') ? e : document.getElementById(i + 'e')).scrollIntoView({ block: 'center' }); };

// 見出し・説明・入力・注意を、読み上げでもつながる形で作る
export function field(o) {
  const i = o.id || uid(), hint = o.hint && h('p', { class: 'hint', id: i + 'h' }, o.hint), soft = o.names && h('p', { class: 'soft', id: i + 's', 'aria-live': 'polite' });
  const check = v => { if (soft) { const n = nameHit(v), t = n ? `「${n}」は、人の名前や連絡先かもしれません。だれのことか分からない言葉に直してください。` : ''; if (soft.textContent !== t) soft.textContent = t; } };
  const p = { id: i, name: i, maxlength: o.max, autocomplete: 'off', placeholder: o.ph, 'aria-describedby': [hint && i + 'h', soft && i + 's'].filter(Boolean).join(' ') || null, required: o.req, value: o.value ?? '', oninput: e => { unfault(i); check(e.target.value); o.on?.(e.target.value, e.target); } };
  const el = o.opts ? h('select', p, o.opts.map(([v, t]) => h('option', { value: v }, t))) : o.rows ? h('textarea', { ...p, rows: o.rows }) : h('input', { ...p, type: o.type || 'text', min: o.min, max: o.type === 'number' ? o.top : null, inputmode: o.type === 'number' ? 'numeric' : null });
  if (o.maxDate) el.max = o.maxDate; check(o.value);
  return h('div', null, h('label', { for: i }, o.label, o.req && h('span', { class: 'hint' }, '（必要）')), hint, o.unit ? h('div', { class: 'unit' }, el, h('span', null, o.unit)) : el, faultBox(i), soft);
}
export const radios = (label, opts, value, on, hint, i) => { const n = uid(); return h('fieldset', { id: i, role: 'radiogroup' }, h('legend', null, label), hint && h('p', { class: 'hint' }, hint), i && faultBox(i), opts.map(([v, t]) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: n, value: v, checked: v === value, onchange: () => { if (i) unfault(i); on(v); } }), t))); };
export const btn = (t, on, c) => h('button', { type: 'button', class: c, onclick: on }, t);
export const sec = (t, ...k) => h('section', null, h('h2', null, t), k);

export async function copy(text, box) {
  try { await navigator.clipboard.writeText(text); say('コピーしました'); return; } catch { }
  box.focus(); box.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { }
  say(ok ? 'コピーしました' : '自動でコピーできませんでした。選ばれている文字を、手でコピーしてください。');
}
export function save(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
// 表計算ソフトで式として動く文字は、文字として渡す
export const csv = rows => '\ufeff' + rows.map(r => r.map(v => { let s = String(v ?? ''); if (/^[\s]*[=+\-@＝＋－＠]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(',')).join('\r\n') + '\r\n';
export const print = which => { document.body.dataset.print = which; window.print(); delete document.body.dataset.print; };

// 欄の誤りがすべて直ったら、ボタンの上の文も消す
const settled = err => requestAnimationFrame(() => { if (!document.querySelector('.ferr:not(:empty)')) err.textContent = ''; });
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { say('この端末には保存できませんでした。画面を閉じると消えます。'); return false; } },
  wipe(prefix) { try { for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k); } catch { } },
};
const FEW = 5;
const few = (n, who) => h('div', { class: 'note strong few' }, h('h3', null, `${n}人では、だれが書いたか、ほぼ分かります`), h('p', null, who === 'write' ? '書かれた内容や言い回しから、集める人に推測されます。知られて困ることは、ここに書かないでください。' : '5人に満たない集まりでは、無記名とは言えません。このことを先に伝え、書きたくない人には書かなくてよいと伝えてください。'));

// 貼られた文章から回答コードを1つずつ取り出す。途中で切れたコードが、次のコードを巻き込まないように分ける
export const split = t => (t || '').replace(/[\s\u200b\ufeff>]+/g, '').split(/(?=NR1\.[\w-])/).filter(x => x.startsWith('NR1.')).map(x => findCodes(x)[0] || null);
export async function ingest(tool, st, text) {
  const r = { total: 0, added: 0, updated: 0, dup: 0, bad: [] };
  for (const code of split(text)) {
    const n = ++r.total;
    try {
      if (!code) throw Error('途中で切れています。最後の「.」まで、もう一度コピーしてもらってください');
      const o = await open(st.keys.prv, st.room, code);
      if (!o || o.t !== tool.key || !/^[\w-]{8,40}$/.test(o.a)) throw Error('この道具の回答ではありません');
      const rev = num(o.r, 1, 1e6), body = tool.clean(o, st); if (!rev || !body) throw Error('中身を読み取れませんでした');
      const k = 'a' + o.a, old = st.seen[k];
      if (old >= rev) { r.dup++; continue; }
      if (!old && Object.keys(st.seen).length >= LIMIT.people) throw Error(`${LIMIT.people}人分を超えるため、取り込めません`);
      tool.add(st, k, body); st.seen[k] = rev; old ? r.updated++ : r.added++;
    } catch (e) { r.bad.push({ n, why: /[ぁ-ん]/.test(e.message) ? e.message : '文字が欠けているか、変わっています' }); }
  }
  return r;
}

export function run(tool) {
  const app = document.getElementById('app'), pre = `nadara-${tool.key}-`, home = location.href.split('#')[0];
  document.body.append(h('div', { id: 'live', role: 'status', 'aria-live': 'polite' }));
  addEventListener('hashchange', () => location.reload());
  if (!globalThis.crypto?.subtle) { app.append(h('h1', null, tool.name), h('p', { class: 'warn' }, 'このブラウザでは、回答を暗号化できません。「https」で始まるページを、新しいブラウザで開いてください。')); return; }
  if (/[#&]j=/.test(location.hash)) return writer();
  document.body.classList.add('host'); host(location.hash === '#mihon');

  function writer() {
    const inv = fromHash(location.hash), s = inv?.s, n = num(s?.n, 1, LIMIT.people);
    const wrong = inv?.t && inv.t !== tool.key;
    if (wrong || !s || !n || !/^[\w-]{80,100}$/.test(inv.p) || !/^[\w-]{8,40}$/.test(inv.r) || !tool.readSet(s)) { app.append(h('h1', null, 'リンクを開けませんでした'), h('p', null, wrong ? '別の道具の案内リンクです。' : '案内リンクが途中で切れているか、文字が変わっています。'), h('p', null, '集める人に、もう一度リンクを送ってもらってください。')); return; }
    const key = pre + 'w-' + inv.r, fresh = () => ({ a: id(), r: 0, ans: tool.blank(s), code: '', ack: false });
    let w = store.get(key); if (!w?.a || !tool.okDraft(w.ans, s)) w = fresh();
    const T = (v, m = 200) => clip(v, m), about = [['目的', s.why], ['変えられること', s.can], ['まだ決まっていないこと', s.open]].filter(x => T(x[1]));
    const err = h('p', { class: 'err', role: 'alert' }), done = h('div', { id: 'done' }), ack = h('input', { type: 'checkbox', id: 'ack', checked: w.ack, onchange: e => { unfault('ack'); w.ack = e.target.checked; store.set(key, w); settle(); } });
    const settle = () => settled(err);
    // 書き直したら、前に作ったコードは古くなるので消す
    const keep = () => { if (w.code) { w.code = ''; done.replaceChildren(); say('内容が変わりました。回答コードを作り直してください。'); } store.set(key, w); settle(); };
    const wipe = () => { if (!confirm('この端末に残っている、あなたの記入をすべて消します。元に戻せません。')) return; store.wipe(pre + 'w-'); w = fresh(); draw(); scrollTo(0, 0); say('消しました'); };
    const showCode = () => {
      const box = h('textarea', { class: 'code', readonly: true, id: 'code', 'aria-describedby': 'codeh' }); box.value = w.code;
      done.replaceChildren(sec('回答コードができました', h('p', { id: 'codeh' }, 'まだ送られていません。コピーして、集める人へ送ってください。'), T(s.how) && h('p', null, h('b', null, '送り方：'), T(s.how)), h('label', { for: 'code' }, '回答コード'), box,
        h('div', { class: 'acts' }, btn('回答コードをコピー', () => copy(w.code, box), 'go')),
        h('p', { class: 'sub' }, '直したいときは、上の記入を直して、もう一度コードを作って送ってください。集める人の側で、新しいほうに置き換わります。'),
        h('p', { class: 'sub' }, '同じ端末でほかの人が書くときは、送り終えてから「すべて消す」を押してください。消さずに続けて書くと、前の人の回答が置き換わります。')));
    };
    const make = async e => {
      const b = e.target; err.textContent = ''; unfaultAll();
      const bad = tool.check(w.ans, s); if (bad) { err.textContent = bad.why; if (bad.id) { fault(bad.id, bad.why); goFault(bad.id); } return; }
      if (!ack.checked) { err.textContent = '「送る前に知っておくこと」を読んで、印を付けてください。'; fault('ack', err.textContent); goFault('ack'); return; }
      b.disabled = true;
      try {
        const code = await seal(inv.p, inv.r, { t: tool.key, a: w.a, r: w.r + 1, ...tool.pack(w.ans, s) });
        if (code.length > LIMIT.code) { err.textContent = '書いた量が多すぎて、1つのコードに収まりません。文を短くするか、仕事の数を減らしてください。'; return; }
        w.r++; w.code = code; store.set(key, w); showCode(); done.querySelector('h2').tabIndex = -1; done.querySelector('h2').focus();
      } catch { err.textContent = '回答コードを作れませんでした。リンクが途中で切れていないか、集める人に確かめてください。'; } finally { b.disabled = false; }
    };
    // 共用の端末で、前の人の記入を次の人に見せない。残っているときは、中身を出す前に選んでもらう
    const left = w.r > 0 || JSON.stringify(w.ans) !== JSON.stringify(tool.blank(s));
    const gate = () => app.replaceChildren(h('h1', null, T(s.title, 60)), h('div', { class: 'note', id: 'gate' }, h('h2', null, 'この端末に、前の記入が残っています'), h('p', null, '中身は、まだ出していません。どちらかを選んでください。'),
      h('div', { class: 'acts' }, btn('自分の記入の続きを開く', () => { draw(); scrollTo(0, 0); }), btn('別の人が、新しく書く', () => { if (!confirm((w.code ? '前の人が、回答コードを送り終えたか確かめてください。' : '前の記入は、回答コードになっていません。') + '前の記入を、この端末から消します。元に戻せません。')) return; w = fresh(); store.set(key, w); draw(); scrollTo(0, 0); }))));
    const draw = () => {
      err.textContent = ''; done.replaceChildren(); ack.checked = w.ack;
      app.replaceChildren(...[h('h1', null, T(s.title, 60)), h('p', { class: 'lead' }, tool.writeLead), s.until && day(s.until) && h('p', null, h('b', null, 'しめきり：'), day(s.until)),
        about.length ? h('div', { class: 'note' }, h('h2', null, '集める人から'), about.map(([k, v]) => h('p', null, h('b', null, k + '：'), T(v)))) : null,
        n < FEW && few(n, 'write'),
        h('details', { id: 'rei' }, h('summary', null, '記入例を見る'), h('div', { class: 'note' }, h('p', null, h('span', { class: 'tag' }, '見本'), '架空の例です。あなたの記入には入りません。'), tool.example())),
        tool.form(w.ans, s, keep),
        h('div', { class: 'note', id: 'before' }, h('h2', null, '送る前に知っておくこと'), h('ul', null,
          h('li', null, '回答コードに、あなたの名前は入りません。ただし、送ると、集める人には送り主が分かることがあります。'),
          h('li', null, '少人数では、書いた内容から、だれが書いたか推測されることがあります。'),
          h('li', null, 'コードの中身を開けるのは、集める人だけです。'),
          h('li', null, '書きたくないことは、書かなくてかまいません。')),
          h('label', { class: 'pick', for: 'ack' }, ack, '読みました'), faultBox('ack')),
        err, h('div', { class: 'acts' }, btn('回答コードを作る', make, 'go')), done,
        h('p', { class: 'sub' }, '記入はこの端末のブラウザに自動で保存されます。共有の端末では、終わったら消してください。'), btn('すべて消す', wipe, 'txt')].filter(Boolean));
      if (w.code) showCode();
    };
    document.title = `${T(s.title, 60)}｜${tool.name}`; left ? gate() : draw();
  }

  function host(mihon) {
    const key = pre + 'host', blank = () => ({ v: 1, tool: tool.key, set: { title: '', why: '', can: '', open: '', n: '', until: '', how: '', ...tool.blankSet() }, seen: {} });
    let st = mihon ? tool.sample(blank()) : store.get(key); if (st?.tool !== tool.key || !st.set || !st.seen) st = blank();
    const keep = () => { if (!mihon) store.set(key, st); };
    if (!mihon) addEventListener('storage', e => { if (e.key === key || e.key === null) location.reload(); });
    const reset = () => { if (!confirm('この端末にある、この道具の記録をすべて消します。集めた回答と、回答を開く鍵も消えます。元に戻せません。')) return; store.wipe(pre); st = blank(); draw(); scrollTo(0, 0); say('消しました'); };

    const restore = () => {
      const f = h('input', { type: 'file', id: 'boxfile', accept: '.json,application/json' }), p = h('input', { type: 'password', id: 'boxpass', autocomplete: 'off' }), er = h('p', { class: 'err', role: 'alert' });
      return h('details', null, h('summary', null, '控えから続きを始める'), h('label', { for: 'boxfile' }, '控えのファイル'), f, h('label', { for: 'boxpass' }, '控えを作ったときの合言葉'), p, er, h('div', { class: 'acts' }, btn('控えを開く', async () => {
        er.textContent = ''; try { if (!f.files[0]) throw Error('控えのファイルを選んでください'); const o = await unlock(await f.files[0].text(), p.value); if (o?.tool !== tool.key || !o.keys || !o.set || !o.seen) throw Error('別の道具の控えです'); if (st.keys && !confirm('いまこの端末にある記録を、控えの内容に置き換えます。')) return; st = o; keep(); draw(); scrollTo(0, 0); say('控えを開きました'); } catch (e) { er.textContent = e.message; }
      })));
    };
    const backup = () => {
      const p = h('input', { type: 'password', id: 'newpass', autocomplete: 'new-password', 'aria-describedby': 'newpassh' }), er = h('p', { class: 'err', role: 'alert' });
      return h('details', null, h('summary', null, '控えを保存する'), h('p', null, '回答を開く鍵は、この端末のブラウザの中だけにあります。端末の故障や、ブラウザの記録の消去に備えて、控えを残せます。'), h('label', { for: 'newpass' }, '合言葉'), h('p', { class: 'hint', id: 'newpassh' }, '8文字以上。忘れると、控えは開けません。'), p, er, h('div', { class: 'acts' }, btn('控えを保存する', async () => { er.textContent = ''; try { save(`なだら_${tool.name}_控え.json`, await lock(st, p.value), 'application/json'); p.value = ''; say('控えを保存しました'); } catch (e) { er.textContent = e.message; } })));
    };

    function setup() {
      const s = st.set, err = h('p', { id: 'err', class: 'err', role: 'alert' }), fewBox = h('div', { 'aria-live': 'polite' }), kept = () => { keep(); settled(err); }, F = (k, o) => field({ id: 's-' + k, value: s[k], on: v => { s[k] = v; kept(); }, ...o });
      const showFew = () => { const n = num(s.n, 1, LIMIT.people); fewBox.replaceChildren(...(n && n < FEW ? [few(n)] : [])); }; showFew();
      return [h('h1', null, tool.name), h('p', { class: 'lead' }, tool.lead),
        h('ol', null, h('li', null, '集める人が、下の欄を書いて、案内リンクを作る'), h('li', null, '書く人が、スマホでリンクを開いて、無記名で書く'), h('li', null, tool.step3)),
        h('div', { class: 'acts' }, h('a', { class: 'btn', href: '#mihon' }, '見本を見る')), restore(),
        sec('集める人が、先に書く', h('p', null, '書いた内容は、書く人の画面にそのまま出ます。人の評価をしない立場の人が集めると、書きやすくなります。'),
          F('title', { label: 'この集まりの名前', max: 40, req: true, ph: tool.phTitle }),
          F('why', { label: '何のために集めるか', max: 120, rows: 2, req: true, ph: tool.phWhy }),
          F('can', { label: '変えられること', max: 120, rows: 2, ph: tool.phCan }),
          F('open', { label: 'まだ決まっていないこと', max: 120, rows: 2 }),
          F('n', { label: '書く人の人数', hint: '集める人も書くなら、含めた人数にします。', type: 'number', min: 1, top: LIMIT.people, unit: '人', req: true, on: v => { s.n = v; kept(); showFew(); } }), fewBox,
          F('until', { label: 'しめきり', type: 'date' }),
          F('how', { label: '回答コードの送り方', hint: 'どこへ送ればよいかを書きます。', max: 80, req: true, ph: '例：集める係へ、チャットで送る' }),
          tool.setup(s, kept)),
        err, h('div', { class: 'acts' }, btn('案内リンクを作る', async e => {
          err.textContent = ''; unfaultAll();
          const bad = [[!clip(s.title, 40), 's-title', '集まりの名前を書いてください。'], [!clip(s.why, 120), 's-why', '何のために集めるかを書いてください。'], [!num(s.n, 1, LIMIT.people), 's-n', `書く人の人数を、1から${LIMIT.people}までの数で書いてください。`], [!clip(s.how, 80), 's-how', '回答コードの送り方を書いてください。']].filter(x => x[0]).map(x => ({ id: x[1], why: x[2] })), own = tool.checkSet(s); if (own) bad.push(own);
          if (bad.length) { for (const x of bad) fault(x.id, x.why); err.textContent = bad[0].why + (bad.length > 1 ? `ほかに、直すところが${bad.length - 1}か所あります。` : ''); goFault(bad[0].id); return; }
          e.target.disabled = true; for (const k of ['title', 'why', 'can', 'open', 'how']) s[k] = clip(s[k], 120); s.n = num(s.n, 1, LIMIT.people); tool.fixSet(s);
          st.keys = await newKeys(); st.room = id(); st.seen = {}; tool.start(st); keep(); draw(); scrollTo(0, 0); say('案内リンクを作りました');
        }, 'go')), h('p', { class: 'sub' }, '記入はこの端末のブラウザに自動で保存されます。こちらには送られません。'), btn('すべて消す', reset, 'txt')];
    }

    function share() {
      const s = st.set, link = home + toHash({ t: tool.key, p: st.keys?.pub, r: st.room, s }), text = `${s.title}\n${tool.invite}名前は書きません。\n${s.until ? `しめきり：${day(s.until)}\n` : ''}回答コードの送り方：${s.how}\n${link}`;
      const box = h('textarea', { id: 'link', class: 'code', readonly: true }); box.value = link; const all = h('textarea', { class: 'sr', tabindex: -1, 'aria-hidden': 'true', readonly: true }); all.value = text;
      return sec('1. 案内リンクを配る', mihon ? h('p', null, '見本では、案内リンクは作りません。') : [h('p', null, '同じリンクを、全員に送ってください。'), h('label', { for: 'link' }, '案内リンク'), box, all, h('div', { class: 'acts' }, btn('案内文とリンクをコピー', () => copy(text, all), 'go'), btn('リンクだけコピー', () => copy(link, box)), h('a', { class: 'btn', href: link, target: '_blank', rel: 'noopener' }, '書く人の画面を試す')), h('p', { class: 'sub' }, '回答は、この端末のこのブラウザでしか開けません。ほかの端末で開くときは、下の「控えを保存する」を使ってください。')],
        s.n < FEW && few(s.n),
        h('details', null, h('summary', null, '設定の内容を見る'), [['目的', s.why], ['変えられること', s.can], ['まだ決まっていないこと', s.open], ['書く人', s.n + '人'], ['しめきり', day(s.until)], ['送り方', s.how]].filter(x => x[1]).map(([k, v]) => h('p', null, h('b', null, k + '：'), v)), tool.showSet(s),
          !mihon && [h('p', { class: 'sub' }, '設定を直すと、リンクが新しくなります。前のリンクで書かれた回答は、読めなくなります。'), btn('設定を直して、リンクを作り直す', () => { if (Object.keys(st.seen).length && !confirm('取り込んだ回答と、決めた内容を消して、設定からやり直します。元に戻せません。')) return; const set = st.set; st = blank(); st.set = set; keep(); draw(); scrollTo(0, 0); }, 'txt')]));
    }
    function take(out) {
      const res = h('div', { id: 'result', role: 'status' }), ta = h('textarea', { id: 'paste', class: 'code', rows: 5, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'pasteh' }), count = h('p', { id: 'count' });
      const cnt = () => { const n = Object.keys(st.seen).length; count.replaceChildren(h('b', null, `${n}人分`), `を取り込みました（予定は${st.set.n}人）。`, n > st.set.n ? h('span', { class: 'warn' }, '予定より多く届いています。同じ人が別の端末で書いたか、リンクが外へ伝わったかもしれません。') : ''); }; cnt();
      return sec('2. 回答コードを取り込む', count, mihon ? h('p', null, '見本では、取り込みはできません。') : [h('div', { id: 'pasteh' }, h('p', null, '届いた回答コードを、まとめて貼れます。前後に別の文があってもかまいません。'), h('p', null, '全員分がそろってから貼ると、だれの回答か分かりにくくなります。')), h('label', { for: 'paste' }, '回答コード'), ta,
        h('div', { class: 'acts' }, btn('取り込む', async e => {
          const b = e.target; b.disabled = true; res.replaceChildren();
          try {
            const r = await ingest(tool, st, ta.value), links = (ta.value.match(/#j=/g) || []).length; keep(); cnt();
            res.append(...[!r.total && h('p', { class: 'warn' }, '回答コードが見つかりません。「NR1.」で始まる文字を貼ってください。'), links > 0 && h('p', { class: 'warn' }, `案内リンクが${links}件、混ざっています。リンクには回答が入っていません。送った人に、「回答コードをコピー」で送り直してもらってください。`), r.added > 0 && h('p', null, `${r.added}人分を、新しく取り込みました。`), r.updated > 0 && h('p', null, `${r.updated}人分を、書き直された内容に置き換えました。`), r.updated > 0 && h('p', { class: 'sub' }, '1台の端末を何人かで使ったときは、別の人の回答が置き換わったのかもしれません。人数が足りないときは、書いた人たちに確かめてください。'), r.dup > 0 && h('p', null, `${r.dup}件は取り込み済みのため、足していません。`), r.bad.length > 0 && [h('p', { class: 'warn' }, `${r.bad.length}件は取り込めませんでした。`), h('ul', null, r.bad.map(x => h('li', null, `貼った順で${x.n}番目：${x.why}`)))]].flat().filter(Boolean));
            if (r.total && !r.bad.length && !links) ta.value = ''; if (r.added || r.updated) fill(out);
          } finally { b.disabled = false; }
        }, 'go')), res]);
    }
    function fill(out) { const n = Object.keys(st.seen).length; out.replaceChildren(...(n ? [n < FEW && few(n), ...tool.host(st, keep, () => fill(out))] : [sec(tool.after, h('p', null, '回答を取り込むと、ここに出ます。'))]).filter(Boolean)); }
    function draw() {
      document.body.classList.remove('picking'); if (!st.keys && !mihon) { app.replaceChildren(...setup()); return; }
      const out = h('div', { id: 'out' }); fill(out);
      app.replaceChildren(...[mihon && h('div', { class: 'mihon' }, h('p', null, h('b', null, '見本'), '　架空の内容です。触って試せます。保存はされません。'), h('a', { class: 'btn', href: home, onclick: e => { e.preventDefault(); history.replaceState(null, '', home); location.reload(); } }, '見本を閉じる')), h('h1', null, st.set.title), h('p', { class: 'sub' }, tool.name),
        share(), mihon && h('details', { id: 'rei' }, h('summary', null, '書く人の記入例を見る'), h('div', { class: 'note' }, h('span', { class: 'tag' }, '見本'), tool.example())), take(out), out,
        !mihon && sec('控えと、消すとき', backup(), restore(), h('p', null, '集めた回答は、この端末のブラウザに残ります。共有の端末では、終わったら消してください。'), btn('すべて消す', reset, 'txt'))].filter(Boolean));
    }
    draw();
  }
}
