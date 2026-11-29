'use strict';

const bank = window.MATH_BANK;
const strands = window.MATH_STRANDS;
const lessons = window.MATH_LESSONS;
const files = new Map(bank.files.map(file => [file.id, file]));
const chapters = new Map(strands.flatMap(group => group[2]).map(chapter => [chapter[0], chapter]));
const questions = new Map(bank.questions.map(q => [q.id, q]));
const byTopic = new Map();
for (const q of bank.questions) {
  if (!byTopic.has(q.topic)) byTopic.set(q.topic, []);
  byTopic.get(q.topic).push(q);
}
const levels = {foundation:'基礎',advanced:'進階',challenge:'挑戰'};
const timing = {foundation:'1–2',advanced:'3–5',challenge:'6–10'};
const fileKinds = {paper:'試題卷',mixed:'附答案原卷',answers:'解答／評分參考',practice:'專題練習',worksheet:'課堂筆記及工作紙'};
const main = document.querySelector('#main');
const viewer = document.querySelector('#viewer');
const storageKey = 'dse-maths-studio-v1';
let storageIssue = false;
let pendingChoice = '';
let routeStamp = 0;
let photoURL;
let dbPromise;
let state = {saved:{}, attempts:{}, notes:{}, last:null};

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved) state = {...state, ...saved};
} catch { storageIssue = true; }

const escape = (x = '') => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const number = value => Number(value).toLocaleString('en-HK');
const chapterTitle = key => chapters.get(key)?.[1] || '待核對';
const questionType = q => q.type === 'mc' ? '選擇題' : '長題';
const makeRoute = (view, values = {}) => {
  const params = values instanceof URLSearchParams ? values : new URLSearchParams(values);
  return '#' + view + (params.size ? '?' + params.toString() : '');
};
const buttonLink = (title, href, primary = false) => '<a class="btn' + (primary ? ' primary' : '') + '" href="' + escape(href) + '">' + escape(title) + '</a>';
const ext = (title, href) => '<a class="btn" target="_blank" rel="noopener" href="' + escape(href) + '">' + escape(title) + '</a>';
const crumb = (title, url) => '<div class="topline"><a href="' + escape(url) + '">' + escape(title) + '</a><span>HKDSE Mathematics</span></div>';
const levelPill = q => '<span class="pill level-' + q.level + '">' + levels[q.level] + '</span>';
const math = html => escape(html).replace(/\$([^$]+)\$/g, (_, formula) => {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = formula;
  const source = textarea.value;
  return window.katex?.renderToString(source,{throwOnError:false,output:'htmlAndMathml'}) || formula;
});
const answerStatus = q => q.answer?.key ? '可即時批改' : (q.answer?.images || q.answer?.worked) ? '已附配對解答' : q.answer ? '有卷級評分參考' : '答案待核對';
const sourcePDF = (file, page) => file.pdf + (page ? '#page=' + page : '');

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    storageIssue = false;
    return true;
  } catch {
    storageIssue = true;
    return false;
  }
}

function pageHeader(title, subtitle, actions = '') {
  return '<header class="page-header"><h1>' + escape(title) + '</h1>' +
    (subtitle ? '<p class="page-description">' + escape(subtitle) + '</p>' : '') +
    (actions ? '<div class="actions">' + actions + '</div>' : '') + '</header>';
}

function sectionTitle(title, subtitle = '', action = '') {
  return '<div class="section-title"><div><h2>' + escape(title) + '</h2>' +
    (subtitle ? '<p>' + escape(subtitle) + '</p>' : '') + '</div>' + action + '</div>';
}

function chapterCard(chapter) {
  const [id, zh, en, icon] = chapter;
  const count = byTopic.get(id)?.length || 0;
  return '<a class="card" href="' + makeRoute('chapter',{id}) + '"><strong aria-hidden="true">' + escape(icon) + '</strong><h3>' + escape(zh) +
    '</h3><span>' + escape(en) + '</span><span class="muted">' + number(count) + ' 題' + (lessons[id] ? ' · 有概念重溫' : '') + '</span></a>';
}

function questionCard(q, returnTo) {
  const f = files.get(q.file);
  const href = makeRoute('question',{id:q.id,from:returnTo});
  return '<article class="question"><div class="row"><span>' + escape(f.school) + ' · ' + questionType(q) + ' · 原題 Q' + q.num + '</span>' +
    levelPill(q) + '</div><h3><a href="' + escape(href) + '">' + escape(chapterTitle(q.topic)) + ' · Q' + q.num + '</a></h3>' +
    '<p class="snippet">' + escape(f.name) + '</p><p class="snippet">' + escape(q.preview) + '</p><div class="row">' +
    '<div class="tags">' + q.tags.map(t => '<span class="pill">' + escape(t) + '</span>').join('') + '</div>' +
    '<a class="btn" href="' + escape(href) + '">開啟原題</a></div></article>';
}

function home() {
  const last = questions.get(state.last);
  const active = ['quadratic','variation','transform','inequality','equations','polynomial'];
  return '<div class="topline"><span>HKDSE Mathematics · Compulsory Part</span><span>Form 5 學校卷</span></div>' +
    '<section class="hero"><div><div class="eyebrow">HKDSE Mathematics</div><h1>必修數學<br>溫習與練習</h1>' +
    '<p>先重溫公式，再做原卷題目，跟進每次練習。</p><div class="actions">' +
    buttonLink('開始練習','#bank',true) + buttonLink('瀏覽章節','#chapters') +
    '</div></div><canvas class="plot" id="plot" aria-hidden="true"></canvas></section>' +
    '<div class="metrics">' +
    '<a class="metric" href="#bank"><b>' + number(bank.report.questions) + '</b><span>題目索引</span></a>' +
    '<a class="metric" href="#papers"><b>' + number(bank.report.imported) + '</b><span>Drive 教材 PDF</span></a>' +
    '<a class="metric" href="#history"><b>' + number(Object.keys(state.attempts).length) + '</b><span>已練習題目</span></a></div>' +
    '<section class="section">' + sectionTitle(last ? '繼續練習' : '從二次方程開始') +
    (last ? questionCard(last,'#home') : '<div class="panel"><h3>唯一交點與判別式</h3><p>由課前筆記重溫判別式，再做 TTCA 原題，用一個相異實根判斷切點。</p>' +
      buttonLink('開啟二次方程章節',makeRoute('chapter',{id:'quadratic'}),true) + '</div>') + '</section>' +
    '<section class="section">' + sectionTitle('章節與筆記','',buttonLink('全部章節','#chapters')) +
    '<div class="grid">' + active.map(id => chapterCard(chapters.get(id))).join('') + '</div></section>';
}

function chapterList() {
  return crumb('學習首頁','#home') + pageHeader('章節與筆記','按教育局高中必修數學學習單元瀏覽。Form 5 資料涵蓋的章節可開啟原卷及相應工作紙。') +
    strands.map(([zh,en,list]) => '<section class="strand">' + sectionTitle(zh,en) +
      '<div class="grid">' + list.map(chapterCard).join('') + '</div></section>').join('');
}

function imageFigure(item, label) {
  return '<figure><button class="source-image" type="button" data-zoom="' + escape(item.src) + '" data-caption="' + escape(label) +
    '" aria-label="放大' + escape(label) + '"><img alt="' + escape(label) + '" loading="lazy" src="' + escape(item.src) +
    '"></button><figcaption>' + escape(label) + ' · 點按放大</figcaption></figure>';
}

function lessonSources(id, lesson) {
  const refs = bank.notes[lesson?.source || id] || [];
  if (refs.length) return '<div class="stack">' + refs.map(ref => {
    const file = files.get(ref.file);
    return '<details class="panel"><summary>' + escape(file.name) + ' · PDF 第 ' + ref.page + ' 頁</summary><div class="stack">' +
      imageFigure({src:ref.image},'筆記原圖，第 ' + ref.page + ' 頁') + '<div class="actions">' + ext('查看完整 PDF',sourcePDF(file,ref.page)) + '</div></div></details>';
  }).join('') + '</div>';
  const linked = bank.files.filter(file => file.topic === id || file.name === lesson?.source);
  return linked.length ? '<div class="stack">' + linked.map(sourceCard).join('') + '</div>' : '<p class="muted">Form5 paper 未找到可直接對應的課前筆記。可在下方瀏覽已索引的試題。</p>';
}

function chapterPage(params) {
  const id = params.get('id');
  const ch = chapters.get(id);
  if (!ch) return unavailable();
  const [key,zh,en,icon] = ch;
  const lesson = lessons[key];
  const tab = params.get('tab') || (lesson ? 'quick' : 'original');
  const tabset = lesson ? [['quick','快速重溫'],['detail','詳細講解'],['original','來源原圖']] : [['original','來源教材']];
  const tabs = tabset.map(([name,label]) => '<a class="tab' + (tab === name ? ' active' : '') + '" href="' + makeRoute('chapter',{id:key,tab:name}) +
    '"' + (tab === name ? ' aria-current="true"' : '') + '>' + label + '</a>').join('');
  const quick = lesson?.quick.map(([name,formula,text]) => '<div class="lesson-section"><h3>' + escape(name) + '</h3><div class="formula">' + math(formula) +
    '</div><p>' + math(text) + '</p></div>').join('') || '';
  const detail = lesson ? '<div class="lesson-section"><h3>逐步例題</h3><p>' + escape(lesson.example[0]) + '</p><ol>' + lesson.example[1].map(line => '<li>' + math(line) + '</li>').join('') +
    '</ol></div><div class="lesson-section"><h3>常見錯誤</h3><p>' + math(lesson.error) +
    '</p></div><details class="lesson-section"><summary>自我檢查</summary><p>' + math(lesson.check[0]) + '</p><details><summary>查看答案</summary><p>' + math(lesson.check[1]) + '</p></details></details>' : '';
  const q = (byTopic.get(key) || []).slice().sort((a,b) => {
    const rank = item => (item.draftReview ? 0 : 10) + (item.answer?.key ? 4 : 0);
    return rank(b)-rank(a);
  });
  return crumb('全部章節','#chapters') + pageHeader(zh,en) +
    '<section class="panel">' + sectionTitle('Concepts & Formulas') + '<nav class="tabs" aria-label="筆記檢視">' + tabs + '</nav>' +
    (tab === 'original' ? lessonSources(key,lesson) : quick + (tab === 'detail' ? detail : '')) +
    (lesson ? '<p><button class="btn" id="read-note" data-note="' + key + '">' + (state.notes[key] ? '✓ 已讀，可取消' : '標記為已讀') + '</button></p>' : '') + '</section>' +
    '<section class="section">' + sectionTitle('本章練習',number(q.length) + ' 題',buttonLink('進入本章題庫',makeRoute('bank',{chapter:key}),true)) +
    '<div class="stack">' + q.slice(0,3).map(x => questionCard(x,makeRoute('chapter',params))).join('') + '</div></section>';
}

function selectField(name, label, values, value) {
  return '<label class="field">' + escape(label) + '<select name="' + name + '"><option value="">全部</option>' +
    values.map(([key,text]) => '<option value="' + escape(key) + '"' + (String(key) === value ? ' selected' : '') + '>' + escape(text) + '</option>').join('') + '</select></label>';
}
const unique = arr => [...new Set(arr)].sort((x,y) => String(x).localeCompare(String(y),'zh-HK'));
const schoolOptions = unique(bank.files.map(f => f.school)).map(s => [s,s]);
const yearOptions = unique(bank.files.map(f => f.year).filter(Boolean)).reverse().map(y => [y,y + '–' + (y+1)]);
const pageSize = 16;

function paginate(view, params, list, render) {
  const max = Math.max(1,Math.ceil(list.length/pageSize));
  const page = Math.max(1,Math.min(max,Math.floor(Number(params.get('page')) || 1)));
  const make = n => {
    const next = new URLSearchParams(params);
    next.set('page',n);
    return makeRoute(view,next);
  };
  const controls = max === 1 ? '' : '<nav class="row pagination" aria-label="分頁">' +
    (page > 1 ? buttonLink('上一頁',make(page-1)) : '') + '<span>第 ' + page + ' ／ ' + max + ' 頁</span>' +
    (page < max ? buttonLink('下一頁',make(page+1)) : '') + '</nav>';
  return '<div class="stack">' + list.slice((page-1)*pageSize,page*pageSize).map(render).join('') + '</div>' + controls;
}

function searchContains(text, query) {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean).every(word => text.toLowerCase().includes(word));
}

function bankPage(params) {
  const s = key => params.get(key) || '';
  const tags = params.getAll('tag');
  const filterTags = ['距離','面積','體積','三角','比例','圖像','最值','證明','概率','統計','百分率','幾何'];
  const matching = (s('chapter') ? byTopic.get(s('chapter')) || [] : bank.questions).filter(q => {
    const f = files.get(q.file);
    return (!s('type') || q.type === s('type')) && (!s('level') || q.level === s('level')) &&
      (!s('year') || String(f.year) === s('year')) && (!s('school') || f.school === s('school')) &&
      (!s('file') || f.id === s('file')) && (!s('topic') || q.skill === s('topic')) &&
      (!s('graded') || q.answer?.key) && (!tags.length || tags.some(t => q.tags.includes(t))) &&
      searchContains([f.name,f.school,chapterTitle(q.topic),q.skill,q.text,'Q'+q.num].join(' '),s('q'));
  });
  const criteria = [['chapter','章節',[...chapters.values()].map(ch => [ch[0],ch[1]]).concat([['review','待核對']])],
    ['type','題型',[['mc','選擇題'],['long','長題']]],['topic','Topic',unique(bank.questions.map(q => q.skill)).map(t => [t,t])],
    ['level','難度',Object.entries(levels)],['school','學校來源',schoolOptions],['year','學年',yearOptions],
    ['file','原卷',bank.files.filter(f => f.role !== 'answers').map(f => [f.id,f.name])]];
  return crumb('學習首頁','#home') + pageHeader('題庫練習','搜尋章節、原題號或題目關鍵字。多選標籤時，符合其中一項即可。') +
    '<form class="panel" data-filters="bank"><div class="row"><label class="field" style="flex:1">搜尋<input name="q" type="search" value="' + escape(s('q')) +
    '" placeholder="例 parabolic graph、百分率、Q16"></label><button class="btn primary" type="submit">搜尋</button></div>' +
    '<details class="filters"' + ((matchMedia('(min-width:821px)').matches || params.size > 0) ? ' open' : '') +
    '><summary>進階篩選</summary><div class="filter-grid">' + criteria.map(([k,l,v]) => selectField(k,l,v,s(k))).join('') +
    '</div><div class="tags">' + filterTags.map(t => '<label class="filter-tag"><input type="checkbox" name="tag" value="' + t + '"' +
    (tags.includes(t) ? ' checked' : '') + '>' + t + '</label>').join('') +
    '</div><p><label><input type="checkbox" name="graded" value="1"' + (s('graded') ? ' checked' : '') + '> 只顯示可即時批改的題目</label></p>' +
    '<div class="actions"><button class="btn primary">套用篩選</button>' + buttonLink('重設','#bank') + '</div></details></form>' +
    '<section class="section">' + sectionTitle(number(matching.length) + ' 題') +
    (matching.length ? paginate('bank',params,matching,q => questionCard(q,makeRoute('bank',params))) : '<p class="panel">沒有符合的題目。可移除部分篩選再搜尋。</p>') + '</section>';
}

function sourceCard(f) {
  return '<article class="source-row"><h3>' + escape(f.name) + '</h3><p class="muted">' + escape(f.school) + ' · ' +
    escape(fileKinds[f.role]) + ' · ' + f.pages + ' 頁</p><div class="actions">' +
    ext('開啟 PDF',f.pdf) + ext('Drive 原檔',f.url) +
    (bank.questions.some(q => q.file === f.id) ? buttonLink('逐題瀏覽',makeRoute('bank',{file:f.id})) : '') + '</div></article>';
}

function papers(params) {
  const s = key => params.get(key) || '';
  const matching = bank.files.filter(f => (!s('school') || f.school === s('school')) && (!s('kind') || f.role === s('kind')) &&
    (!s('year') || String(f.year) === s('year')) && searchContains(f.name + ' ' + f.school,s('q')));
  return crumb('學習首頁','#home') + pageHeader('試卷與解答','保留完整 Form5 paper PDF，按學校、學年或檔案類別查找。') +
    '<form class="panel" data-filters="papers"><label class="field">搜尋檔名<input type="search" name="q" value="' + escape(s('q')) + '"></label>' +
    '<div class="filter-grid">' + selectField('school','學校',schoolOptions,s('school')) + selectField('year','學年',yearOptions,s('year')) +
    selectField('kind','檔案類別',Object.entries(fileKinds),s('kind')) + '</div><div class="actions"><button class="btn primary">搜尋</button>' +
    buttonLink('重設','#papers') + '</div></form><section class="section">' + sectionTitle(matching.length + ' 份 PDF') +
    (matching.length ? paginate('papers',params,matching,sourceCard) : '<p class="panel">沒有符合的檔案。</p>') + '</section>';
}

function safeReturn(route) {
  return /^#(?:bank|chapter|history|saved|home)(?:\?|$)/.test(route || '') ? route : '#bank';
}

function answerPanel(q) {
  const a = q.answer;
  if (!a) return '<p>' + (q.mixed ? '此原卷印有解答。請由上方 PDF 核對原頁。' : '這題暫未能確認逐題答案。') + '</p>';
  const source = files.get(a.file);
  return '<div class="stack">' + (a.key ? '<p class="feedback">正確選項 ' + a.key + '</p>' : '') +
    (a.worked ? '<ol>' + a.worked.map(line => '<li>' + math(line) + '</li>').join('') + '</ol>' : '') +
    (a.images || []).map(item => imageFigure(item,'解答原頁，第 ' + item.page + ' 頁')).join('') +
    (a.refOnly ? '<p>找到同校同卷的答案候選檔，題號與小題仍待逐一核對。</p>' : '') +
    (source ? '<p class="muted">' + (a.worked ? (a.key ? '按原題獨立驗算。' : '按原題整理的逐步解答。') : '答案來源 ' + escape(source.school) + ' · ' + escape(source.name)) +
      (a.page && !a.worked ? ' · PDF 第 ' + a.page + ' 頁' : '') + '</p>' +
    '<div class="actions">' + ext(a.worked ? '查看來源 PDF' : '開啟答案 PDF',sourcePDF(source,a.page)) + '</div>' : '') + '</div>';
}

function questionPage(params) {
  const q = questions.get(params.get('id'));
  if (!q) return unavailable();
  const f = files.get(q.file);
  const record = state.attempts[q.id];
  const choice = q.type === 'mc';
  const sameFile = bank.questions.filter(item => item.file === q.file && item.paper === q.paper);
  const current = sameFile.findIndex(item => item.id === q.id);
  const next = sameFile[current+1];
  return crumb('返回列表',safeReturn(params.get('from'))) + pageHeader(chapterTitle(q.topic) + ' · Q' + q.num,
    f.school + ' · ' + f.name + ' · ' + questionType(q) + (q.marks ? ' · 擷取分值 ' + q.marks : ''),
    ext('完整原卷 PDF',sourcePDF(f,q.images[0]?.page)) +
    '<button class="btn" id="toggle-save" data-save="' + q.id + '" aria-pressed="' + Boolean(state.saved[q.id]) + '">' +
      (state.saved[q.id] ? '★ 已收藏' : '☆ 收藏') + '</button>' +
    (next ? buttonLink('同卷下一題',makeRoute('question',{id:next.id,from:safeReturn(params.get('from'))})) : '')) +
    '<div class="split"><div class="stack">' +
    (q.mixed ? '<div class="notice">這份原卷附有解答，部分題圖可能會顯示答案。</div>' : '') +
    (q.ocr ? '<div class="notice">掃描卷的題號及裁切為初步識別，請對照完整原卷。</div>' : '') +
    q.images.map(item => imageFigure(item,'原題 Q' + q.num + '，PDF 第 ' + item.page + ' 頁')).join('') +
    '<section class="panel"><h2>' + (choice ? '作答' : '手寫草稿') + '</h2>' +
    (choice ? '<p class="muted">' + (q.answer?.key ? '按原圖選擇答案後提交。' : '這題可記錄選項，請以原卷或已附解答核對。') + '</p>' +
      '<div class="row" role="group" aria-label="選擇答案">' +
      (q.choices.length ? q.choices : ['A','B','C','D','E']).map(a => '<button class="btn choice" type="button" data-choice="' + a +
      '" aria-pressed="false">' + a + '</button>').join('') + '</div><p class="row"><button class="btn primary" id="submit-choice" disabled>提交答案</button>' +
      (record?.choice ? '<button class="btn" id="redo-choice">重做</button>' : '') + '</p>' +
      '<p role="status" class="feedback" id="feedback">' + (record?.choice ? '上次作答 ' + record.choice + (record.correct === true ? ' · 正確' : record.correct === false ? ' · 錯誤' : ' · 已記錄') : '') + '</p>' :
      '<p class="muted">草稿和照片儲存在此瀏覽器。</p><label class="field">文字草稿<textarea id="draft-text" placeholder="寫下你的算式或思路"></textarea></label><p class="row">' +
      '<label class="btn">拍照<input type="file" id="draft-camera" accept="image/*" capture="environment" aria-label="拍照" class="skip"></label>' +
      '<label class="btn">選擇照片<input type="file" id="draft-file" accept="image/*" aria-label="選擇照片" class="skip"></label></p>' +
      '<div id="photos"></div><p class="row"><button class="btn primary" id="save-draft">儲存草稿</button><button class="btn" id="mark-done">標記已練習</button></p>' +
      '<p id="feedback" role="status" class="feedback">' + (record ? '已記錄練習' : '') + '</p>') + '</section>' +
    '<details class="panel"><summary>解答及評分參考</summary>' + answerPanel(q) + '</details></div>' +
    '<aside class="stack"><section class="panel"><h3>題目資料</h3><p class="muted">' + answerStatus(q) + '</p>' +
    '<div class="tags">' + levelPill(q) + '<span class="pill">約 ' + timing[q.level] + ' 分鐘</span>' +
    q.tags.map(t => '<a class="pill" href="' + makeRoute('bank',{tag:t}) + '">' + escape(t) + '</a>').join('') +
    '</div><details class="filters"><summary>難度評分 ' + q.scores.reduce((a,b) => a+b,0) + '／12' + (q.draftReview ? ' · 初評' : '') +
    '</summary><table class="score-table"><tbody>' + ['A 知識點','B 解題路徑','C 運算','D 限制'].map((label,n) => '<tr><td>' + label +
    '</td><td>' + q.scores[n] + '</td><td>' + escape(q.reasons[n]) + '</td></tr>').join('') + '</tbody></table></details></section></aside></div>';
}

function saved(params) {
  const list = Object.keys(state.saved).map(id => questions.get(id)).filter(Boolean).reverse();
  return crumb('學習首頁','#home') + pageHeader('我的收藏',number(list.length) + ' 題收藏在此瀏覽器。') +
    (list.length ? paginate('saved',params,list,q => questionCard(q,makeRoute('saved',params))) : '<div class="panel">你可在題目頁收藏題目。 ' + buttonLink('瀏覽題庫','#bank') + '</div>');
}

function history(params) {
  const wrong = params.get('wrong') === '1';
  const entries = Object.entries(state.attempts).filter(([id, attempt]) => questions.has(id) && (!wrong || attempt.correct === false)).sort(([,a],[,b]) => b.time-a.time);
  return crumb('學習首頁','#home') + pageHeader('練習紀錄','記錄保存在目前瀏覽器。可由這裡返回原題重做。',
    buttonLink('全部紀錄','#history',!wrong) + buttonLink('只看錯題','#history?wrong=1',wrong)) +
    (entries.length ? paginate('history',params,entries,([id,result]) =>
      '<div><p class="muted">' + new Date(result.time).toLocaleString('zh-HK') + ' · ' +
      (result.correct === true ? '答對' : result.correct === false ? '答錯' : '已練習') +
      '</p>' + questionCard(questions.get(id),makeRoute('history',params)) + '</div>') : '<div class="panel">' +
      (wrong ? '暫時沒有錯題紀錄。' : '提交選擇題或標記長題為已練習後，會在這裡顯示。') + '</div>');
}

function unavailable() {
  return pageHeader('未找到內容','',buttonLink('返回首頁','#home'));
}

function db() {
  if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
    const request = indexedDB.open('dse-math-drafts',1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function draftOperation(mode,id,data) {
  const connection = await db();
  return new Promise((resolve,reject) => {
    const tx = connection.transaction('drafts',mode);
    const store = tx.objectStore('drafts');
    const result = mode === 'readonly' ? store.get(id) : store.put(data,id);
    tx.oncomplete = () => resolve(result.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function openStatus(text) {
  const target = document.querySelector('#feedback');
  if (target) target.textContent = text;
}

function saveAttempt(q, data) {
  state.attempts[q.id] = {time:Date.now(), ...data};
  return persist();
}

function attachQuestion(q,stamp) {
  state.last = q.id;
  persist();
  const save = document.querySelector('#toggle-save');
  save.addEventListener('click',() => {
    if (state.saved[q.id]) delete state.saved[q.id];
    else state.saved[q.id] = true;
    const ok = persist();
    save.textContent = (state.saved[q.id] ? '★ 已收藏' : '☆ 收藏') + (ok ? '' : '（此頁暫存）');
    save.setAttribute('aria-pressed',Boolean(state.saved[q.id]));
  });
  if (q.type === 'mc') {
    const options = [...document.querySelectorAll('[data-choice]')];
    const submit = document.querySelector('#submit-choice');
    pendingChoice = '';
    options.forEach(opt => opt.addEventListener('click',() => {
      pendingChoice = opt.dataset.choice;
      options.forEach(b => {
        b.classList.toggle('selected',b === opt);
        b.setAttribute('aria-pressed',b === opt);
      });
      submit.disabled = false;
    }));
    submit.addEventListener('click',() => {
      if (!pendingChoice) return;
      const correct = q.answer?.key ? pendingChoice === q.answer.key : null;
      const stored = saveAttempt(q,{choice:pendingChoice,correct});
      openStatus((correct === null ? '已選 ' + pendingChoice : correct ? '答對了 · ' + pendingChoice :
        '答錯了 · 你的選擇是 ' + pendingChoice + ' · 正確答案 ' + q.answer.key) + (stored ? '' : ' · 瀏覽器未能儲存紀錄'));
      submit.disabled = true;
      const redo = document.querySelector('#redo-choice');
      if (!redo) {
        submit.insertAdjacentHTML('afterend','<button class="btn" id="redo-choice">重做</button>');
        document.querySelector('#redo-choice').addEventListener('click',resetChoice);
      }
    });
    function resetChoice() {
      pendingChoice = '';
      options.forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed','false'); });
      submit.disabled = true;
      openStatus('可重新作答。');
      options[0]?.focus();
    }
    document.querySelector('#redo-choice')?.addEventListener('click',resetChoice);
    return;
  }
  const text = document.querySelector('#draft-text');
  const photos = document.querySelector('#photos');
  let photo = null;
  let dirty = false;
  function displayPhoto() {
    if (photoURL) URL.revokeObjectURL(photoURL);
    if (!photo) { photos.replaceChildren(); return; }
    photoURL = URL.createObjectURL(photo);
    photos.innerHTML = '<img alt="手寫答案照片預覽" src="' + photoURL + '"><button class="btn" type="button">移除照片</button>';
    photos.querySelector('button').addEventListener('click',() => { dirty = true; photo = null; displayPhoto(); });
  }
  text.addEventListener('input',() => { dirty = true; });
  draftOperation('readonly',q.id).then(saved => {
    if (routeStamp !== stamp || !saved || dirty) return;
    text.value = saved.text;
    photo = saved.photo || null;
    displayPhoto();
  }).catch(() => { if (routeStamp === stamp) openStatus('未能開啟此瀏覽器的草稿儲存。'); });
  for (const selector of ['#draft-camera','#draft-file']) {
    document.querySelector(selector).addEventListener('change',event => {
      const candidate = event.target.files[0];
      if (!candidate) return;
      if (!candidate.type.startsWith('image/')) { openStatus('請選擇圖像檔案。'); return; }
      dirty = true;
      photo = candidate;
      displayPhoto();
      openStatus('已載入預覽。請儲存草稿。');
      event.target.value = '';
    });
  }
  document.querySelector('#save-draft').addEventListener('click',async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await draftOperation('readwrite',q.id,{text:text.value,photo});
      if (routeStamp === stamp) openStatus('已儲存草稿。');
    } catch {
      if (routeStamp === stamp) openStatus('儲存失敗。請檢查瀏覽器儲存空間。');
    } finally { button.disabled = false; }
  });
  document.querySelector('#mark-done').addEventListener('click',() => {
    openStatus(saveAttempt(q,{correct:null}) ? '已記錄練習。' : '瀏覽器未能儲存練習紀錄。');
  });
}

function drawPlot() {
  const canvas = document.querySelector('#plot');
  if (!canvas) return;
  const w = canvas.width = 600, h = canvas.height = 380;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.strokeStyle = '#83a08959';
  ctx.lineWidth = 1;
  for (let i=0;i<=w;i+=28) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
  for (let i=0;i<=h;i+=28) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(w,i); ctx.stroke(); }
  ctx.strokeStyle = '#d9e8bb';
  ctx.beginPath(); ctx.moveTo(145,235); ctx.lineTo(w,235); ctx.moveTo(353,18); ctx.lineTo(353,h); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x=140;x<=w;x+=2) {
    const y=276 - 0.0034*(x-340)**2;
    if (x === 140) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#81ad9b';
  ctx.beginPath(); ctx.moveTo(160,305); ctx.lineTo(540,28); ctx.stroke();
}

function render() {
  const stamp = ++routeStamp;
  if (photoURL) { URL.revokeObjectURL(photoURL); photoURL = undefined; }
  const [view = 'home', query = ''] = (location.hash.slice(1) || 'home').split('?');
  if (view === 'main') { main.focus(); return; }
  const params = new URLSearchParams(query);
  const views = {home,chapters:chapterList,chapter:chapterPage,bank:bankPage,question:questionPage,papers,saved,history};
  main.innerHTML = (Object.hasOwn(views,view) ? views[view] : unavailable)(params);
  if (storageIssue) main.insertAdjacentHTML('afterbegin','<p class="notice">目前瀏覽器可能限制本機儲存。請保留此頁或檢查瀏覽器設定。</p>');
  const current = view === 'chapter' ? 'chapters' : view === 'question' ? 'bank' : view;
  document.querySelectorAll('#nav a').forEach(a => {
    if (a.dataset.section === current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  document.title = (main.querySelector('h1')?.textContent || '必修數學') + '｜DSE Maths Studio';
  document.querySelectorAll('[data-filters]').forEach(form => form.addEventListener('submit',event => {
    event.preventDefault();
    const criteria = new URLSearchParams();
    for (const [k,v] of new FormData(form)) if (String(v).trim()) criteria.append(k,String(v).trim());
    location.hash = makeRoute(form.dataset.filters,criteria);
  }));
  document.querySelector('#read-note')?.addEventListener('click',event => {
    const btn = event.currentTarget;
    const key = btn.dataset.note;
    if (state.notes[key]) delete state.notes[key]; else state.notes[key] = true;
    const ok = persist();
    btn.textContent = (state.notes[key] ? '✓ 已讀，可取消' : '標記為已讀') + (ok ? '' : '（此頁暫存）');
  });
  const q = questions.get(params.get('id'));
  if (view === 'question' && q) attachQuestion(q,stamp);
  if (view === 'home') drawPlot();
}

document.querySelector('#menu').addEventListener('click',event => {
  const open = document.querySelector('#sidebar').classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded',String(open));
});
document.querySelector('#sidebar').addEventListener('click',event => {
  if (event.target.closest('a')) {
    document.querySelector('#sidebar').classList.remove('open');
    document.querySelector('#menu').setAttribute('aria-expanded','false');
  }
});
main.addEventListener('click',event => {
  const btn = event.target.closest('[data-zoom]');
  if (!btn) return;
  viewer.innerHTML = '<div class="row"><button class="btn" type="button">關閉</button>' + ext('原圖新視窗',btn.dataset.zoom) +
    '</div><img src="' + escape(btn.dataset.zoom) + '" alt="' + escape(btn.dataset.caption) + '">';
  viewer.querySelector('button').addEventListener('click',() => viewer.close());
  viewer.showModal();
});
window.addEventListener('hashchange',() => {
  if (viewer.open) viewer.close();
  render();
  if (location.hash !== '#main') {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
});
render();
