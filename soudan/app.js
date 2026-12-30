import { contacts } from '../tools/sakini/parts.js';
const $ = i => document.getElementById(i), KEY = 'nadara-soudan-1', F = { stop1: 600, kind: 20, num: 5, who: 600, keep: 600, when: 100, cost: 40 };
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const SV = ['名前のない仕事さがし（33,000円）', 'AIに任せる線引き（44,000円）', '小さな道具をひとつ（AIなし55,000円・AIあり132,000円）', 'わけまで引き継ぎ帖（30,000円）'], GROUP = ['PTA', '町内会', 'NPO', 'サークル'];
const U = {
  labor: ['総合労働相談コーナー（厚生労働省）', 'https://www.mhlw.go.jp/general/seido/chihou/kaiketu/soudan.html', '職場のいじめ、嫌がらせ、解雇、労働条件など。近くの窓口を探せます。'],
  report: ['公益通報者保護制度相談ダイヤル（消費者庁）', 'https://www.caa.go.jp/policies/policy/consumer_partnerships/whisleblower_protection_system/contact/', '通報の制度や、通報先の探し方を聞けます。通報そのものを受け付ける窓口ではありません。'],
  heart: ['まもろうよ こころ（厚生労働省）', 'https://www.mhlw.go.jp/mamorouyokokoro/', 'つらい気持ちを、電話やSNSで話せる窓口を探せます。'],
  police: ['相談の取扱い等（警察庁）', 'https://www.npa.go.jp/bureau/soumu/soudan/index.html', '急ぎではない、安全についての相談先の案内です。'],
  dv: ['DV相談について（内閣府）', 'https://www.gender.go.jp/policy/no_violence/dv_navi/index.html', '配偶者や恋人からの暴力について相談できる窓口の案内です。'],
  law: ['法テラス', 'https://www.houterasu.or.jp/', '法律の困りごとに合う制度や、相談先を探せます。'],
  tax: ['税についての相談窓口（国税庁）', 'https://www.nta.go.jp/taxes/shiraberu/shirabekata/9200.htm', '国の税金についての相談先を探せます。']
};
// 言葉の強さは3段階。語の一致だけでは漏れるので、画面の上に「扱わない相談」と窓口をいつも出しておく
// core: どんな書き方でも受けない / mid: 「いじめ防止の当番」のように仕事の名前なら、印を付けて続けられる / soft: 印を付ければ続けられる
const NG = [
  { n: '心身の危険', em: 1, u: ['heart', 'police', 'dv'],
    core: /死にたい|(?<!必)死のう(?!ち)|死んだ(方|ほう)が|自殺|消えてしまいたい|消えたい(?!つ[もかのま])|生きて(い)?たくない|自傷|リストカット|(飛び?|とび)(降|お)り(たい|よう)|しにたい(?!して|する|した|へん|おう|せつ)|シニタイ|(?<!と)ころされ|首を(吊|つ)(る|り|っ|ろう)|死んでしま(いたい|おう)|死んじゃ(いたい|おう)|死ぬしかな|いなくな(り|ってしまい)たい|(?<!虫を)殺すと|殺され|殺してやる/,
    mid: /暴力|暴行|(?<!書き)殴(ら|る|っ|り(?!書))|(?<![書か]き)なぐ(られ|る|って|った)|(人|子|子ども|子供|妻|夫|親)を(叩|たた)(く|い)|叩かれ|(夫|妻|親|彼|上司|先輩|人|客|に)たたかれ|(?<!(ボール|球|玉|缶|石)を)蹴(ら|る|っ|り)|首を絞め|脅さ|脅迫|虐待|監禁|ストーカー|つきまと|命の危険|身の危険|過労死|(?<![a-z])dv(?![a-z])|うつ病|(?<!憂)鬱|限界で倒れ|(眠|寝)(れ|られ)(ない|なく|ず|ません)|ねむれな|涙が止まら/,
    soft: /死にそう|生きるの(が|に|は|も)(疲|つか)れ|楽になりたい|物を投げ(つけ)?られ|つら(い|くて|く、|すぎ)|辛(い|くて|く、|すぎ)|(行く|行き|いく)のが(怖|こわ)|(会社|職場|仕事|学校)に(行|い)きたくな|もう限界|泣いてい?(る|ます)|毎日泣|(夫|妻|父|母|親|彼|彼女|上司|先輩|店長|社長)が[^。]{0,3}(怖|こわ)(い|く)|(人|子|子ども|子供|妻|夫|親)をぶ(つ(?![かけ])|た|って)/ },
  { n: 'ハラスメント', u: ['labor', 'law'],
    mid: /ハラスメント|(パワ|セク|マタ|モラ|カス|アカ)ハラ|いじめ|イジメ|嫌がらせ|いやがらせ|暴言|怒鳴られ|どなられ|罵|人格を否定|仲間(外|はず)れ|(体|身体|お?尻|おしり|胸|太もも)(を(触(?!診)|さわ[らるっり])|に(触|さわ)られ)/,
    soft: /(?<![理感個男女活野相属弾中慢急知定特適同異両母父酸惰習毒悪陽陰公])性的|無視(され|する|して)|怒鳴(る|って|り)|どな(る|って)|土下座|セクシャル|セクシュアル/ },
  { n: '法令違反の通報', u: ['report', 'labor'],
    mid: /内部告発|告発|公益通報|内部通報|通報したい|違法|法令違反|法律違反|横領|着服|粉飾|脱税|不正(?!確|解)|隠蔽|隠ぺい|改ざん|裏金|賄賂|(金|経費|会費|費用|売上|予算|預金).{0,6}(使い込|つかいこ|盗)/,
    soft: /使い込|(帳簿|領収書|会計).{0,10}(偽造|水増し)|(金(?!曜)|経費|会費|費用|売上|予算|預金|帳簿|領収書|会計).{0,10}(勝手に(使|つか)|私的に(使|つか)|ごまか[しすさ]|抜いて)|(勝手に|私的に).{0,6}(金(?!曜)|経費|会費|費用|売上|予算|預金)を.{0,4}(使|つか)/ },
  { n: '相続', u: ['law', 'tax'], soft: /相続|遺産|遺言|(土地|実家|財産|不動産|預金|貯金).{0,12}(分け|わける|わけた|わけ方|名義(変更|を(変|書き?換)))|(親|父|母|祖父|祖母|夫|妻|兄|姉|弟|妹|亡くな).{0,12}(土地|実家|家|財産|不動産|預金|貯金).{0,12}名義/ },
  { n: '税の判断', u: ['tax'], soft: /税金|節税|税務|確定申告|所得税|法人税|消費税|贈与税/ },
  { n: '法律の判断', u: ['law'], soft: /訴訟|裁判|弁護士|損害賠償|慰謝料|示談|離婚|訴え(る|たい|られ)|法的|法律/ },
  { n: '労務の判断', u: ['labor'],
    soft: /解雇|クビに|(辞め|やめ)させ(られ|てもらえ|てくれ)|残業代|サービス残業|サビ残|(ただ|タダ)働き|(賃金|給料|給与|手当|時給|バイト代).{0,8}(払われ|払って(くれ|もらえ)|未払|出な|もらえな|もら(って|えて)い?(ない|ません))|未払い賃金|(?<!(会費|町費|参加費|利用料|使用料|手数料|料金|代金|家賃|月謝|寄付金?|集金)[^。]{0,6})払われ(ない|ず|ません|て(い)?ない|て(い)?ません)|有給.{0,6}(取れな|とれな|取らせ|使えな)|就業規則|退職勧(告|奨)|懲戒|労災|労働基準|労務/ }
];
const JOB = /^[\p{Script=Han}\p{Script=Katakana}ーの・]{0,10}?(防止|予防|対策|追放|撲滅|見回り|見守り|巡回|パトロール|研修|講習|講座|教室|訓練|啓発|ポスター|チラシ|掲示|アンケート|調査|窓口|相談員|相談会|委員会|検知|監視|検査|点検|チェック)/u;
const all = (re, t) => re ? [...t.matchAll(new RegExp(re.source, 'gu'))] : [];
const scan = t => NG.map(x => { const c = all(x.core, t), m = all(x.mid, t), s = all(x.soft, t); return { ...x, w: [...c, ...m, ...s].map(y => y[0]), hard: c.length > 0 || m.some(y => !JOB.test(t.slice(y.index + y[0].length))) }; }).filter(x => x.w.length);
const norm = t => t.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const cut = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
const people = v => /^\d{1,4}$/.test(v) && +v > 0 ? String(+v) : ''; // 人数は1〜9999の整数だけ
const blank = () => ({ ...Object.fromEntries(Object.keys(F).map(k => [k, ''])), sv: [], ok: '' });
function clean(d) { const s = blank(); if (!d || typeof d !== 'object') return s; for (const k in F) s[k] = cut(d[k], F[k]); s.num = people(s.num); if (Array.isArray(d.sv)) s.sv = [0, 1, 2, 3].filter(i => d.sv.includes(i)); s.ok = cut(d.ok, 200); return s; }
const sample = () => clean({ stop1: '会計の担当が休むと、集金と支払いが止まります。行事の備品の置き場所も、同じ人しか知りません。', kind: '町内会', num: '40', who: '会計の担当、次の役員、集金に来てもらっている高齢の世帯。まだ話していないのは、次の役員です。', keep: '高齢の世帯には、これまでどおり家まで集金に行くこと。通帳を2人で確かめること。', when: '2月から。週末の午前がよい', cost: '30,000円まで', sv: [3] });
let real = blank(), S, demo = false, was = '', mark = '';
try { real = clean(JSON.parse(localStorage.getItem(KEY))); } catch { } S = real;
const save = () => { if (!demo) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { $('wm').textContent = 'この端末には保存できませんでした。閉じる前に、メモをコピーしてください。'; } };
const say = t => { $('msg').textContent = ''; requestAnimationFrame(() => { $('msg').textContent = t; }); };

// 画面の文章と印刷の紙は、同じ中身から作る
function parts() {
  const v = x => x.trim() || '（まだ書いていません）';
  return [['だれが休むと、何が止まるか', v(S.stop1)], ['集まりの種類と人数', `${S.kind || '種類はまだ選んでいません'}、${S.num ? `約${S.num}人` : '人数はまだ書いていません'}`], ['影響を受ける人', v(S.who)], ['残したい段差', v(S.keep)], ['希望の時期', v(S.when)], ['予算', v(S.cost)], ['関係しそうなサービス', S.sv.length ? S.sv.map(i => '・' + SV[i]).join('\n') : 'まだ分かりません']];
}
const title = () => demo ? '【見本】相談メモ' : '相談メモ', memo = () => [title(), ...parts().flatMap(([a, b]) => ['', '■ ' + a, b])].join('\n');
function paper(on) {
  const L = on ? parts() : [], rows = L.reduce((n, x) => n + x[1].split('\n').reduce((m, l) => m + Math.ceil(l.length / 44 || 1), 0), 0);
  $('paper').className = rows > 24 ? 'long' : '';
  $('paper').replaceChildren(el('h1', { textContent: title() }), ...(on ? L.flatMap(([a, b]) => [el('h2', { textContent: a }), el('p', { textContent: b })]) : [el('p', { textContent: 'メモは、まだできていません。' })]));
}
function fit() { // 選んだ集まりと合わないときだけ、ひとこと添える
  const m = [], g = GROUP.includes(S.kind);
  if (S.sv.includes(3) && S.kind && !g && S.kind !== 'そのほか') m.push('「わけまで引き継ぎ帖」は、PTA、町内会、NPO、サークル向けです。会社やお店には「名前のない仕事さがし」が近いです。');
  if (S.sv.includes(2) && !S.sv.includes(0) && !S.sv.includes(1)) m.push('「小さな道具をひとつ」は、「名前のない仕事さがし」か「AIに任せる線引き」を終えた方が頼めます。');
  if (S.sv.includes(1) && g) m.push('「AIに任せる線引き」は、AIを使い始めた10〜50人の会社向けです。');
  $('sn').textContent = m.join('');
}
function contact() {
  const c = typeof window.NADARA_CONTACT === 'string' ? window.NADARA_CONTACT.trim() : '', b = $('send'); let u = null;
  if (/^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(c)) b.replaceChildren(el('p', { textContent: '上の「コピーする」を押してから、次の宛先のメールに貼り付けて送ってください。返信は2営業日以内です。' }), el('p', {}, el('a', { href: 'mailto:' + c, textContent: c })));
  else { try { u = new URL(c); } catch { } if (u && u.protocol === 'https:') b.replaceChildren(el('p', { textContent: '上の「コピーする」を押してから、次の受付ページに貼り付けて送ってください。返信は2営業日以内です。' }), el('p', {}, el('a', { href: u.href, textContent: '受付ページを開く', rel: 'noopener noreferrer' }))); else b.replaceChildren(el('p', { textContent: '受付準備中。メモは手元に保存してください。' })); }
  if (b.querySelector('a')) $('state').textContent = 'めやすは10分。内容は自動では送られません。'; // 送り先があるときは、冒頭の「受付準備中」を外す
}
const links = ks => ks.map(k => el('li', {}, el('a', { href: U[k][1], textContent: U[k][0], rel: 'noopener noreferrer' }), el('br'), U[k][2]));
// 名前や連絡先らしい言葉があれば、その欄の下で知らせる。メモは止めない
const WHOS = ['stop1', 'who', 'keep', 'when'];
for (const k of WHOS) $(k).after(el('p', { id: 'c-' + k, className: 'warn', role: 'status' }));
function flagWho() { for (const k of WHOS) { const c = contacts(S[k]), t = c.length ? `${c.join('、')}が入っているようです。「会計の担当」のように、役割で書いてください。` : ''; if ($('c-' + k).textContent !== t) $('c-' + k).textContent = t; } }
function check() {
  flagWho();
  const t = norm(['stop1', 'who', 'keep', 'when'].map(k => S[k]).join('。')), hit = scan(t), hard = hit.some(x => x.hard), names = hit.map(x => x.n).join('、'), sig = [...new Set(hit.flatMap(x => x.w))].sort().join('、').slice(0, 200);
  if (S.ok && S.ok !== sig) S.ok = ''; // 別の言葉が増えたら、確かめ直す
  const block = hit.length && (hard || !S.ok);
  $('stop').hidden = !hit.length; $('okw').hidden = hard; $('okc').checked = !!S.ok && !hard;
  if (hit.length) {
    $('sth').textContent = block ? 'ここでは扱えません' : 'この相談そのものは、ここでは扱えません'; $('stw').textContent = `「${names}」に当たるかもしれない言葉があります。この相談は、なだらでは受けていません。`; $('em').hidden = !hit.some(x => x.em);
    $('okn').textContent = hard ? 'その部分を消すと、残りの内容でメモを作れます。書いた内容は、どこにも送られていません。' : 'その部分を消すか、上に印を付けると、メモを作れます。';
    if (was !== names) $('stl').replaceChildren(...links([...new Set(hit.flatMap(x => x.u))]));
  }
  if (was !== names) $('live').textContent = hit.length ? `ここでは扱えません。「${names}」に当たるかもしれない言葉があります。書いた欄のすぐ下に、相談先の案内があります。` : ''; was = names; mark = sig;
  $('memo').hidden = !!block; const has = !!S.stop1.trim(); $('empty').hidden = has; $('made').hidden = !has; $('out').value = has && !block ? memo() : ''; paper(has && !block);
  $('out').style.height = 'auto'; $('out').style.height = $('out').scrollHeight + 4 + 'px';
  place(hit.length ? hit : null);
}
// 案内は、その言葉を書いた欄のすぐ下に出す。入力中の欄は動かさない
function place(hit) { if (!hit) return; const k = ['stop1', 'who', 'keep', 'when'].find(k => scan(norm(S[k])).length) || 'when'; if ($(k).nextElementSibling !== $('stop')) $(k).after($('stop')); }
function draw() { for (const k in F) $(k).value = S[k]; document.querySelectorAll('#svl input').forEach((c, i) => { c.checked = S.sv.includes(i); }); $('demo').hidden = !demo; $('demoOn').hidden = demo; $('wipe').disabled = demo; $('msg').textContent = $('wm').textContent = $('nm').textContent = ''; fit(); check(); }
$('svl').append(...SV.map((t, i) => el('label', { className: 'chk' }, el('input', { type: 'checkbox', value: i }), t)));
$('f').onsubmit = e => e.preventDefault();
$('f').oninput = e => { const t = e.target; if (t.id === 'num') { S.num = people(t.value); $('nm').textContent = (t.value || t.validity.badInput) && !S.num ? '人数は、1から9999までの整数で入れてください。' : ''; } else if (t.id in F) S[t.id] = t.value.slice(0, F[t.id]); else if (t.closest('#svl')) S.sv = [...document.querySelectorAll('#svl input:checked')].map(x => +x.value); else return; $('msg').textContent = ''; fit(); check(); save(); };
$('num').onchange = () => { $('num').value = S.num; };
$('okc').onchange = () => { S.ok = $('okc').checked ? mark : ''; check(); save(); };
$('demoOn').onclick = () => { demo = true; S = sample(); draw(); $('demoOff').focus(); };
$('demoOff').onclick = () => { demo = false; S = real; draw(); $('demoOn').focus(); };
$('cp').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText($('out').value); ok = true; } catch { $('out').focus(); $('out').select(); try { ok = document.execCommand('copy'); } catch { } } say(ok ? 'コピーしました。' : '文章を長押しして、コピーしてください。'); };
$('pt').onclick = () => window.print();
$('dl').onclick = () => { const u = URL.createObjectURL(new Blob(['\ufeff' + $('out').value], { type: 'text/plain;charset=utf-8' })); el('a', { href: u, download: demo ? '相談メモ_見本.txt' : '相談メモ.txt' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); say('保存しました。'); };
$('wipe').onclick = () => { if (!confirm('相談メモの記入を、すべて消しますか。元には戻せません。')) return; try { localStorage.removeItem(KEY); } catch { } S = real = blank(); draw(); $('wm').textContent = 'この端末から、すべて消しました。'; };
addEventListener('storage', e => { if (e.key !== KEY && e.key !== null) return; try { real = clean(JSON.parse(localStorage.getItem(KEY))); } catch { real = blank(); } if (!demo) { S = real; draw(); } });
$('all').append(...links(Object.keys(U))); contact(); draw();
// 展示などから窓口を見に来た時は、一覧を開いておく
const toList = () => { if (location.hash === '#no') { $('nod').open = true; $('no').scrollIntoView(); } }; addEventListener('hashchange', toList); toList();
