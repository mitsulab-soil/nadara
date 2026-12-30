import { $, el, today, toast, store, download, copy, ask, readFile, str, say } from '../sakini/parts.js';

const SIZE = ['15分', '2時間', '月1回'], FATE = ['続ける', '軽くする', 'やめる候補'], OK = ['まだ試していない', '説明できた', 'つまずいた'];
// 文章の欄。one は1行の欄
const F = [
  { k: 'name', t: '何を', one: 1, hint: '仕事の名前。例: 夏祭りの会場を申し込む' },
  { k: 'why', t: 'なぜ', hint: 'これをやらないと、だれが、どう困るのか。始めたきっかけでもかまいません。分からなければ「分からない」と書きます。' },
  { k: 'when', t: 'いつ', one: 1, hint: '月は下で選びます。日や締め切りをここに。例: 第2土曜まで' },
  { k: 'steps', t: '手順', hint: '1行にひとつずつ。' },
  { k: 'needs', t: '必要なもの', hint: '書類、道具、お金、置き場所。暗証番号やパスワードは書かないでください。' },
  { k: 'ask', t: '困ったら聞く役割', one: 1, hint: '名前や電話番号ではなく、役割で。例: 会計係、市役所の公園の窓口' },
];
const uid = () => Math.random().toString(36).slice(2, 10);
const newTask = () => ({ id: uid(), ...Object.fromEntries(F.map(f => [f.k, ''])), months: [], size: '', fate: '', ok: OK[0], stuck: '' });
const empty = () => ({ group: '', role: '', start: 4, tasks: [newTask()] });
const one = v => str(v).replace(/\n/g, ' ');
const clean = o => ({ group: one(o?.group), role: one(o?.role), start: Number.isInteger(o?.start) && o.start >= 1 && o.start <= 12 ? o.start : 4,
  tasks: (Array.isArray(o?.tasks) ? o.tasks.slice(0, 300) : [newTask()]).map(t => ({ id: uid(), ...Object.fromEntries(F.map(f => [f.k, (f.one ? one : str)(t?.[f.k])])),
    months: Array.isArray(t?.months) ? [...new Set(t.months.filter(m => Number.isInteger(m) && m >= 1 && m <= 12))].sort((a, b) => a - b) : [],
    size: SIZE.includes(t?.size) ? t.size : '', fate: FATE.includes(t?.fate) ? t.fate : '', ok: OK.includes(t?.ok) ? t.ok : OK[0], stuck: str(t?.stuck) })) });
const used = t => F.some(f => t[f.k].trim()) || t.months.length || t.size || t.fate || t.ok !== OK[0] || t.stuck.trim();
const written = d => d.group.trim() || d.role.trim() || d.tasks.some(used);
const rest = t => [!whenText(t, 4) && 'いつ', !t.steps.trim() && '手順', !t.needs.trim() && '必要なもの', !t.ask.trim() && '聞く役割'].filter(Boolean);
const later = t => !!(t.needs.trim() || t.ask.trim() || t.size || t.fate || t.ok !== OK[0] || t.stuck.trim());
const title = t => t.name.trim() || '名前がまだない仕事';
const order = s => Array.from({ length: 12 }, (_, i) => (s - 1 + i) % 12 + 1);
const monthText = (t, s) => t.months.length === 12 ? '毎月' : order(s).filter(m => t.months.includes(m)).map(m => m + '月').join('、');
const whenText = (t, s) => [monthText(t, s), t.when.trim()].filter(Boolean).join(' / ');

const SAMPLE = clean({ group: 'みほん町内会', role: '行事係', start: 4, tasks: [
  { name: '夏祭りの会場を申し込む', why: '公園は先着順です。5月に申し込まないと、8月の土曜が埋まってしまいます。', months: [5], when: '10日まで', steps: '1. 去年の申込書を出す\n2. 日付を直して、公園の窓口へ出す\n3. 許可証を行事の箱に入れる', needs: '申込書の控え、会の印', ask: '市役所の公園の窓口', size: '2時間', fate: '続ける', ok: '説明できた' },
  { name: '回覧板を回す', why: '前は、急ぎの知らせを届ける手段がほかにありませんでした。いまは掲示板と同じ内容です。', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], when: '第1月曜', steps: '1. 知らせを印刷する\n2. 班の数だけ、とじて配る', needs: '紙、とじ具', ask: '広報係', size: '月1回', fate: '軽くする', ok: 'つまずいた', stuck: '班の数が書かれていなかった。' },
  { name: '防災倉庫の中を確かめる', why: '前に、発電機の燃料が古くて動かなかったことがあります。', months: [9, 3], when: '第1日曜', steps: '1. 一覧と中身を見くらべる\n2. 発電機を5分動かす', needs: '倉庫の鍵（集会所の事務室）', ask: '防災係', size: '2時間', fate: '続ける' },
  { name: '記念品を選んで配る', why: '分からない。10年以上前からの習わしのようです。', months: [2], steps: '1. 品物を選ぶ\n2. 数を確かめて注文する', needs: '予算の表', ask: '会計係', size: '2時間', fate: 'やめる候補' }] });

let data, checked = false, undo = []; const opened = new Set(), more = new Map(), db = store('nadara-hikitsugi-1', v => { let o = null; try { o = JSON.parse(v); } catch {} use(o ? clean(o) : empty()); });

// 読まれて困るかもしれない行の目印。見落としはあるので、最後は人が見る
const NAME = /([一-龠々ァ-ヶー]{1,8})(?:さん|くん|君|ちゃん|様(?![子式々相])|氏(?![名子]))/g, NOTNAME = /(?:皆|客|者|員|長|屋|主|同|仕|模|多|護|親|係|会|番|方|店|先|婦|司|父|母|兄|姉|弟|妹|孫|神|王|仏|諸|殿|奥|嫁|組|社|園|課|班|パパ|ママ|ドクター|ボランティア|スタッフ|リーダー|メンバー)$/;
const hasName = s => [...s.matchAll(NAME)].some(m => !NOTNAME.test(m[1]));
// 敬称のない名前は、よくある名字と、連絡や自宅を表す言葉の組み合わせで拾う。「石川県に聞く」「中村公園」などは除く
const SEI = '佐藤|鈴木|高橋|田中|伊藤|渡辺|渡邊|渡部|山本|中村|小林|加藤|吉田|山田|佐々木|山口|松本|井上|木村|斎藤|斉藤|齋藤|清水|山崎|池田|橋本|阿部|安部|石川|山下|中島|石井|小川|前田|岡田|長谷川|藤田|後藤|近藤|村上|遠藤|青木|坂本|福田|太田|西村|藤井|金子|岡本|藤原|中野|三浦|原田|中川|松田|竹内|小野|田村|中山|和田|石田|森田|上田|内田|柴田|酒井|宮崎|横山|高木|安藤|宮本|大野|小島|工藤|谷口|今井|高田|増田|丸山|杉山|村田|大塚|新井|荒井|小山|平野|藤本|河野|上野|野口|武田|松井|千葉|菅原|岩崎|久保|木下|佐野|野村|松尾|菊地|菊池|市川|杉本|古川|大西|島田|水野|桜井|高野|吉川|山内|西田|西川|飯田|北村|福島|安田|中田|川口|平田|川崎|本田|久保田|黒田|大和田|星野|熊谷|関口|吉村|岩田|中西|服部|樋口|川上|永井|松岡|田口|本間|秋山|石原|馬場|大久保|野崎|小松|菅野|松下|大橋|荒木|大谷|小沢|浅野|黒木|川村|永田|大川|片山|堀|関|東|林|森';
const MEI = '[ \\u3000]?(?:[一-龠々]{1,3}|[ぁ-ん]{2,4}|[ァ-ヶー]{2,4})', PLACE = /[県市町村区郡都府駅方園署校学店会社係館院局所課部組班長員役者業銀港城寺川橋口側門]/;
const BARE = new RegExp(`(?<![一-龠々])(${SEI})(${MEI})??(?:(?:へ|に|から|まで|と)(?:は|も)?[、 ]?(?:直接|先に|必ず|すぐ)?(?:ご|お)?(?:連絡|電話|メール|聞|訊|尋|たず|相談|頼|依頼|渡|預|返|伝|届|報告|確認|願)|宅|の(?:携帯|電話|連絡先|家|自宅|住所|メール))`, 'g'), ALONE = new RegExp(`^(?:.*(?:担当|連絡先|窓口)(?:者|は|:)*)?\\s*(${SEI})(${MEI})?\\s*$`);
// 「班長（佐藤）」「会長の佐藤」「佐藤へ」の形。1文字の名字は、役割のすぐあとだけ拾う
const ROLE = '(?:[会班係部課店組局園校院]長|会計|書記|理事|監事|幹事|顧問|代表|委員|役員|当番|担当|係|先生|前任|後任|隣|リーダー)(?:者)?', SEI2 = SEI.split('|').filter(x => x.length > 1).join('|'), SEI1 = SEI.split('|').filter(x => x.length === 1).join('');
const SHAPES = [`\\(\\s*(?:${SEI2})(${MEI})?\\s*\\)`, `${ROLE}(?:の|[(:・]| )?\\s*(?:${SEI2})(${MEI})?(?![一-龠々])`, `${ROLE}(?:の|[(:・])\\s*[${SEI1}](?=$|[)、。にへがはと])`, `(?<![一-龠々])(?:${SEI2})(${MEI})?へ(?=$|[)、。 ])`].map(x => new RegExp(x, 'g'));
const shaped = s => SHAPES.some(re => [...s.matchAll(re)].some(m => !PLACE.test(m[1] || '')));
const bareName = s => shaped(s) || bareWord(s), bareWord = s => { const m = ALONE.exec(s); return [...s.matchAll(BARE)].some(m => !PLACE.test(m[2] || '')) || !!m && !PLACE.test(m[2] || '') && (m[1].length > 1 || (m[2] || '').trim().length > 1); };
// 「北町2-3-4」の形。日付や「1-2回」「9-10時」「申込書5-1」「様式1-2」は除く
const ADDRESS = /〒|(?:^|[^\d-])\d{3}-\d{4}(?![\d-])|[\d一二三四五六七八九十]+丁目|\d+番地|\d+号室|(?![第約毎各書式号表図版棚紙票料項段列室章節編巻箱班組])[一-龠々ヶケ]\s?(?!(?:19|20)\d\d-)[1-9]\d{0,3}(?:-\d{1,4}){1,3}(?![\d-]|\s?(?:時|日|月|年|回|人|名|週|件|部|枚|個|本|分|円|班|章|冊|台|箱|組|割|か月|ヶ月|ページ|番目|%))|[ぁ-んァ-ヶー]\s?(?!(?:19|20)\d\d-)[1-9]\d{0,3}(?:-\d{1,4}){2,3}(?![\d-])/;
// 番号そのものと、鍵の置き場所を分ける。置き場所は、公開してよいかをたずねるだけ
const LOCK = '(?:金庫|鍵(?!盤)|カギ|ロッカー)', PLACED = '鍵の置き場所';
const SECRET = new RegExp(`パスワード|暗証|合言葉|ログイン|ID[:は]|口座|カード番号|(?:(?<![スッ])キ[ー-]|(?<!電話|郵便)番号|(?<![a-z])PIN|コード)\\s*(?:は|が|:|=)?\\s*[「"(]?[a-z\\d][a-z\\d-]{3,}|${LOCK}[^、。]*\\d(?!\\d*\\s?(?:本|個|つ|枚|人|名|台|階|時|日|月|年))`, 'i');
function risky(line) {
  const s = line.normalize('NFKC').replace(/[‐‑–—−ー](?=\d)/g, '-');
  return [/[\w.+-]+@[\w-]+\.[\w.-]+/.test(s) && 'メールアドレス', /(?:^|\D)0\d{1,4}[-() ]{0,2}\d{1,4}[-() ]{0,2}\d{3,4}(?!\d)/.test(s) && '電話番号', ADDRESS.test(s) && '住所',
    SECRET.test(s) ? '鍵や番号' : new RegExp(LOCK).test(s) && PLACED, (hasName(s) || bareName(s)) && '人の名前', /病気|入院|通院|持病|離婚|介護|妊娠|障害|障がい|生活保護|滞納|未納|家庭の事情/.test(s) && '体や家庭の事情', /苦情|クレーム|もめ(?:た|て|る|ごと)|トラブル|悪口|嫌い|文句|問題児|わがまま/.test(s) && '人を傷つけるかもしれない言葉'].filter(Boolean);
}

function save() { checked = false; $('#book').replaceChildren(); db.write(data); derived(); }
function pushUndo(label, fn) { undo.push({ label, fn }); if (undo.length > 30) undo.shift(); $('#undo').disabled = false; toast(label + '。', '元に戻す', doUndo); }
function doUndo() { const u = undo.pop(); if (!u) return; u.fn(); $('#undo').disabled = !undo.length; list(); save(); toast('元に戻しました。'); if ($('#undo').disabled) $('#add').focus(); else $('#undo').focus(); }
const idx = t => data.tasks.findIndex(x => x.id === t.id), q = (t, s) => $(`#t-${t.id} ${s}`);

function card(t) {
  const id = k => `${k}-${t.id}`, li = el('li', { id: 't-' + t.id }), body = el('div', { class: 'body', id: id('body') });
  const toggle = el('button', { type: 'button', class: 'open', 'aria-controls': id('body'), onclick: () => { opened.has(t.id) ? opened.delete(t.id) : opened.add(t.id); show(); } }, el('span', {}, el('b'), el('small')));
  const show = () => { const o = opened.has(t.id); toggle.setAttribute('aria-expanded', o); body.hidden = !o; if (o && !body.childNodes.length) fillBody(); };
  const head = () => {
    toggle.querySelector('b').textContent = title(t);
    const parts = [whenText(t, data.start), t.size, t.fate, t.ok !== OK[0] && '後任: ' + t.ok, used(t) && !t.why.trim() && '「なぜ」が空いています', used(t) && rest(t).length > 0 && 'あと: ' + rest(t).join('、')].filter(Boolean).join(' ／ ') || 'まだ書いていません';
    toggle.querySelector('small').replaceChildren(...parts.split(/(?<=[、／])/).map(x => x.length < 14 ? el('span', { class: 'nb' }, x) : x).flatMap(x => [x, el('wbr')]));
    for (const [b, w] of [[up, '上へ'], [down, '下へ']]) b.setAttribute('aria-label', `「${title(t)}」を${w}`);
  };
  const move = d => { const i = idx(t), j = i + d; if (j < 0 || j >= data.tasks.length) return; data.tasks.splice(j, 0, data.tasks.splice(i, 1)[0]); list(); save();
    pushUndo(`「${title(t).slice(0, 20)}」を動かしました`, () => { const c = idx(t); if (c >= 0) data.tasks.splice(Math.min(i, data.tasks.length - 1), 0, data.tasks.splice(c, 1)[0]); });
    const a = q(t, d < 0 ? '.up' : '.down'); (a.disabled ? q(t, d < 0 ? '.down' : '.up') : a).focus(); };
  const up = el('button', { type: 'button', class: 'mv up', onclick: () => move(-1) }, '↑'), down = el('button', { type: 'button', class: 'mv down', onclick: () => move(1) }, '↓');
  const edit = fn => { fn(); head(); save(); };
  const picks = (k, legend, opts, hint, none) => el('fieldset', {}, el('legend', {}, legend), hint && el('p', { class: 'hint' }, hint), el('div', { class: 'picks' }, (none ? ['', ...opts] : opts).map(o => el('label', {}, el('input', { type: 'radio', name: id(k), value: o, checked: t[k] === o, onchange: () => edit(() => { t[k] = o; stuck.hidden = t.ok !== OK[2]; }) }), el('span', {}, o || 'まだ決めない')))));
  let stuck = el('div');
  function fillBody() {
    const field = f => {
      const warn = el('ul', { class: 'notes', id: id('w' + f.k) }), input = f.one ? el('input', { type: 'text', autocomplete: 'off' }) : el('textarea', { rows: 3 });
      input.id = id(f.k); input.value = t[f.k]; input.setAttribute('aria-describedby', id('h' + f.k) + ' ' + id('w' + f.k));
      const look = () => { const r = f.k === 'ask' ? [...new Set(t.ask.split('\n').flatMap(risky))].filter(x => ['人の名前', '電話番号', 'メールアドレス'].includes(x)) : f.k === 'needs' ? risky(t.needs.replace(/\n/g, ' ')).filter(x => x === '鍵や番号') : [];
        const m = !r.length ? '' : f.k === 'ask' ? `${r.join('、')}が入っているようです。役割で書くと、人が代わっても使えます。` : '番号そのものは書かず、「どこで分かるか」だけを書いてください。'; if (warn.textContent !== m) warn.replaceChildren(...(m ? [el('li', {}, m)] : [])); };
      input.addEventListener('input', () => { edit(() => { t[f.k] = input.value; }); look(); }); look();
      return [el('label', { htmlFor: input.id }, f.t), el('p', { class: 'hint', id: id('h' + f.k) }, f.hint), input, warn];
    };
    const boxes = [], all = el('input', { type: 'checkbox', checked: t.months.length === 12 });
    const setM = m => edit(() => { t.months = m; boxes.forEach((b, i) => { b.checked = m.includes(order(data.start)[i]); }); all.checked = m.length === 12; });
    all.addEventListener('change', () => setM(all.checked ? order(1) : []));
    const months = el('fieldset', { class: 'mon' }, el('legend', {}, 'やる月'), el('div', { class: 'picks months' }, order(data.start).map(m => { const c = el('input', { type: 'checkbox', value: String(m), checked: t.months.includes(m), onchange: () => setM(c.checked ? [...t.months, m].sort((a, b) => a - b) : t.months.filter(x => x !== m)) }); boxes.push(c); return el('label', {}, c, el('span', {}, m + '月')); })), el('label', { class: 'check' }, all, el('span', {}, '毎月やる')));
    const ta = el('textarea', { id: id('stuck'), rows: 2, value: t.stuck, oninput: () => edit(() => { t.stuck = ta.value; }) });
    stuck.append(el('label', { htmlFor: ta.id }, 'どこで、つまずきましたか'), el('p', { class: 'hint' }, 'だれが、ではなく、どの文が分かりにくかったかを書きます。'), ta); stuck.hidden = t.ok !== OK[2];
    // 初めは大事な欄だけ。続きに記入があれば、開いて見せる
    const sub = el('div', { id: id('more') }, F.slice(4).flatMap(field),
      picks('size', '仕事の大きさ', SIZE, '15分で終わる、2時間かかる、月に1回続ける。どれにも入らないほど大きければ、仕事を2つに分けて書きます。', true),
      picks('fate', 'これから', FATE, '候補を挙げるだけです。やめるかどうかは、会で話して決めます。', true),
      picks('ok', '後任が、読んで説明できたか', OK, '後任に読んでもらい、「何を、なぜ、いつ」を自分の言葉で話してもらいます。人ではなく、この文章を確かめる欄です。'), stuck);
    const btn = el('button', { type: 'button', class: 'more', 'aria-controls': id('more'), onclick: () => { more.set(t.id, sub.hidden); fold(); } });
    const fold = () => { const o = more.get(t.id) ?? later(t); sub.hidden = !o; btn.setAttribute('aria-expanded', o); btn.textContent = o ? '続きをたたむ' : '続きを書く'; };
    const about = el('p', { class: 'hint', id: id('about') }, '必要なもの、聞く役割、大きさ、これから、後任の確認。あとからでもかまいません。'); btn.setAttribute('aria-describedby', about.id);
    more.set(t.id, more.get(t.id) ?? later(t)); fold();
    body.append(...F.slice(0, 3).flatMap(field), months, ...field(F[3]), btn, about, sub,
      el('div', { class: 'acts' }, el('button', { type: 'button', class: 'dup', onclick: dup }, '複製する'), el('button', { type: 'button', class: 'del danger', onclick: del }, 'この仕事を削除')));
  }
  const dup = () => { const c = { ...structuredClone(t), id: uid(), name: t.name.trim() ? t.name + '（写し）' : '', ok: OK[0], stuck: '' }; data.tasks.splice(idx(t) + 1, 0, c); opened.delete(t.id); opened.add(c.id); list(); save(); toast('複製しました。写しを開いています。'); $('#name-' + c.id).focus(); q(c, '.row').scrollIntoView({ block: 'start' }); };
  const del = () => { const i = idx(t); data.tasks.splice(i, 1); list(); save(); pushUndo(`「${title(t).slice(0, 20)}」を削除しました`, () => data.tasks.splice(Math.min(i, data.tasks.length), 0, t)); const n = data.tasks[i] || data.tasks[i - 1]; (n ? q(n, '.open') : $('#add')).focus(); };
  li.append(el('div', { class: 'row' }, toggle, up, down), body); li.head = head; head(); show();
  const i = idx(t); up.disabled = i === 0; down.disabled = i === data.tasks.length - 1;
  return li;
}
function list() { $('#tasks').replaceChildren(...data.tasks.map(card)); }
function calendar(d) {
  const all = d.tasks.filter(used), every = all.filter(t => t.months.length === 12), none = all.filter(t => !t.months.length), item = t => el('li', {}, title(t) + (t.when.trim() ? `（${t.when.trim()}）` : ''));
  const row = (h, ts) => el('tr', {}, el('th', { scope: 'row' }, h), el('td', {}, ts.length ? el('ul', {}, ts.map(item)) : el('span', { class: 'sub' }, 'なし')));
  if (!all.length) return el('p', { class: 'sub' }, '仕事を書いて月を選ぶと、ここに1年の予定が並びます。');
  return el('table', { class: 'cal' }, el('tbody', {}, every.length > 0 && row('毎月', every), order(d.start).map(m => row(m + '月', all.filter(t => t.months.length < 12 && t.months.includes(m)))), none.length > 0 && row('月は未定', none)));
}
const stops = d => d.tasks.filter(t => t.fate === FATE[2]);
const stopList = d => stops(d).length ? el('ul', { class: 'stop' }, stops(d).map(t => el('li', {}, `${title(t)}。わけ: ${t.why.trim() || 'まだ書いていません'}`))) : el('p', { class: 'sub' }, '「やめる候補」を選んだ仕事が、ここに並びます。');
function derived() {
  const u = data.tasks.filter(used), ok = u.filter(t => t.ok === OK[1]).length, w = u.filter(t => !t.why.trim()).length;
  $('#sum').textContent = u.length ? `書いた仕事は${u.length}件。後任が説明できたのは${ok}件。${w ? `「なぜ」が空いているのは${w}件。` : 'すべてに「なぜ」があります。'}` : 'まずはひとつ、休むといちばん困る仕事から書いてみてください。';
  $('#cal').replaceChildren(calendar(data)); $('#stop').replaceChildren(stopList(data));
}
function use(d) { data = d; undo = []; opened.clear(); more.clear(); if (d.tasks.length === 1) opened.add(d.tasks[0].id); $('#undo').disabled = true; for (const k of ['group', 'role', 'start']) $('#' + k).value = d[k]; checked = false; $('#book').replaceChildren(); list(); derived(); }

const rows = (t, s) => [['なぜ', t.why], ['いつ', whenText(t, s)], ['手順', t.steps], ['必要なもの', t.needs], ['困ったら聞く役割', t.ask], ['大きさ', t.size], ['これから', t.fate], ['後任の確認', t.ok + (t.ok === OK[2] && t.stuck.trim() ? '\n' + t.stuck.trim() : '')]].map(([a, b]) => [a, b.trim()]);
// 書いた欄だけを並べ、空いた欄は1行にまとめる
const packed = (t, s) => { const r = rows(t, s), no = r.filter(x => !x[1]).map(x => x[0]); return [...r.filter(x => x[1]), ...(no.length ? [['未記入', no.join('、')]] : [])]; };
const bookTitle = d => [d.group.trim(), d.role.trim(), 'わけまで引き継ぎ帖'].filter(Boolean).join(' ');
function book(d, sample) {
  const ts = d.tasks.filter(used);
  return [sample && el('p', { class: 'mark' }, '見本'), el('p', { class: 't' }, el('b', {}, bookTitle(d))), !sample && el('p', { class: 'sub' }, `${today().replace(/-/g, '/')} 時点`),
    ts.map((t, i) => el('div', { class: 'task keep' }, el('h3', {}, `${i + 1}. ${title(t)}`), el('dl', {}, packed(t, d.start).map(([a, b]) => el('div', {}, el('dt', { class: a === '未記入' && 'none' }, a), el('dd', { class: a === 'なぜ' ? 'why' : a === '未記入' && 'none' }, b)))))),
    el('div', { class: 'keep' }, el('h4', {}, '年間カレンダー'), calendar(d)), stops(d).length > 0 && el('div', { class: 'keep' }, el('h4', {}, 'やめる候補'), el('p', {}, 'やめるかどうかは、会で話して決めます。'), stopList(d))].flat().filter(Boolean);
}
const bothText = () => {
  const d = data, L = ['■ ' + bookTitle(d)], H = el('div', {}, el('h1', {}, bookTitle(d))), br = s => s.split('\n').flatMap((x, i) => i ? [el('br'), x] : [x]);
  const add = (h, b) => { L.push('', '■ ' + h, ...b); H.append(el('h2', {}, h)); };
  d.tasks.filter(used).forEach((t, i) => { const r = packed(t, d.start); add(`${i + 1}. ${title(t)}`, r.flatMap(([a, b]) => ['【' + a + '】', b])); for (const [a, b] of r) H.append(el('h3', {}, a), el('p', {}, br(b))); });
  const c = [...calendar(d).querySelectorAll('tr')].map(r => [r.cells[0].textContent, [...r.cells[1].querySelectorAll('li')].map(x => x.textContent).join('、') || 'なし']);
  add('年間カレンダー', c.map(x => x.join(': '))); H.append(el('ul', {}, c.map(x => el('li', {}, x.join(': ')))));
  if (stops(d).length) { const s = stops(d).map(t => `${title(t)}。わけ: ${t.why.trim() || 'まだ書いていません'}`); add('やめる候補', s.map(x => '・' + x)); H.append(el('ul', {}, s.map(x => el('li', {}, x)))); }
  return [L.join('\n') + '\n', H.innerHTML];
};
// 表計算ソフトが式と読み違えないよう、記号で始まる文字には ' を付ける
const cell = v => '"' + (/^\s*[=+\-@＝＋－＠]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"';
const csv = () => '\ufeff' + [['番号', '何を', 'なぜ', 'やる月', 'いつ', '手順', '必要なもの', '困ったら聞く役割', '大きさ', 'これから', '後任の確認', 'つまずいたところ'], ...data.tasks.filter(used).map((t, i) => [String(i + 1), t.name, t.why, monthText(t, data.start), t.when, t.steps, t.needs, t.ask, t.size, t.fate, t.ok, t.ok === OK[2] ? t.stuck : ''])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';

// 出す前に、すべての行を見せて、困る行を帖から消す
async function check(verb) {
  if (!data.tasks.some(used)) { await ask('まだ仕事がありません', say('仕事をひとつ書いてから、もう一度押してください。'), [['閉じる', true]]); return false; }
  if (checked) return true;
  const L = []; for (const [o, ks, name] of [[data, [['group', '会の名前'], ['role', '引き継ぐ役割']], ''], ...data.tasks.filter(used).map(t => [t, [...F.map(f => [f.k, f.t]), ...(t.ok === OK[2] ? [['stuck', 'つまずいたところ']] : [])], title(t)])]) for (const [k, label] of ks) o[k].split('\n').forEach((s, i) => { if (s.trim()) L.push({ o, k, i, s, at: [name, label].filter(Boolean).join(' / '), r: risky(s) }); });
  const why = r => { const a = r.filter(x => x !== PLACED); return (a.length ? `。${a.join('、')}かもしれません` : '') + (r.includes(PLACED) ? '。鍵や番号。公開してよい場所か確かめてください' : ''); };
  const line = x => el('li', {}, el('label', { class: 'check' }, el('input', { type: 'checkbox', onchange: e => { x.cut = e.target.checked; upd(); } }), el('span', {}, x.s, el('small', {}, (x.at + why(x.r)).split(/(?<=。)/).map(w => el('span', { class: 'c' }, w))))));
  const hot = L.filter(x => x.r.length), rest = L.filter(x => !x.r.length), seen = el('input', { type: 'checkbox', id: 'seen', onchange: () => upd() }); let go;
  const upd = () => { const n = L.filter(x => x.cut).length; go.disabled = !seen.checked; go.textContent = n ? `${n}行を消して、${verb}` : `このまま${verb}`; };
  const ok = await ask('読まれて困る行はありませんか', [say('印を付けた行を、引き継ぎ帖から消します。人の名前、連絡先、番号、事情や悪口が目安です。'),
    say('敬称のない名前は、見落とすことがあります。最後は目で確かめてください。', { class: 'warn' }),
    hot.length > 0 && [el('h3', {}, `先に見てほしい行（${hot.length}）`), el('ul', { class: 'lines hot' }, hot.map(line))], el('h3', {}, hot.length ? 'ほかの行' : `すべての行（${rest.length}）`), el('ul', { class: 'lines' }, rest.map(line))].flat().filter(Boolean), [['このまま', true, 'go'], ['戻って直す', null]], d => { go = d.querySelector('.go'); upd(); },
    el('label', { class: 'check seen' }, seen, el('span', {}, el('b', {}, '全部の行に目を通しました'), ' ', el('small', {}, `印を付けると、${verb.replace('する', 'できます')}`))));
  if (!ok) return false;
  const cut = L.filter(x => x.cut);
  if (cut.length) {
    const ch = []; for (const x of cut) { let c = ch.find(c => c.o === x.o && c.k === x.k); if (!c) ch.push(c = { o: x.o, k: x.k, was: x.o[x.k], n: new Set() }); c.n.add(x.i); }
    for (const c of ch) { c.now = c.was.split('\n').filter((_, i) => !c.n.has(i)).join('\n'); c.o[c.k] = c.now; }
    const sync = () => { $('#group').value = data.group; $('#role').value = data.role; };
    sync(); list(); save();
    pushUndo(`${cut.length}行を消しました`, () => { for (const c of ch) c.o[c.k] = c.o[c.k] === c.now ? c.was : [c.o[c.k], ...c.was.split('\n').filter((_, i) => c.n.has(i))].filter(Boolean).join(F.find(f => f.k === c.k)?.one || c.o === data ? ' ' : '\n'); sync(); });
  }
  checked = true; return true;
}
const out = $('#book'), PAGE = 262 * 96 / 25.4;
// 紙に中身を入れる。1ページに収まるまとまり(.keep)は割らずに次へ送り、収まらない長いものだけ割れるようにする
function put(kids) {
  out.replaceChildren(...kids); const m = el('div', { class: 'book sheet measure' }, [...out.cloneNode(true).childNodes]), c = el('div', { class: 'clip', 'aria-hidden': 'true' }, m); document.body.append(c);
  const top = m.getBoundingClientRect().top, real = out.querySelectorAll('.keep');
  m.querySelectorAll('.keep').forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.height > PAGE - (i ? 0 : r.top - top)) real[i].classList.remove('keep'); }); c.remove();
}
const ready = async kids => { put(kids()); await document.fonts?.ready; put(kids()); await new Promise(r => setTimeout(r, 60)); };
$('#print').onclick = async () => { if (await check('印刷する')) { await ready(() => book(data)); print(); } };
$('#copy').onclick = async () => { if (await check('コピーする')) await copy(...bothText()); };
$('#csv').onclick = async () => { if (await check('保存する')) { download(`引き継ぎ帖_${today()}.csv`, csv(), 'text/csv;charset=utf-8'); toast('CSVを保存しました。'); } };
let hand = false;
// 白紙。月は印を付けるだけ、手順の欄をいちばん広く取る
const HAND = { name: 14, why: 28, when: 12, steps: 112, needs: 24, ask: 14 }, boxes = a => a.map(x => '□ ' + x).join('　');
$('#blank').onclick = async () => { hand = true; const line = (t, h, v) => el('div', { style: `--h:${h}mm` }, el('dt', {}, t), el('dd', {}, v));
  await ready(() => [el('p', { class: 't' }, 'わけまで引き継ぎ帖'), el('dl', { class: 'hand' }, F.flatMap(f => [line(f.t, HAND[f.k]), f.k === 'when' && line('やる月', 0, boxes(order(data.start).slice(0, 6).map(m => m + '月')) + '\n' + boxes(order(data.start).slice(6).map(m => m + '月')))]), [['大きさ', SIZE], ['これから', FATE], ['後任の確認', OK]].map(([a, b]) => line(a, 0, boxes(b))))]); print(); };
// ブラウザのメニューから直接印刷したときも、確かめる前の中身は紙に出さない
addEventListener('beforeprint', () => { if (hand) return; put((checked ? book(data) : [el('p', {}, '読まれて困る行を確かめてから印刷します。画面の「確かめて印刷」を押してください。')])); });
addEventListener('afterprint', () => { hand = false; });

$('#start').append(...order(1).map(m => el('option', { value: String(m) }, m + '月')));
for (const k of ['group', 'role']) $('#' + k).addEventListener('input', e => { data[k] = e.target.value; save(); });
$('#start').addEventListener('change', e => { data.start = +e.target.value; list(); save(); });
$('#add').onclick = () => { const t = newTask(); data.tasks.push(t); opened.clear(); opened.add(t.id); list(); save(); $('#name-' + t.id).focus(); q(t, '.row').scrollIntoView({ block: 'start' }); };
$('#undo').onclick = doUndo;
$('#sample').onclick = () => ask('見本', [say('架空の町内会の記入例です。あなたの記入には入りません。'), el('div', { class: 'book' }, book(SAMPLE, true))], [['見本を閉じる', true, 'go']]);
$('#save').onclick = () => { const d = structuredClone(data); for (const t of d.tasks) delete t.id; download(`引き継ぎ帖の控え_${today()}.json`, JSON.stringify({ kind: 'nadara-hikitsugi', v: 1, data: d }, null, 2), 'application/json'); toast('控えを保存しました。'); };
$('#load').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  let o; try { o = await readFile(e.target); if (!o) return; if (o.kind !== 'nadara-hikitsugi' || !Array.isArray(o.data?.tasks)) throw 0; } catch { return void ask('読み込めませんでした', say('「わけまで引き継ぎ帖」で保存した控え（.json）を選んでください。いまの記入は、そのまま残っています。'), [['閉じる', true]]); }
  if (written(data) && !await ask('控えを読み込みますか', say('いま書いてある内容は、控えの内容に置きかわります。'), [['読み込む', true, 'go'], ['やめる', null]])) return;
  use(clean(o.data)); db.write(data); toast('控えを読み込みました。');
};
$('#clear').onclick = async () => { if (await ask('すべて消しますか', say('この端末に残っている記入を消します。元には戻せません。'), [['すべて消す', true, 'danger'], ['やめる', null]])) { use(empty()); db.clear(); toast('すべて消しました。'); } };
const first = db.read(); use(first ? clean(first) : empty());
// 動いた印。遅れて動いたときは、開き方の知らせを消す
document.documentElement.dataset.ready = '1'; $('#noapp').hidden = true;
