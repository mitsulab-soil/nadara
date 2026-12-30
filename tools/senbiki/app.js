import { h, clip, day, today, field, radios, btn, sec, say, print, run } from '../shigoto/flow.js';

const WHO = [['ai', 'AIだけ'], ['both', 'AIが下書きし、人が決める'], ['man', '人だけ']], N = Object.fromEntries(WHO), VOTE = [...WHO, ['u', 'まだ分からない']];
const MAX = 10, LEN = 40;
// 人の処遇に関わる仕事は、だれが選んでも「人だけ」にする
const STOP = new RegExp(['採用|採否|選考|面接|書類審査|履歴書|職務経歴書|応募者|応募書類|志望|求人|内定|内々定|入社(?!員|式)|雇用|(?<![個])人選(?!択|手)|合否|適性検査|試用期間', '人事|評価|評定|査定|考課|勤務成績|勤務態度|昇進|昇任|昇格|昇級|昇給|降格|降級|降給|減給|給与|給料|時給|賃金|年収|年俸|賞与|ボーナス|処遇|待遇', '処分|懲戒|懲罰|解雇|解任|停職|雇い?止め|契約の?更新|退職|リストラ|辞めてもらう|辞めさせ|人員削減|人員整理|人減らし|クビ|首に(?:する|した)|首を切|配置転換|異動|更迭|けん責|譴責|出勤停止|戒告|(?<!削)除名|表彰|人員?を減ら[すしせ]?'].join('|'));
// 点数や順位は、商品などにも使う。働く人を指す言葉と一緒のときだけ固定する
const SCORE = /点数|採点|得点|順位(?:づけ|付け)?|ランキング|ランク(?:づけ|付け)?|格付け|成績/, EACH = /人の|人ひとり|ひとりひとり|個人|各自/;
// 「適性」「勤務時間を減らす」なども、人を指す言葉と一緒のときだけ固定する
const TREAT = /適性|働きぶり|(?:勤務時間|シフト)を減ら|やめてもらう|やめさせ/, HUMAN = /人(?![気工形数])/;
// 「ごみの処分」「商品の評価」「機器の採用」のように、物を指す言い回しは、人の処遇ではないので先に除く
const THING = '(?:ごみ|ゴミ|廃棄物|廃材|廃油|不用品|不要品|在庫|売れ残り|商品|製品|品物|試作品|作品|機器|機械|機材|設備|備品|消耗品|道具|器具|用具|家具|家電|食器|食品|食材|料理|メニュー|車両|部品|材料|素材|原料|古紙|古本|書籍|パソコン|端末|ソフト|アプリ|システム|サービス|建物|物件|不動産|提案|企画|キャッチコピー|文章|アンケート|口コミ|クチコミ|レビュー|お客(?:様|さま|さん)の声|レシピ|イベント|写真|ロゴ|記事|デザイン案?|売り?上げ?)';
const OBJ = [new RegExp(THING + '(?:の|を|や)?(?:処分|評価|採用|査定|選考)', 'g'), /(?:保守|賃貸|保険|回線|電話|電気|ガス|リース|レンタル|ソフト|サーバー|サービス|機器|設備|物件|駐車場)(?:の)?契約の?更新/g, /ボーナスポイント|処分場/g];
// 働く人を指す言葉があるときは、除かずに「人だけ」に寄せる
const PERSON = /社員|従業員|職員|店員|スタッフ|部下|新人|(?<!デ)パート(?!ナー)|アルバイト|派遣|人材|(?<!日)本人|役員|同僚|上司|メンバー|担当者/, OWN = /店長|個人|担当/;
export const fixed = n => { const s = (n || '').normalize('NFKC').replace(/\s/g, ''); const p = PERSON.test(s); return (STOP.exec(p || OWN.test(s) ? s : OBJ.reduce((t, r) => t.replace(r, '＿'), s)) || (p || EACH.test(s)) && SCORE.exec(s) || (p || HUMAN.test(s)) && TREAT.exec(s) || [''])[0]; };
// 語で気づけない仕事は、集める人が手で固定する。設定で固定した仕事は、書く人にも聞かない
const man = (s, x) => !!(fixed(s.jobs[x]) || s.lock?.[x]);
const manWhy = (s, x) => fixed(s.jobs[x]) ? fixWhy(fixed(s.jobs[x])) : '人の採用・評価・処分に関わる仕事として、集める人が「人だけ」に固定しています。', LAW = '人の採用・評価・処分に関わる仕事なので、「人だけ」に固定する';
const fixWhy = w => `「${w}」が入っているため、「人だけ」に固定しています。人の採用・評価・処分に、AIは使いません。`;
const votes = st => Object.values(st.votes), tally = (st, x) => Object.fromEntries(VOTE.map(([k]) => [k, votes(st).filter(v => v.v[x] === k).length]));
// 集める人が隠した文(v.h)は、画面にも紙にも出さない
const reasons = (st, x) => votes(st).filter(v => !v.h?.[x]).map(v => v.r[x]).filter(Boolean).sort((a, b) => a.localeCompare(b, 'ja'));
const PACT = [['goal', '何のため', '例：お知らせを早く出し、空いた時間をお客様と話す時間に回す', 2], ['ok', 'AIに入れてよい情報', '例：公開している案内文、名前を消した議事録', 4], ['ng', 'AIに入れてはいけない情報', '例：お客様の名前や連絡先、働く人の評価、社外秘の書類', 4], ['check', '確かめる人の役割', '例：その文を外へ出す担当', 0], ['stop', '止め方', '例：おかしいと思ったら使うのをやめ、手作業に戻して、相談係へ伝える', 3], ['open', 'まだ決まっていないこと', '例：使うAIの種類、費用をどこまで出すか', 2]];

const tool = {
  key: 'senbiki', name: 'AIの線引き', lead: '仕事を10個まで並べて、AIに任せる仕事と、任せない仕事を分けます。働く人の「止めたい」を、無記名で先に聞きます。',
  step3: '届いた回答コードを集める人が貼り、意見の散らばりを見て、話し合って決める', after: '3. 散らばりを見て、決める',
  phTitle: '例：AIに任せる仕事の線引き', phWhy: '例：AIを使う前に、任せない仕事を決める', phCan: '例：どの仕事に使うか、いつ始めるか、使わないこと',
  invite: 'AIに任せてよい仕事と、止めたい仕事を教えてください。', writeLead: '仕事ごとに、だれがするのがよいかを選んでください。あなたの名前も、ほかの人の名前も書きません。',
  blankSet: () => ({ jobs: ['', '', ''], lock: [] }),
  setup(s, keep) {
    s.lock = s.jobs.map((_, x) => !!s.lock?.[x]);
    const list = h('div'), add = btn('仕事を足す', () => { s.jobs.push(''); s.lock.push(false); keep(); draw(); list.lastChild.querySelector('input').focus(); });
    const draw = () => {
      list.replaceChildren(...s.jobs.map((j, x) => {
        const note = h('p', { class: 'soft', 'aria-live': 'polite' }), lock = h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'l' + x, checked: s.lock[x], onchange: e => { s.lock[x] = e.target.checked; keep(); } }), '「人だけ」に固定する'), chk = v => { lock.hidden = !!fixed(v); const w = fixed(v), t = w ? fixWhy(w) + 'ほかの意味で使っているときは、別の言葉で書いてください。' : ''; if (note.textContent !== t) note.textContent = t; }; chk(j);
        return h('div', null, field({ id: 'j' + x, label: `仕事 ${x + 1}`, value: j, max: LEN, names: true, ph: x ? '' : '例：お知らせ文の下書き', on: v => { s.jobs[x] = v; keep(); chk(v); } }), note, lock, s.jobs.length > 1 && h('button', { type: 'button', class: 'txt', 'aria-label': `仕事 ${x + 1} を消す`, onclick: () => { s.jobs.splice(x, 1); s.lock.splice(x, 1); keep(); draw(); add.focus(); } }, 'この仕事を消す'));
      })); add.hidden = s.jobs.length >= MAX;
    };
    draw(); return h('div', null, h('h3', null, '線を引く仕事（10個まで）'), h('p', { class: 'hint' }, '「事務」のように広い言葉より、「見積書の下書き」のように、1つの動きで書くと選びやすくなります。'), h('p', null, '採用や評価などの言葉がある仕事は、自動で「人だけ」に固定します。この言葉がなくても、人の採用・評価・処分に関わる仕事は、人だけにしてください。'), list, h('div', { class: 'acts' }, add));
  },
  checkSet(s) { const j = s.jobs.map(x => clip(x, LEN)); if (!j.some(Boolean)) return { id: 'j0', why: '仕事を1つ以上書いてください。' }; const d = j.findIndex((x, i) => x && j.indexOf(x) !== i); if (d >= 0) return { id: 'j' + d, why: `仕事 ${d + 1} が、前の仕事と同じ名前です。` }; if (j.every((x, i) => !x || fixed(x) || s.lock?.[i])) return { id: 'j0', why: 'すべて「人だけ」に固定される仕事です。選んでもらう仕事を、1つ以上足してください。' }; },
  fixSet(s) { const j = s.jobs.map((x, i) => [clip(x, LEN), !!s.lock?.[i]]).filter(x => x[0]).slice(0, MAX); s.jobs = j.map(x => x[0]); s.lock = j.map(x => x[1]); },
  readSet(s) { if (!Array.isArray(s.jobs) || !s.jobs.length || s.jobs.length > MAX) return false; s.jobs = s.jobs.map(x => clip(x, LEN)); s.lock = s.jobs.map((_, x) => Array.isArray(s.lock) && s.lock[x] === true); return s.jobs.every(Boolean); },
  showSet: s => h('ol', null, s.jobs.map((j, x) => h('li', null, j, man(s, x) && '（人だけに固定）'))),
  start(st) { st.votes = {}; st.dec = st.set.jobs.map(() => ({ d: '', why: '', role: '' })); st.pact = { goal: '', ok: '', ng: '', check: '', stop: '', open: st.set.open || '', review: '' }; st.raw = false; },
  blank: s => s.jobs.map(() => ({ v: '', r: '' })), okDraft: (a, s) => Array.isArray(a) && a.length === s.jobs.length && a.every(x => x && typeof x.v === 'string' && typeof x.r === 'string'),
  example: () => h('ul', null, h('li', null, h('b', null, 'お知らせ文の下書き'), h('br'), 'AIが下書きし、人が決める。日付の間違いに気づける人が、最後に読んでほしい。'), h('li', null, h('b', null, '苦情への返事'), h('br'), '人だけ。相手の事情を聞かずに返すのは、止めたい。')),
  form: (ans, s, keep) => h('section', null, h('h2', null, 'あなたの記入'), h('p', { class: 'sub' }, '答えたくない仕事は、選ばずに進めます。'), s.jobs.map((j, x) => {
    return h('div', { class: 'item', id: 'q' + x }, h('h3', null, `${x + 1}. ${j}`), man(s, x) ? h('p', null, h('b', null, '人だけ'), h('br'), manWhy(s, x)) : [
      radios('だれがするのがよいか', VOTE, ans[x].v, v => { ans[x].v = v; keep(); }, null, 'v' + x),
      field({ id: 'r' + x, label: '止めたい理由、心配なこと', hint: '書かなくてもかまいません。人の名前は入れないでください。', max: 200, rows: 2, names: true, value: ans[x].r, on: v => { ans[x].r = v; keep(); } })]);
  })),
  check: (ans, s) => ans.some((a, x) => !man(s, x) && (a.v || clip(a.r, 200))) ? null : { id: 'v' + s.jobs.findIndex((_, x) => !man(s, x)), why: '仕事を1つ以上選ぶか、理由を書いてください。' },
  pack: (ans, s) => ({ v: ans.map((a, x) => man(s, x) ? '' : a.v), w: ans.map((a, x) => man(s, x) ? '' : clip(a.r, 200)) }),
  clean(o, st) { const n = st.set.jobs.length; if (!Array.isArray(o.v) || !Array.isArray(o.w) || o.v.length !== n || o.w.length !== n) return null; return { v: o.v.map((k, x) => !man(st.set, x) && VOTE.some(a => a[0] === k) ? k : ''), r: o.w.map((t, x) => man(st.set, x) ? '' : clip(t, 200)) }; },
  add(st, k, b) { st.votes[k] = b; },

  host(st, keep) {
    const s = st.set, mihon = location.hash === '#mihon', a = h('section', { class: 'paper a fold hyo', id: 'kami-a', 'aria-label': '線引き表' }), b = h('section', { class: 'paper b fold', id: 'kami-b', 'aria-label': 'AI利用の約束' }), left = h('p', { id: 'left', 'aria-live': 'polite' });
    const blankN = t => votes(st).length - VOTE.reduce((n, [k]) => n + t[k], 0);
    const D = x => man(s, x) || st.dec[x].lock ? 'man' : st.dec[x].d, head = t => [h('h2', null, t), h('p', { class: 'meta' }, `${mihon ? '【見本】架空の内容です。' : ''}${s.title}　${today()}`)];
    const sheets = () => {
      const n = s.jobs.filter((_, x) => !D(x)).length; left.textContent = n ? `まだ決めていない仕事が、${n}個あります。` : 'すべての仕事が決まりました。';
      a.replaceChildren(...head('AIに任せる線引き表'), h('p', null, `${votes(st).length > s.n ? `届いた回答${votes(st).length}件（書く人の予定は${s.n}人）` : `${votes(st).length}人分の意見`}を読み、人が話し合って決めます。意見の数だけで決めたものではありません。止めたいという声があれば、いったん止めて話し合います。`), h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': '線引き表' }, h('table', null, h('thead', null, h('tr', null, ['仕事', 'だれがするか', 'そう決めた理由', '確かめる役割', st.count && '寄せられた意見'].filter(Boolean).map((t, i) => h('th', { scope: 'col', class: ['', 'who', '', 'role', 'cnt'][i] }, t)))), s.jobs.map((j, x) => { const w = man(s, x), t = tally(st, x), d = st.dec[x], none = blankN(t), law = w || d.lock, op = w ? [] : [...WHO.map(([k, l]) => `${k === 'both' ? '下書きまで' : l}${t[k]}`), t.u > 0 && `まだ分からない${t.u}`, none > 0 && `選ばなかった${none}`].filter(Boolean); const rs = st.raw && !w ? reasons(st, x) : []; return h('tbody', { class: rs.length > 0 && 'two' }, h('tr', null, h('td', null, h('b', null, j)), h('td', { class: 'who' }, N[D(x)] || 'まだ決めていない'), h('td', null, law && h('div', null, '人の採用・評価・処分に関わるため'), !w && d.why || !law && '—'), h('td', { class: 'role' }, d.role || '—'), st.count && h('td', { class: 'cnt' }, w ? '—' : op.map((o, i) => [h('span', { class: 'nw' }, o + (i < op.length - 1 ? '・' : '')), h('wbr')]))), rs.length > 0 && h('tr', null, h('td', { colspan: st.count ? 5 : 4, class: 'meta' }, '意見：' + rs.join('　／　')))); }))));
      const p = st.pact; b.replaceChildren(...head('AI利用の約束'), ...PACT.map(([k, t]) => [h('h3', null, t), h('p', { class: 'pre' }, clip(p[k], 400) || (k === 'open' || k === 'goal' ? 'まだ書いていません。' : 'まだ決めていません。'))]).flat(), h('h3', null, '見直し日'), h('p', null, day(p.review) || 'まだ決めていません。'), h('h3', null, 'いつも守ること'), h('ul', null, h('li', null, '人の採用・評価・処分に、AIを使いません。'), h('li', null, '影響を受ける人が「止めたい」と言えば、いったん止めて話し合います。'), h('li', null, '「今は使わない」も、選べます。')), h('p', { class: 'meta' }, 'この紙は、自分たちの約束を書いたものです。法令に合っていることを保証するものではありません。'));
    }, ch = () => { keep(); sheets(); };
    // 決めた仕事は、次に開いたときから「仕事名と、決めたこと」だけに畳む。決めている途中には畳まない
    const cards = s.jobs.map((j, x) => {
      const got = h('span', { class: 'got' }), mark = () => { got.textContent = D(x) ? (man(s, x) ? '人だけに固定' : N[D(x)]) + (st.dec[x].role ? '' : '・確かめる役割は未記入') : ''; }, wrap = (...k) => { mark(); return h('details', { class: 'item dec', id: 'k' + x, open: !D(x) }, h('summary', null, h('h3', null, `${x + 1}. ${j}`), got), k); }, ch = () => { keep(); sheets(); mark(); };
      const d = st.dec[x], role = field({ id: 'c' + x, label: '確かめる人の役割', value: d.role, max: 30, names: true, ph: '例：文を外へ出す担当', on: v => { d.role = v; ch(); } });
      if (man(s, x)) return wrap(h('p', null, h('b', null, '人だけ'), h('br'), manWhy(s, x)), role);
      const t = tally(st, x), sum = WHO.reduce((n, [k]) => n + t[k], 0), kinds = WHO.filter(([k]) => t[k]).length, warn = h('p', { class: 'soft', 'aria-live': 'polite' });
      const none = blankN(t), sel = field({ id: 'd' + x, label: '話し合って決めたこと', value: d.lock ? 'man' : d.d, opts: [['', 'まだ決めていない'], ...WHO], on: v => { d.d = v; if (v) more.open = true; chk(); ch(); } }), pick = sel.querySelector('select'); pick.disabled = !!d.lock;
      const more = h('details', { open: !!D(x) }, h('summary', null, '決めた理由と、確かめる人'), field({ id: 'w' + x, label: 'そう決めた理由', value: d.why, max: 120, rows: 2, names: true, on: v => { d.why = v; ch(); } }), role);
      const chk = () => { warn.textContent = !d.lock && (d.d === 'ai' || d.d === 'both') && (t.man || reasons(st, x).length) ? `${t.man ? '「人だけ」を選んだ人がいます。' : ''}${reasons(st, x).length ? '理由や心配が書かれています。' : ''}使い始める前に、話し合ってください。` : ''; }; chk();
      // 画面を見せながら話すことがあるので、理由ははじめは閉じておく。人の名前などがある文は、1件ずつ隠せる
      const why = h('details', { class: 'why' }), drawWhy = () => {
        const all = votes(st).filter(v => v.r[x]).sort((p, q) => p.r[x].localeCompare(q.r[x], 'ja')), on = all.filter(v => !v.h?.[x]), off = all.length - on.length, set = (v, b, t) => { (v.h ||= {})[x] = b; drawWhy(); chk(); ch(); say(t); why.querySelector('summary').focus(); };
        why.hidden = !all.length; why.replaceChildren(h('summary', null, `止めたい理由、心配なこと（${on.length}件）`), h('ul', null, on.map(v => h('li', null, v.r[x], ' ', btn('この文を隠す', () => set(v, true, '隠しました。画面にも紙にも出ません'), 'txt')))), ...(off ? [h('p', { class: 'meta' }, `隠した文が${off}件あります。`), btn('隠した文を戻す', () => { for (const v of all) if (v.h) delete v.h[x]; drawWhy(); chk(); ch(); say('戻しました'); why.querySelector('summary').focus(); }, 'txt')] : []));
      }; drawWhy();
      return wrap(h('p', { class: 'meta' }, !sum ? '選んだ人はいません。' : kinds > 1 ? '意見が分かれています。' : '選んだ人は、同じ意見です。'),
        h('div', { class: 'num' }, WHO.map(([k, l]) => h('div', { class: 'bar' }, h('span', null, l), h('div', { 'aria-hidden': 'true' }, h('i', { style: `width:${sum ? t[k] / sum * 100 : 0}%` })), h('b', null, `${t[k]}人`)))), (t.u > 0 || none > 0) && h('p', { class: 'meta num' }, [t.u > 0 && `まだ分からない ${t.u}人`, none > 0 && `選ばなかった ${none}人`].filter(Boolean).join('・')),
        why,
        sel, warn,
        h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'l' + x, checked: d.lock, onchange: e => { d.lock = e.target.checked; if (d.lock) more.open = true; pick.disabled = d.lock; pick.value = d.lock ? 'man' : d.d; chk(); ch(); } }), LAW), more);
    });
    // 絞り込みは、印を付けたときにだけ並べ直す。書いている途中の仕事を消さないため
    const none = h('p', { hidden: true }, 'ここに出す仕事はありません。'), only = h('label', { class: 'pick', for: 'todo' }, h('input', { type: 'checkbox', id: 'todo', onchange: e => { const on = e.target.checked; cards.forEach((c, x) => { c.hidden = on && !!D(x); }); none.hidden = cards.some(c => !c.hidden); } }), 'まだ決めていない仕事だけを出す');
    const peek = btn('紙の下見を開く', () => { const o = a.classList.toggle('open'); b.classList.toggle('open', o); peek.textContent = o ? '紙の下見を閉じる' : '紙の下見を開く'; peek.setAttribute('aria-expanded', o); }); peek.setAttribute('aria-expanded', 'false'); peek.setAttribute('aria-controls', 'kami-a kami-b');
    const hush = () => document.body.classList.toggle('hush', !!st.hush); hush();
    sheets();
    return [sec('3. 散らばりを見て、決める', h('p', null, '多い意見に、自動では決まりません。少ない意見の理由も読んで、人が決めてください。'), h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'hush', checked: !!st.hush, onchange: e => { st.hush = e.target.checked; hush(); keep(); } }), '選んだ人の数を、画面に出さない'), h('p', { class: 'hint' }, '画面をみんなに見せる前に、印を付けてください。1人だけの意見は、だれのものか推測されることがあります。'), left, only, none, cards),
    sec('4. AI利用の約束を書く', PACT.map(([k, t, ph, rows]) => field({ id: 'p-' + k, label: t, ph, rows, max: rows ? 400 : 40, names: k === 'check', value: st.pact[k], on: v => { st.pact[k] = v; ch(); } })), field({ id: 'p-review', label: '見直し日', type: 'date', value: st.pact.review, on: v => { st.pact.review = v; ch(); } })),
    sec('5. 紙にして、全員に渡す', h('p', null, '書いた人にも、同じものを渡してください。'), h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'nin', checked: !!st.count, onchange: e => { st.count = e.target.checked; ch(); } }), '選んだ人の数も、線引き表に載せる'), h('p', { class: 'hint' }, '1人か2人だけの意見があるときは、だれのものか推測されやすいので、載せないでください。'), h('label', { class: 'pick' }, h('input', { type: 'checkbox', id: 'raw', checked: st.raw, onchange: e => { st.raw = e.target.checked; ch(); } }), '寄せられた理由の文も、線引き表に載せる'), h('p', { class: 'hint' }, '文から書いた人が分かることがあります。載せる前に読み返してください。'), h('div', { class: 'acts' }, btn('線引き表を印刷する', () => print('a'), 'go'), btn('約束1枚を印刷する', () => print('b'), 'go'), peek)), a, b];
  },

  sample(st) {
    Object.assign(st.set, { title: '見本の会社　AIの線引き', why: 'AIを使う前に、任せない仕事を決める', can: 'どの仕事に使うか、いつ始めるか', open: '使うAIの種類', n: 6, until: '2027-01-22', how: '集める係へ、チャットで送る', jobs: ['お知らせ文の下書き', '会議の録音の文字起こし', '苦情への返事', '見積書の数字の確認', '社内手順の検索', '応募者の選考'] }); this.start(st);
    [['both', 'ai', 'man', 'both', 'ai'], ['both', 'both', 'man', 'man', 'ai'], ['ai', 'ai', 'both', 'both', 'ai'], ['both', 'ai', 'man', 'man', 'ai'], ['both', 'u', 'man', 'both', 'ai'], ['man', 'both', 'both', 'man', 'ai']].forEach((v, x) => { st.seen['m' + x] = 1; st.votes['m' + x] = { v: [...v, ''], r: [['', '', '相手の事情を聞かずに返すのは、止めたい', '', '', ''], ['', '録音されると、話しにくくなる', '', '間違えたとき、だれが直すのか分からない', '', ''], ['', '', '', '', '', ''], ['', '', '謝る相手がAIでは、失礼になる', '', '', ''], ['', '', '', '', '', ''], ['言い回しが、うちらしくなくなる', '', '', '', '', '']][x] }; });
    Object.assign(st.dec[0], { d: 'both', why: '早く書けるが、日付と言い回しは人が見る', role: 'お知らせを出す担当' }); Object.assign(st.dec[2], { d: 'man', why: '事情を聞くことが、仕事の中心だから', role: '窓口の責任者' });
    Object.assign(st.pact, { goal: 'お知らせや記録を早く作り、空いた時間を、お客様と話す時間に回す', open: '使うAIの種類\n見積書の数字の確認に使うかどうか', ok: '公開している案内文\n名前や会社名を消した議事録', ng: 'お客様の名前、住所、連絡先\n働く人の評価や健康のこと\n社外秘の書類', check: 'その文を外へ出す担当', stop: 'おかしいと思ったら、だれでも使うのをやめてよい。手作業に戻し、相談係へ伝える。', review: '2027-04-01' }); return st;
  },
};
run(tool);
