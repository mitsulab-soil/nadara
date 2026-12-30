import { h, clip, num, day, today, field, radios, btn, sec, say, save, csv, print, run, uid, nameHit } from './flow.js';
import { id } from '../kit.js';

const PER = [['d', '1日に'], ['w', '1週間に'], ['m', '1か月に'], ['y', '1年に']], P = Object.fromEntries(PER);
const URG = [['d', 'その日のうちに困る'], ['w', '1週間以内に困る'], ['m', '1か月以内に困る'], ['n', 'ほとんど困らない']], U = Object.fromEntries(URG), RANK = { d: 3, w: 2, m: 1, n: 0 };
const WISH = [['y', '減らしたい'], ['n', 'このままでよい'], ['u', '分からない']], W = Object.fromEntries(WISH);
const DEC = [['', 'まだ決めていない'], ['keep', '続ける'], ['turn', '交代制にする'], ['tool', '道具にする'], ['stop', 'やめる']], D = Object.fromEntries(DEC);
const MAX = 12, blankItem = () => ({ n: '', p: 'w', c: '', t: '', u: '', s: '', w: '' }), empty = i => !i.n.trim() && !i.c && !i.t && !i.s.trim() && !i.u;
const minutes = (i, days) => i.c * i.t * { d: days, w: 52 / 12, m: 1, y: 1 / 12 }[i.p];
const hours = m => m < 1 ? '1分未満' : m < 60 ? `約${Math.round(m)}分` : `約${(Math.round(m / 6) / 10).toLocaleString('ja-JP')}時間`;
// 1つの束の時間。前に「平均」で束ねたもの(同じ q)は、別の仕事と足すときも平均のまま数える
const total = a => a.reduce((x, y) => x + y, 0), mean = a => total(a) / a.length;
const span = (items, calc, days) => { if (calc === 'avg') return mean(items.map(i => minutes(i, days))); const m = new Map(); for (const i of items) { const k = i.q || i; m.set(k, [...(m.get(k) || []), minutes(i, days)]); } return total([...m.values()].map(mean)); };
const gtime = (g, st) => span(g.items, g.calc, st.days);
const mixed = items => items.some((i, x) => i.q && items.findIndex(o => o.q === i.q) !== x), how = g => g.items.length < 2 ? '' : g.calc === 'avg' ? '平均' : mixed(g.items) ? '足した時間、一部は平均' : '足した時間';
const span1 = (g, st) => hours(gtime(g, st)) + (how(g) ? `（${how(g)}）` : '');
const urg = g => Math.max(...g.items.map(i => RANK[i.u])), ukey = g => URG[3 - urg(g)][0];
const byRisk = st => (a, b) => urg(b) - urg(a) || gtime(b, st) - gtime(a, st) || b.items.length - a.items.length;
const byName = (a, b) => a.name.localeCompare(b.name, 'ja');
const ng = ({ q, ...i }) => ({ id: id(6), name: i.n, items: [i], calc: 'sum', d: '', role: '', due: '' });

const EX = [{ n: '備品の残りを見て注文する', p: 'w', c: 1, t: 20, u: 'w', s: '包み紙や洗剤が切れて、買いに走ることになる', w: 'y' }, { n: '共有の予定表を直す', p: 'd', c: 1, t: 10, u: 'd', s: '予約が重なる', w: 'n' }];
const line = i => `${P[i.p]}${i.c}回、1回${i.t}分`;

const tool = {
  key: 'shigoto', name: '仕事さがし', lead: '名前のない仕事を、だれの仕事かは書かずに集めます。止まると困る仕事を見つけて、続け方を決めます。',
  step3: '届いた回答コードを集める人が貼り、似た仕事を束ねて、これからを決める', after: '3. 仕事を整理する',
  phTitle: '例：お店の仕事さがし', phWhy: '例：だれかが休んでも、店が回るようにする', phCan: '例：当番の組み方、やめる仕事、使う道具',
  invite: 'ふだんの仕事を、1週間ほど思い出しながら書いてください。', writeLead: 'ふだんしている仕事を、小さなものまで書いてください。あなたの名前も、ほかの人の名前も書きません。',
  blankSet: () => ({}), setup: () => null, checkSet: () => null, fixSet() { }, readSet: () => true, showSet: () => null,
  start(st) { st.groups = []; st.days = 20; st.first = ''; st.raw = false; st.only = false; },
  blank: () => [blankItem()], okDraft: a => Array.isArray(a) && a.length > 0 && a.length <= MAX && a.every(i => i && typeof i.n === 'string' && typeof i.s === 'string'),
  example: () => h('ul', null, EX.map(i => h('li', null, h('b', null, i.n), h('br'), `${line(i)}。止まると、${U[i.u]}。${i.s}。${W[i.w]}。`))),

  form(ans, _s, keep) {
    const list = h('div'), more = btn('仕事をもう1つ書く', () => { ans.push(blankItem()); keep(); draw(); list.lastChild.querySelector('input').focus(); }), full = h('p', { class: 'sub' });
    const draw = () => {
      list.replaceChildren(...ans.map((i, x) => {
        const F = (k, o) => field({ id: `i${x}-${k}`, value: i[k], on: v => { i[k] = v; keep(); }, ...o });
        return h('div', { class: 'item', role: 'group', 'aria-label': `${x + 1}つ目の仕事` }, h('div', { class: 'top' }, h('h3', null, `${x + 1}つ目の仕事`), ans.length > 1 && h('button', { type: 'button', class: 'txt', 'aria-label': `${x + 1}つ目の仕事を消す`, onclick: () => { if (!empty(i) && !confirm(`「${i.n || `${x + 1}つ目の仕事`}」を消します。`)) return; ans.splice(x, 1); keep(); draw(); more.focus(); } }, 'この仕事を消す')),
          F('n', { label: '仕事の名前', hint: '人の名前は入れず、することを書きます。', max: 40, names: true, ph: '例：備品の注文' }),
          h('div', { class: 'pair' }, F('p', { label: 'どのくらいの頻度で', opts: PER }), F('c', { label: '回数', type: 'number', min: 1, top: 400, unit: '回' })),
          F('t', { label: '1回にかかる時間', type: 'number', min: 1, top: 1440, unit: '分' }),
          F('u', { label: '止まると、いつ困るか', opts: [['', '選んでください'], ...URG] }),
          F('s', { label: '止まると困ること', hint: 'だれかの名前や、だれのことか分かる話は書かないでください。', max: 120, rows: 2, names: true }),
          radios('この仕事を減らしたいか', WISH, i.w, v => { i.w = v; keep(); }, '選ばないときは「分からない」になります。'));
      }));
      more.hidden = ans.length >= MAX; full.textContent = ans.length >= MAX ? `1回に書けるのは${MAX}個までです。` : '';
    };
    draw(); return h('section', null, h('h2', null, 'あなたの記入'), list, h('div', { class: 'acts' }, more), full);
  },
  check(ans) {
    if (ans.every(empty)) return { why: '仕事を1つ以上書いてください。', id: 'i0-n' };
    for (const [x, i] of ans.entries()) {
      if (empty(i)) continue; const at = `${x + 1}つ目の仕事：`;
      if (!clip(i.n, 40)) return { why: at + '仕事の名前を書いてください。', id: `i${x}-n` };
      if (!num(i.c, 1, 400)) return { why: at + '回数を、1から400までの数で書いてください。', id: `i${x}-c` };
      if (!num(i.t, 1, 1440)) return { why: at + '時間を、1から1440までの分数で書いてください。', id: `i${x}-t` };
      if (!U[i.u]) return { why: at + '止まると、いつ困るかを選んでください。', id: `i${x}-u` };
    }
  },
  pack: ans => ({ i: ans.filter(i => !empty(i)).map(i => [clip(i.n, 40), i.p, num(i.c, 1, 400), num(i.t, 1, 1440), i.u, clip(i.s, 120), i.w || 'u']) }),
  clean(o) {
    if (!Array.isArray(o.i) || !o.i.length || o.i.length > MAX) return null;
    const r = o.i.map(a => Array.isArray(a) ? { n: clip(a[0], 40), p: a[1], c: num(a[2], 1, 400), t: num(a[3], 1, 1440), u: a[4], s: clip(a[5], 120), w: a[6] } : {});
    return r.every(i => i.n && Object.hasOwn(P, i.p) && i.c && i.t && Object.hasOwn(U, i.u) && Object.hasOwn(W, i.w)) ? r : null;
  },
  // 書き直しが届いたら、前の記入を外して入れ替える。画面には「だれの記入か」を出さない
  add(st, k, items) {
    const same = [];
    for (const g of st.groups) g.items = g.items.filter(i => { if (i.k !== k) return true; same.push([g, i]); return false; });
    for (const i of items) { i.k = k; const x = same.findIndex(([, o]) => o.n === i.n); if (x >= 0) { const [g, o] = same.splice(x, 1)[0]; if (o.q) i.q = o.q; g.items.push(i); } else st.groups.push(ng(i)); }
    st.groups = st.groups.filter(g => g.items.length).sort(byName); if (!st.groups.some(g => g.id === st.first)) st.first = '';
  },

  host(st, keep, again) {
    const sel = new Set(), list = h('div', { id: 'groups' }), stick = h('div', { class: 'stick', hidden: true }), sum = h('div'), topBox = h('div', { id: 'top' }), paper = h('section', { class: 'paper a fold', id: 'shitami', 'aria-label': '印刷する紙' });
    const STEP = 20, more = h('div', { class: 'acts' }), shown = h('p', { class: 'meta', id: 'shown', 'aria-live': 'polite' });
    const dupBox = h('div', { id: 'dup' }), same = () => { const m = new Map(); for (const g of st.groups) { const k = g.name.normalize('NFKC').replace(/\s/g, '').toLowerCase(); m.set(k, [...(m.get(k) || []), g]); } return [...m.values()].filter(a => a.length > 1); };
    let sort = 'name', find = '', todo = false, max = STEP, calc = '', bname = '', wide = new Set();
    const ch = () => { keep(); totals(); sheet(); };
    // 同じ名前の仕事を知らせる。束ねるかどうかと、時間の数え方は、人が選ぶ
    const dups = () => {
      const a = same(), SHOW = 5; dupBox.replaceChildren(...(a.length ? [h('div', { class: 'note dup' }, h('h3', null, `同じ名前の仕事が${a.length}組あります`), h('p', null, '同じ仕事なら、束ねると1つに数えられます。別の仕事なら、そのままでかまいません。'),
        h('ul', null, a.slice(0, SHOW).map(gs => h('li', null, h('span', null, h('b', null, gs[0].name), `（${gs.length}個）`), btn('この組を選ぶ', () => {
          sel.clear(); for (const g of gs) sel.add(g.id); calc = ''; bname = ''; find = ''; q.querySelector('input').value = ''; todo = false; onlyTodo.checked = false;
          draw(gs.map(g => g.id)); say(`「${gs[0].name}」の${gs.length}個を選びました`); document.getElementById('g' + gs[0].id).scrollIntoView({ block: 'start' }); stick.querySelector('input[type=radio]').focus({ preventScroll: true });
        })))), a.length > SHOW && h('p', { class: 'meta' }, `ほかに${a.length - SHOW}組あります。束ねると、続きが出ます。`))] : []));
    };
    const totals = () => {
      dups();
      const all = st.groups.reduce((a, g) => a + gtime(g, st), 0), left = st.groups.filter(g => !g.d).length;
      sum.replaceChildren(h('p', { class: 'nums' }, h('span', null, h('b', null, String(st.groups.length)), '個の仕事'), h('span', null, '合わせて1か月に', h('b', null, ' ' + hours(all))), h('span', null, 'まだ決めていない仕事', h('b', null, ` ${left}`), '個')));
      const t = st.groups.filter(g => urg(g) > 0).sort(byRisk(st)).slice(0, 3);
      topBox.replaceChildren(...[h('h3', null, '止まると困る仕事の上位'), t.length ? h('ol', null, t.map(g => h('li', null, h('b', null, g.name), `　${U[ukey(g)]}・1か月に${span1(g, st)}`))) : h('p', null, '急いで困る仕事は、書かれていません。'), same().some(a => a.filter(g => t.includes(g)).length > 1) && h('p', { class: 'warn' }, '同じ名前の仕事が並んでいます。同じ仕事なら、下で束ねてください。'), h('p', { class: 'sub' }, '困るまでの早さ、かかる時間、書かれた件数の順に並べた目安です。人の順位ではありません。束ね方で変わります。')].filter(Boolean));
    };
    const bar = () => {
      stick.hidden = !sel.size; document.body.classList.toggle('picking', sel.size > 0); if (sel.size < 2) { calc = ''; bname = ''; } if (!sel.size) return;
      const gs = st.groups.filter(g => sel.has(g.id)), items = gs.flatMap(g => g.items), quit = btn('選ぶのをやめる', () => { sel.clear(); draw(); });
      if (gs.length < 2) { stick.replaceChildren(h('p', { class: 'meta' }, `「${gs[0].name}」を選びました。束ねる相手を、もう1つ選んでください。`), h('div', { class: 'acts' }, quit)); return; }
      // 前に「平均」で束ねた仕事は、ほかの仕事と足しても平均のまま残す
      const tagged = () => gs.flatMap(g => { const q = g.calc === 'avg' && g.items.length > 1 ? id(6) : ''; return g.items.map(i => q ? { ...i, q } : i); });
      const go = btn(`選んだ${gs.length}個を束ねる`, () => {
        if (!calc) return; const a = gs[0]; a.name = clip(bname, 40) || a.name; a.items = (calc === 'sum' ? tagged() : items.map(({ q, ...i }) => i)).sort((x, y) => x.n.localeCompare(y.n, 'ja') || x.s.localeCompare(y.s, 'ja')); a.calc = calc;
        for (const g of gs.slice(1)) { a.d ||= g.d; a.role ||= g.role; a.due ||= g.due; if (st.first === g.id) st.first = a.id; }
        st.groups = st.groups.filter(g => g === a || !sel.has(g.id)); sel.clear(); wide.add(a.id); find = ''; q.querySelector('input').value = ''; if (a.d && todo) { todo = false; onlyTodo.checked = false; } draw(a.id); ch(); say(`「${a.name}」に束ねました（${how(a)}）`); document.getElementById('g' + a.id)?.querySelector('summary').focus();
      }, 'go'); go.disabled = !calc; go.setAttribute('aria-describedby', 'bcalc');
      stick.replaceChildren(field({ id: 'bname', label: '束ねたあとの名前', value: bname || gs[0].name, max: 40, on: v => { bname = v; } }),
        radios('時間の数え方（どちらかを選ぶ）', [['sum', h('span', null, 'それぞれが、している（足す）', h('b', null, hours(span(tagged(), 'sum', st.days))))], ['avg', h('span', null, '同じ仕事を、何人かが書いた（平均）', h('b', null, hours(span(items, 'avg', st.days))))]], calc, v => { calc = v; go.disabled = false; }, null, 'bcalc'), h('div', { class: 'acts' }, go, quit));
    };
    // 理由の文に人の名前などが入っていたとき、記入を残したまま、文だけを直せるようにする
    const why = i => {
      const t = h('span', null, i.s), box = h('div'), b = btn('困ることの文を直す', () => { b.hidden = true; box.replaceChildren(field({ label: '止まると困ること（空にもできます）', value: i.s, max: 120, rows: 2, names: true, on: v => { i.s = clip(v, 120); t.textContent = i.s; ch(); } })); box.querySelector('textarea').focus(); }, 'txt');
      b.setAttribute('aria-label', `「${i.n}」の困ることの文を直す`); return [h('br'), t, box, b];
    };
    const card = g => {
      const meta = h('span', { class: 'meta' }), wish = g.items.filter(i => i.w === 'y').length;
      const m = () => { meta.textContent = `1か月に${span1(g, st)}・${U[ukey(g)]}${g.items.length > 1 ? `・${g.items.length}件` : ''}${wish ? `・減らしたい${g.items.length > 1 ? ` ${wish}件` : ''}` : ''}`; }; m();
      const strong = h('strong', { id: 'n' + g.id }, g.name), det = h('details', { open: wide.has(g.id), ontoggle: e => { e.target.open ? wide.add(g.id) : wide.delete(g.id); } }, h('summary', { 'aria-label': `${g.name}の担当・期限と、書かれた内容` }, '担当・期限と、書かれた内容'),
        h('div', { class: 'pair one' }, field({ id: 'r' + g.id, label: '担当の役割', value: g.role, max: 30, names: true, ph: '例：早番の人', on: v => { g.role = v; ch(); } }), field({ id: 'd' + g.id, label: '期限', type: 'date', value: g.due, on: v => { g.due = v; ch(); } })),
        h('label', { class: 'pick' }, h('input', { type: 'checkbox', class: 'first', checked: st.first === g.id, onchange: e => { st.first = e.target.checked ? g.id : ''; for (const c of list.querySelectorAll('.first')) if (c !== e.target) c.checked = false; ch(); } }), 'これを最初に変える'),
        field({ id: 'm' + g.id, label: '一覧での名前', value: g.name, max: 40, names: true, on: v => { g.name = clip(v, 40) || g.items[0].n; strong.textContent = g.name; ch(); } }),
        g.items.length > 1 && radios('時間の数え方', [['sum', 'それぞれが、している（足す）'], ['avg', '同じ仕事を、何人かが書いた（平均）']], g.calc, v => { g.calc = v; m(); ch(); }),
        h('ul', null, g.items.map(i => h('li', null, h('b', null, i.n), h('br'), `${line(i)}。${U[i.u]}。減らしたいか：${W[i.w]}`, i.s && why(i), h('br'),
          g.items.length > 1 && h('button', { type: 'button', class: 'txt', 'aria-label': `「${i.n}」を束から外す`, onclick: () => { g.items.splice(g.items.indexOf(i), 1); st.groups.push(ng(i)); draw(g.id); ch(); say(`「${i.n}」を外しました`); } }, '束から外す'), ' ',
          h('button', { type: 'button', class: 'txt', 'aria-label': `「${i.n}」の記入を消す`, onclick: () => { if (!confirm(`「${i.n}」の記入を一覧から消します。元に戻せません。`)) return; g.items.splice(g.items.indexOf(i), 1); st.groups = st.groups.filter(x => x.items.length); if (st.first === g.id && !g.items.length) st.first = ''; sel.delete(g.id); draw(); ch(); } }, 'この記入を消す')))));
      return h('div', { class: 'item g', id: 'g' + g.id }, h('div', { class: 'job' }, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: sel.has(g.id), 'aria-label': `「${g.name}」を束ねるために選ぶ`, onchange: e => { e.target.checked ? sel.add(g.id) : sel.delete(g.id); bar(); } })), h('div', null, strong, meta),
        h('select', { 'aria-label': `「${g.name}」をどうするか`, value: g.d, onchange: e => { g.d = e.target.value; if (g.d) det.open = true; ch(); } }, DEC.map(([v, t]) => h('option', { value: v }, t)))), det);
    };
    // 件数が多いときは20個ずつ出す。keepId の仕事は、必ず見える所まで広げる
    const draw = keepId => {
      const f = find.normalize('NFKC').toLowerCase(), gs = st.groups.filter(g => (!todo || !g.d) && (!f || [g.name, ...g.items.map(i => i.n)].some(n => n.normalize('NFKC').toLowerCase().includes(f)))).sort(sort === 'name' ? byName : sort === 'risk' ? byRisk(st) : (a, b) => gtime(b, st) - gtime(a, st));
      max = Math.max(max, ...[keepId].flat().map(k => gs.findIndex(g => g.id === k) + 1)); const cut = gs.slice(0, max), rest = gs.length - cut.length;
      list.replaceChildren(...(gs.length ? cut.map(card) : [h('p', null, !st.groups.length ? '仕事が残っていません。' : f ? '当てはまる仕事はありません。' : 'すべての仕事が決まりました。')]));
      shown.textContent = rest || gs.length < st.groups.length ? `${st.groups.length}個のうち、${cut.length}個を出しています。` : '';
      more.replaceChildren(...(rest ? [btn(`続きの${Math.min(STEP, rest)}個を見る（残り${rest}個）`, () => { const n = max; max += STEP; draw(); list.children[n]?.querySelector('input').focus(); })] : [])); more.hidden = !rest; bar();
    };
    const top3 = () => st.groups.filter(g => urg(g) > 0).sort(byRisk(st)).slice(0, 3);
    const table = (label, heads, rows) => h('div', { class: st.raw && heads.length === 4 ? 'scroll long' : 'scroll', tabindex: 0, role: 'region', 'aria-label': label }, h('table', null, h('thead', null, h('tr', null, heads.map(t => h('th', { scope: 'col', class: 'nw' }, t)))), rows[0].tagName === 'TBODY' ? rows : h('tbody', null, rows)));
    const cells = (g, apart) => [h('td', null, h('b', null, g.name), st.raw && !apart && g.items.filter(i => i.s).map(i => h('div', { class: 'meta' }, i.s))), h('td', null, h('span', { class: 'nw' }, hours(gtime(g, st))), how(g) && h('div', { class: 'meta' }, how(g))), h('td', null, h('span', { class: 'nw' }, U[ukey(g)]))];
    // 理由の文は、仕事の下の段に横長で載せ、右の欄は2段分を書きこみに使えるようにする
    const yetRow = g => { const why = st.raw ? g.items.map(i => i.s).filter(Boolean) : [], memo = h('td', { class: 'memo', rowspan: why.length ? 2 : 1 }, [g.role && `担当：${g.role}`, g.due && `${day(g.due)}まで`].filter(Boolean).join('、')); return h('tbody', { class: why.length > 0 && 'two' }, h('tr', null, cells(g, true), memo), why.length > 0 && h('tr', null, h('td', { colspan: 3, class: 'meta' }, why.map(t => h('div', null, t))))); };
    const people = () => { const n = Object.keys(st.seen).length; return n > st.set.n ? `届いた回答${n}件から（書く人の予定は${st.set.n}人）` : `${n}人分の記入から`; };
    const names = h('p', { class: 'soft', id: 'names', 'aria-live': 'polite' });
    const sheet = () => {
      const hit = st.groups.filter(g => nameHit(g.name) || g.items.some(i => nameHit(i.s))), warn = hit.length ? `人の名前や連絡先かもしれない言葉が、${hit.length}個の仕事にあります：${hit.slice(0, 3).map(g => `「${g.name}」`).join('')}${hit.length > 3 ? 'など' : ''}。紙やCSVを渡す前に、「担当・期限と、書かれた内容」を開いて直してください。` : ''; if (names.textContent !== warn) names.textContent = warn;
      const s = st.set, first = st.groups.find(g => g.id === st.first), gs = [...st.groups].sort(byRisk(st)), done = gs.filter(g => g.d), yet = gs.filter(g => !g.d);
      paper.replaceChildren(...[h('h2', null, '仕事の一覧'), h('p', { class: 'meta' }, `${location.hash === '#mihon' ? '【見本】架空の内容です。' : ''}${s.title}　${today()}　${people()}`), h('p', { class: 'meta' }, `時間は、1日の仕事を月${st.days}日として計算した目安です。人の点数や評価には使いません。`), s.why && h('p', null, h('b', null, '目的：'), s.why),
        h('h3', null, '止まると困る仕事の上位'), top3().length ? h('ol', null, top3().map(g => h('li', null, `${g.name}（${U[ukey(g)]}）`))) : h('p', null, 'ありません。'),
        h('h3', null, '最初に変えるひとつ'), h('p', null, first ? `${first.name}：${D[first.d]}${first.role ? `・担当は${first.role}` : ''}${first.due ? `・${day(first.due)}まで` : ''}` : 'まだ決めていません。'),
        h('h3', null, `決めた仕事（${done.length}個）`), done.length ? table('決めた仕事', ['仕事', '1か月の時間', '止まると', 'これから', '担当の役割', '期限'], done.map(g => h('tr', null, cells(g), h('td', { class: 'nw' }, D[g.d]), h('td', null, g.role || '—'), h('td', { class: 'nw' }, day(g.due) || '—')))) : h('p', null, 'まだありません。'),
        yet.length > 0 && (st.only ? h('p', null, `ほかに、まだ決めていない仕事が${yet.length}個あります。この紙には載せていません。`) : [h('h3', null, `まだ決めていない仕事（${yet.length}個）`), table('まだ決めていない仕事', ['仕事', '1か月の時間', '止まると', 'これから（書きこむ欄）'], yet.map(yetRow))])].flat().filter(Boolean));
    };
    const onlyTodo = h('input', { type: 'checkbox', id: 'todo', onchange: e => { todo = e.target.checked; max = STEP; draw(); } });
    const peek = btn('紙の下見を開く', () => { const o = paper.classList.toggle('open'); peek.textContent = o ? '紙の下見を閉じる' : '紙の下見を開く'; peek.setAttribute('aria-expanded', o); }); peek.setAttribute('aria-expanded', 'false'); peek.setAttribute('aria-controls', 'shitami');
    const q = field({ id: 'find', label: '言葉で絞る', value: '', max: 40, on: v => { find = v; max = STEP; draw(); } });
    draw(); totals(); sheet();
    return [sec('3. 仕事を整理する', sum, topBox, h('h3', null, '似た仕事を束ねて、これからを決める'), h('p', null, '同じ仕事や似た仕事に印を付けると、1つに束ねられます。どうするかは、みんなで話して決めてください。'),
      h('div', { class: 'pair' }, q, field({ id: 'sort', label: '並べ方', value: sort, opts: [['name', '名前の順'], ['risk', '止まると困る順'], ['time', '時間が長い順']], on: v => { sort = v; max = STEP; draw(); } })), h('label', { class: 'pick', for: 'todo' }, onlyTodo, 'まだ決めていない仕事だけを出す'),
      field({ id: 'days', label: '1か月に仕事をする日数', hint: '初めは20日です。店なら、1か月に開いている日数に直してください。「1日に」と書かれた仕事の時間が変わります。', type: 'number', min: 1, top: 31, unit: '日', value: st.days, on: v => { const n = num(v, 1, 31); if (n) { st.days = n; draw(); ch(); } } }), dupBox, shown, list, more, stick),
    sec('4. 紙にして、全員に渡す', h('p', null, '書いた人にも、同じものを渡してください。'), h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'only', checked: st.only, onchange: e => { st.only = e.target.checked; ch(); } }), '決めた仕事だけ印刷する'), h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'raw', checked: st.raw, onchange: e => { st.raw = e.target.checked; ch(); } }), '「止まると困ること」の文も、紙に載せる'), h('p', { class: 'hint' }, '文から書いた人が分かることがあります。載せる前に読み返してください。'), names,
      h('div', { class: 'acts' }, btn('印刷する', () => print('a'), 'go'), peek, btn('CSVで保存する', () => { save(`${location.hash === '#mihon' ? '見本_' : ''}仕事の一覧.csv`, csv([['仕事', '頻度', '1か月の時間（分）', '時間の数え方', '件数', '止まると', '止まると困ること', '減らしたい件数', 'これから', '担当の役割', '期限', '最初に変える'], ...[...st.groups].sort(byRisk(st)).map(g => [g.name, [...new Set(g.items.map(i => `${P[i.p]}${i.c}回`))].join(' / '), Math.round(gtime(g, st)), how(g), g.items.length, U[ukey(g)], g.items.map(i => i.s).filter(Boolean).join(' / '), g.items.filter(i => i.w === 'y').length, D[g.d], g.role, g.due, g.id === st.first ? 'はい' : ''])]), 'text/csv'); say('CSVを保存しました'); })), h('p', { class: 'hint' }, 'CSVには、頻度と「止まると困ること」の文がいつも入ります。ほかの人に渡す前に、書いた人が分かる文がないか読み返してください。')), paper];
  },

  sample(st) {
    Object.assign(st.set, { title: '見本のパン屋　仕事さがし', why: 'だれかが休んでも、店が回るようにする', can: '当番の組み方、やめる仕事、使う道具', open: '新しい人を増やすかどうか', n: 7, until: '2027-01-22', how: '集める係へ、チャットで送る' }); this.start(st);
    const A = [[['包み紙と袋の注文', 'w', 1, 20, 'w', '袋が切れて、買いに走ることになる', 'y'], ['釣り銭の用意', 'd', 1, 10, 'd', '開店できない', 'n']], [['袋や洗剤の発注', 'w', 1, 30, 'w', '急ぎで買うと高くつく', 'y'], ['予約の電話を予定表に写す', 'd', 3, 5, 'd', '予約を落とす', 'y']], [['冷蔵庫の温度の記録', 'd', 2, 5, 'd', '傷みに気づくのが遅れる', 'n'], ['棚の値札の作り直し', 'm', 2, 40, 'm', '古い値段のまま売ってしまう', 'y']], [['予約の書き写し', 'd', 2, 5, 'd', '数を間違える', 'y'], ['シフト表づくり', 'm', 1, 120, 'w', '来る人が決まらない', 'y']], [['売上のノートへの手書き', 'd', 1, 15, 'n', 'レジにも同じ記録がある', 'y']], [['店先の植木の水やり', 'd', 1, 5, 'm', '', 'n'], ['ごみ出しの分別', 'w', 3, 15, 'd', '回収されず、裏口がふさがる', 'n']], [['新しい人への説明', 'm', 1, 90, 'w', '教える内容が人によって違う', 'u']]];
    A.forEach((i, x) => { st.seen['m' + x] = 1; this.add(st, 'm' + x, this.clean({ i })); });
    const g = n => st.groups.find(x => x.name === n), join = (a, b, name) => { const x = g(a), y = g(b); x.items.push(...y.items); x.name = name; st.groups.splice(st.groups.indexOf(y), 1); return x; };
    Object.assign(join('包み紙と袋の注文', '袋や洗剤の発注', '消耗品の注文'), { d: 'turn', role: '遅番の人', due: '2027-02-01', calc: 'avg' }); Object.assign(join('予約の電話を予定表に写す', '予約の書き写し', '予約を予定表に写す'), { d: 'tool', role: '予約の係', due: '2027-02-15' }); st.first = g('予約を予定表に写す').id;
    g('売上のノートへの手書き').d = 'stop'; g('釣り銭の用意').d = 'keep'; g('釣り銭の用意').role = '早番の人'; return st;
  },
};
run(tool);
