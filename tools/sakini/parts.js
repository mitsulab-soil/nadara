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

// 人の名前、電話番号、メールアドレスらしい行の目印。見落としはあるので、最後は人が見る
const NAME = /([一-龠々ァ-ヶー]{1,8})(?:さん|くん|君|ちゃん|様(?![子式々相])|氏(?![名子]))/g, NOTNAME = /(?:皆|客|者|員|長|屋|主|同|仕|模|多|護|親|係|会|番|方|店|先|婦|司|父|母|兄|姉|弟|妹|孫|神|王|仏|諸|殿|奥|嫁|組|社|園|課|班|パパ|ママ|ドクター|ボランティア|スタッフ|リーダー|メンバー|人|学生|^子)$/;
const hasName = s => [...s.matchAll(NAME)].some(m => !NOTNAME.test(m[1]));
// 敬称のない名前は、よくある名字と、連絡や自宅を表す言葉の組み合わせで拾う。「石川県に聞く」「中村公園」などは除く
const SEI = '佐藤|鈴木|高橋|田中|伊藤|渡辺|渡邊|渡部|山本|中村|小林|加藤|吉田|山田|佐々木|山口|松本|井上|木村|斎藤|斉藤|齋藤|清水|山崎|池田|橋本|阿部|安部|石川|山下|中島|石井|小川|前田|岡田|長谷川|藤田|後藤|近藤|村上|遠藤|青木|坂本|福田|太田|西村|藤井|金子|岡本|藤原|中野|三浦|原田|中川|松田|竹内|小野|田村|中山|和田|石田|森田|上田|内田|柴田|酒井|宮崎|横山|高木|安藤|宮本|大野|小島|工藤|谷口|今井|高田|増田|丸山|杉山|村田|大塚|新井|荒井|小山|平野|藤本|河野|上野|野口|武田|松井|千葉|菅原|岩崎|久保|木下|佐野|野村|松尾|菊地|菊池|市川|杉本|古川|大西|島田|水野|桜井|高野|吉川|山内|西田|西川|飯田|北村|福島|安田|中田|川口|平田|川崎|本田|久保田|黒田|大和田|星野|熊谷|関口|吉村|岩田|中西|服部|樋口|川上|永井|松岡|田口|本間|秋山|石原|馬場|大久保|野崎|小松|菅野|松下|大橋|荒木|大谷|小沢|浅野|黒木|川村|永田|大川|片山|堀|関|東|林|森';
const MEI = '[ \\u3000]?(?:[一-龠々]{1,3}|[ぁ-ん]{2,4}|[ァ-ヶー]{2,4})', PLACE = /[県市町村区郡都府駅方園署校学店会社係館院局所課部組班長員役者業銀港城寺川橋口側門]/;
const BARE = new RegExp(`(?<![一-龠々])(${SEI})(${MEI})??(?:(?:へ|に|から|まで|と)(?:は|も)?[、 ]?(?:直接|先に|必ず|すぐ)?(?:ご|お)?(?:連絡|電話|メール|聞|訊|尋|たず|相談|頼|依頼|渡|預|返|伝|届|報告|確認|願)|宅|の(?:携帯|電話|連絡先|家|自宅|住所|メール))`, 'g'), ALONE = new RegExp(`^(?:.*(?:担当|連絡先|窓口)(?:者|は|:)*)?\\s*(${SEI})(${MEI})?\\s*$`);
// 「班長（佐藤）」「会長の佐藤」「佐藤へ」「渡辺（会計）」「木村が持つ」の形。1文字の名字は、役割のすぐあとだけ拾う
const ROLE = '(?:事務局|[会班係部課店組局園校院]長|会計|書記|理事|監事|幹事|顧問|代表|委員|役員|当番|担当|係|先生|前任|後任|隣|リーダー)(?:者)?', SEI2 = SEI.split('|').filter(x => x.length > 1).join('|'), SEI1 = SEI.split('|').filter(x => x.length === 1).join('');
const SHAPES = [`\\(\\s*(?:${SEI2})(${MEI})?\\s*\\)`, `${ROLE}(?:の|[(:・]| )?\\s*(?:${SEI2})(${MEI})?(?![一-龠々])`, `${ROLE}(?:の|[(:・])\\s*[${SEI1}](?=$|[)、。にへがはと])`, `(?<![一-龠々])(?:${SEI2})(${MEI})?へ(?=$|[)、。 ])`,
  `(?<![一-龠々])(?:${SEI2})(${MEI})?\\s*\\(\\s*[^()]{0,6}${ROLE}(?:係|担当|補佐)?\\s*\\)`, `(?<![一-龠々ぁ-んァ-ヶー])[${SEI1}]\\s*\\(\\s*${ROLE}(?:係|担当|補佐)?\\s*\\)`,
  `(?<![一-龠々])(?:${SEI2})(${MEI})?が(?:[^、。]{1,8}を)?(?:持つ|持って|持ち|管理|保管|担当)`].map(x => new RegExp(x, 'g'));
const shaped = s => SHAPES.some(re => [...s.matchAll(re)].some(m => !PLACE.test(m[1] || '')));
const bareName = s => shaped(s) || bareWord(s), bareWord = s => { const m = ALONE.exec(s); return [...s.matchAll(BARE)].some(m => !PLACE.test(m[2] || '')) || !!m && !PLACE.test(m[2] || '') && (m[1].length > 1 || (m[2] || '').trim().length > 1); };
// 全角と半角、いろいろな横線をそろえてから調べる
export const flat = s => s.normalize('NFKC').replace(/[‐‑–—−ー](?=\d)/g, '-');
export const isMail = s => /[\w.+-]+@[\w-]+\.[\w.-]+/.test(s), isPhone = s => /(?:^|\D)0\d{1,4}[-() ]{0,2}\d{1,4}[-() ]{0,2}\d{3,4}(?!\d)/.test(s), isName = s => hasName(s) || bareName(s);
export const contacts = t => { const L = t.split('\n').map(flat); return [L.some(isName) && '人の名前', L.some(isPhone) && '電話番号', L.some(isMail) && 'メールアドレス'].filter(Boolean); };
