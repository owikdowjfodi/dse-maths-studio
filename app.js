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
const levels = {foundation:'Foundation',advanced:'Advanced',challenge:'Challenge'};
const timing = {foundation:'1–2',advanced:'3–5',challenge:'6–10'};
const fileKinds = {paper:'Question paper',mixed:'Paper with solutions',answers:'Solutions / marking reference',practice:'Topic practice',worksheet:'Class notes and worksheets'};
// Localise labels from the bank without changing question IDs or filter values.
const displayLabels = {
  "TTCA": "TTCA",
  "皇仁書院": "Queen's College",
  "喇沙書院": "La Salle College",
  "聖保羅書院": "St. Paul's College",
  "代數化簡": "Algebraic simplification",
  "百分率": "Percentages",
  "多項式": "Polynomials",
  "不等式": "Inequalities",
  "待核對": "Unclassified",
  "圖像": "Graphs",
  "聯立方程": "Simultaneous equations",
  "比例": "Ratios and proportions",
  "三角": "Trigonometry",
  "求根或解方程": "Find roots or solve equations",
  "對數": "Logarithms",
  "求交點或座標": "Find intersections or coordinates",
  "幾何": "Geometry",
  "求參數範圍": "Find a parameter range",
  "判讀圖像": "Interpret graphs",
  "度量": "Measurement",
  "證明與解釋": "Proof and explanation",
  "求概率": "Find probabilities",
  "排列與組合": "Permutations and combinations",
  "概率": "Probability",
  "求高度或距離": "Find heights or distances",
  "軌跡": "Loci",
  "統計": "Statistics",
  "圓方程": "Equations of circles",
  "圓": "Circles",
  "坐標幾何": "Coordinate geometry",
  "求面積或體積": "Find areas or volumes",
  "二次方程": "Quadratic equations",
  "代數": "Algebra",
  "數列": "Sequences",
  "最值": "Maximum and minimum",
  "面積": "Area",
  "距離": "Distance",
  "證明": "Proof",
  "體積": "Volume",
  "題幹顯示單一主要概念": "The question tests one main concept.",
  "可由題設直接起步": "Start directly from the given information.",
  "題幹及分值顯示運算較短": "The wording and mark allocation suggest a short calculation.",
  "題幹沒有明顯額外限制": "The question has no apparent additional restrictions.",
  "留意正負、整數、範圍或精度": "Check signs, integer conditions, ranges, or precision.",
  "題幹涉及兩組概念用語": "The wording draws on two sets of concepts.",
  "題幹涉及分步或常規變形": "The question involves multiple steps or standard rearrangement.",
  "題幹或分值顯示有數步運算": "The wording or mark allocation suggests several calculation steps.",
  "題幹較長或分值較高": "The question is longer or carries more marks.",
  "題幹涉及多組概念用語": "The wording draws on several sets of concepts.",
  "多小題或要求證明": "The question has multiple parts or requires a proof.",
  "留意定義域、根的情況或參數條件": "Check the domain, types of roots, or conditions on parameters.",
  "聯立方程及判別式": "Simultaneous equations and the discriminant.",
  "先消去 y，再以唯一交點列式": "Eliminate y, then impose the condition for a single intersection.",
  "展開判別式後求 c": "Expand the discriminant and solve for c.",
  "唯一交點對應重根": "A single intersection corresponds to a repeated root.",
  "唯一交點表示消去 $y$ 後只有一個相異實根。": "A single intersection means there is exactly one distinct real root after eliminating $y$.",
  "聯立得 $x^2-2x+1=4x+c$，即 $x^2-6x+1-c=0$。": "Equate the two expressions for $y$: $x^2-2x+1=4x+c$, giving $x^2-6x+1-c=0$.",
  "令判別式為零：$36-4(1-c)=0$，所以 $c=-8$。": "Set the discriminant to zero: $36-4(1-c)=0$, so $c=-8$.",
  "代回驗算得 $(x-3)^2=0$，交點為 $(3,4)$。": "Substitution gives $(x-3)^2=0$, so the graphs intersect at $(3,4)$.",
  "聯立兩個圖像，得 $x^2-5x-k=0$。": "Equate the two expressions for $y$ to obtain $x^2-5x-k=0$.",
  "由根與係數的關係，$p+q=5$、$pq=-k$。": "By the relationships between roots and coefficients, $p+q=5$ and $pq=-k$.",
  "所以 $(p-q)^2=(p+q)^2-4pq=25+4k$。": "Therefore $(p-q)^2=(p+q)^2-4pq=25+4k$."
};
const english = value => Object.hasOwn(displayLabels,value) ? displayLabels[value] : value;
const englishFilename = name => name
  .replaceAll('上學期考試卷一','Term 1 Exam Paper 1')
  .replaceAll('上學期考試卷二','Term 1 Exam Paper 2')
  .replaceAll('期終試卷一','Final Exam Paper 1')
  .replaceAll('期終試卷二','Final Exam Paper 2')
  .replaceAll('中五','Form 5')
  .replaceAll('數學','Mathematics');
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
const chapterTitle = key => chapters.get(key)?.[2] || 'Unclassified';
const questionType = q => q.type === 'mc' ? 'Multiple choice' : 'Written response';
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
const answerStatus = q => q.answer?.key ? 'Instant marking available' : (q.answer?.images || q.answer?.worked) ? 'Matching solution available' : q.answer ? 'Paper-level marking reference available' : 'Answer pending verification';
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
  const [id, , en, icon] = chapter;
  const count = byTopic.get(id)?.length || 0;
  return '<a class="card" href="' + makeRoute('chapter',{id}) + '"><strong aria-hidden="true">' + escape(icon) + '</strong><h3>' + escape(en) +
    '</h3><span class="muted">' + number(count) + ' questions' + (lessons[id] ? ' · Concept review available' : '') + '</span></a>';
}

function questionCard(q, returnTo) {
  const f = files.get(q.file);
  const href = makeRoute('question',{id:q.id,from:returnTo});
  return '<article class="question"><div class="row"><span>' + escape(english(f.school)) + ' · ' + questionType(q) + ' · Original Q' + q.num + '</span>' +
    levelPill(q) + '</div><h3><a href="' + escape(href) + '">' + escape(chapterTitle(q.topic)) + ' · Q' + q.num + '</a></h3>' +
    '<p class="snippet">' + escape(englishFilename(f.name)) + '</p><p class="snippet">' + escape(q.preview) + '</p><div class="row">' +
    '<div class="tags">' + q.tags.map(t => '<span class="pill">' + escape(english(t)) + '</span>').join('') + '</div>' +
    '<a class="btn" href="' + escape(href) + '">Open question</a></div></article>';
}

function home() {
  const last = questions.get(state.last);
  const active = ['quadratic','variation','transform','inequality','equations','polynomial'];
  return '<div class="topline"><span>HKDSE Mathematics · Compulsory Part</span><span>HKDSE past papers and Form 5 papers</span></div>' +
    '<section class="hero"><div><div class="eyebrow">HKDSE Mathematics</div><h1>Compulsory Mathematics<br>Revision and Practice</h1>' +
    '<p>Review key formulas, practise with original exam and school papers, and track your progress.</p><div class="actions">' +
    buttonLink('Start practising','#bank',true) + buttonLink('HKDSE past papers',makeRoute('papers',{school:'HKEAA'})) +
    '</div></div><canvas class="plot" id="plot" aria-hidden="true"></canvas></section>' +
    '<div class="metrics">' +
    '<a class="metric" href="#bank"><b>' + number(bank.report.questions) + '</b><span>Indexed questions</span></a>' +
    '<a class="metric" href="#papers"><b>' + number(bank.report.imported) + '</b><span>Study PDFs</span></a>' +
    '<a class="metric" href="#history"><b>' + number(Object.keys(state.attempts).length) + '</b><span>Questions practised</span></a></div>' +
    '<section class="section">' + sectionTitle(last ? 'Continue practising' : 'Start with quadratic equations') +
    (last ? questionCard(last,'#home') : '<div class="panel"><h3>One point of intersection and the discriminant</h3><p>Review the discriminant, then try a TTCA question that uses a repeated root to identify a point of tangency.</p>' +
      buttonLink('Open quadratic equations',makeRoute('chapter',{id:'quadratic'}),true) + '</div>') + '</section>' +
    '<section class="section">' + sectionTitle('Chapters and Notes','',buttonLink('All chapters','#chapters')) +
    '<div class="grid">' + active.map(id => chapterCard(chapters.get(id))).join('') + '</div></section>';
}

function chapterList() {
  return crumb('Home','#home') + pageHeader('Chapters and Notes','Browse the Education Bureau’s senior secondary Compulsory Mathematics topics. Where available, each chapter includes Form 5 papers and worksheets.') +
    strands.map(([,en,list]) => '<section class="strand">' + sectionTitle(en) +
      '<div class="grid">' + list.map(chapterCard).join('') + '</div></section>').join('');
}

function imageFigure(item, label) {
  return '<figure><button class="source-image" type="button" data-zoom="' + escape(item.src) + '" data-caption="' + escape(label) +
    '" aria-label="Enlarge ' + escape(label) + '"><img alt="' + escape(label) + '" loading="lazy" src="' + escape(item.src) +
    '"></button><figcaption>' + escape(label) + ' · Click to enlarge</figcaption></figure>';
}

function lessonSources(id, lesson) {
  const refs = bank.notes[lesson?.source || id] || [];
  if (refs.length) return '<div class="stack">' + refs.map(ref => {
    const file = files.get(ref.file);
    return '<details class="panel"><summary>' + escape(englishFilename(file.name)) + ' · PDF page ' + ref.page + '</summary><div class="stack">' +
      imageFigure({src:ref.image},'Original notes, page ' + ref.page) + '<div class="actions">' + ext('View full PDF',sourcePDF(file,ref.page)) + '</div></div></details>';
  }).join('') + '</div>';
  const linked = bank.files.filter(file => file.topic === id || file.name === lesson?.source);
  return linked.length ? '<div class="stack">' + linked.map(sourceCard).join('') + '</div>' : '<p class="muted">No matching notes are available for this chapter. Browse the indexed questions below.</p>';
}

function chapterPage(params) {
  const id = params.get('id');
  const ch = chapters.get(id);
  if (!ch) return unavailable();
  const [key, , en] = ch;
  const lesson = lessons[key];
  const tab = params.get('tab') || (lesson ? 'quick' : 'original');
  const tabset = lesson ? [['quick','Quick review'],['detail','Detailed explanation'],['original','Original pages']] : [['original','Source materials']];
  const tabs = tabset.map(([name,label]) => '<a class="tab' + (tab === name ? ' active' : '') + '" href="' + makeRoute('chapter',{id:key,tab:name}) +
    '"' + (tab === name ? ' aria-current="true"' : '') + '>' + label + '</a>').join('');
  const quick = lesson?.quick.map(([name,formula,text]) => '<div class="lesson-section"><h3>' + escape(name) + '</h3><div class="formula">' + math(formula) +
    '</div><p>' + math(text) + '</p></div>').join('') || '';
  const detail = lesson ? '<div class="lesson-section"><h3>Worked example</h3><p>' + escape(lesson.example[0]) + '</p><ol>' + lesson.example[1].map(line => '<li>' + math(line) + '</li>').join('') +
    '</ol></div><div class="lesson-section"><h3>Common mistakes</h3><p>' + math(lesson.error) +
    '</p></div><details class="lesson-section"><summary>Check your understanding</summary><p>' + math(lesson.check[0]) + '</p><details><summary>Show answer</summary><p>' + math(lesson.check[1]) + '</p></details></details>' : '';
  const q = (byTopic.get(key) || []).slice().sort((a,b) => {
    const rank = item => (item.draftReview ? 0 : 10) + (item.answer?.key ? 4 : 0);
    return rank(b)-rank(a);
  });
  return crumb('All chapters','#chapters') + pageHeader(en) +
    '<section class="panel">' + sectionTitle('Concepts & Formulas') + '<nav class="tabs" aria-label="Note views">' + tabs + '</nav>' +
    (tab === 'original' ? lessonSources(key,lesson) : quick + (tab === 'detail' ? detail : '')) +
    (lesson ? '<p><button class="btn" id="read-note" data-note="' + key + '">' + (state.notes[key] ? '✓ Marked as read (undo)' : 'Mark as read') + '</button></p>' : '') + '</section>' +
    '<section class="section">' + sectionTitle('Practice for this chapter',number(q.length) + ' questions',buttonLink('Open chapter question bank',makeRoute('bank',{chapter:key}),true)) +
    '<div class="stack">' + q.slice(0,3).map(x => questionCard(x,makeRoute('chapter',params))).join('') + '</div></section>';
}

function selectField(name, label, values, value) {
  return '<label class="field">' + escape(label) + '<select name="' + name + '"><option value="">All</option>' +
    values.map(([key,text]) => '<option value="' + escape(key) + '"' + (String(key) === value ? ' selected' : '') + '>' + escape(text) + '</option>').join('') + '</select></label>';
}
const unique = arr => [...new Set(arr)].sort((x,y) => String(x).localeCompare(String(y),'en-HK'));
const schoolOptions = unique(bank.files.map(f => f.school)).map(s => [s,english(s)]);
const yearOptions = unique(bank.files.map(f => f.year).filter(Boolean)).reverse().map(y => [y,String(y)]);
const pageSize = 16;

function paginate(view, params, list, render) {
  const max = Math.max(1,Math.ceil(list.length/pageSize));
  const page = Math.max(1,Math.min(max,Math.floor(Number(params.get('page')) || 1)));
  const make = n => {
    const next = new URLSearchParams(params);
    next.set('page',n);
    return makeRoute(view,next);
  };
  const controls = max === 1 ? '' : '<nav class="row pagination" aria-label="Pagination">' +
    (page > 1 ? buttonLink('Previous',make(page-1)) : '') + '<span>Page ' + page + ' of ' + max + '</span>' +
    (page < max ? buttonLink('Next',make(page+1)) : '') + '</nav>';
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
      searchContains([f.name,englishFilename(f.name),f.school,english(f.school),chapterTitle(q.topic),q.skill,english(q.skill),q.text,'Q'+q.num].join(' '),s('q'));
  });
  const criteria = [['chapter','Chapter',[...chapters.values()].map(ch => [ch[0],ch[2]]).concat([['review','Unclassified']])],
    ['type','Question type',[['mc','Multiple choice'],['long','Written response']]],['topic','Topic',unique(bank.questions.map(q => q.skill)).map(t => [t,english(t)])],
    ['level','Difficulty',Object.entries(levels)],['school','Source',schoolOptions],['year','Year',yearOptions],
    ['file','Paper',bank.files.filter(f => f.role !== 'answers').map(f => [f.id,englishFilename(f.name)])]];
  return crumb('Home','#home') + pageHeader('Question Bank','Search by chapter, question number, or keyword. When you select several tags, results can match any of them.') +
    '<form class="panel" data-filters="bank"><div class="row"><label class="field" style="flex:1">Search<input name="q" type="search" value="' + escape(s('q')) +
    '" placeholder="e.g. parabolic graph, percentage, Q16"></label><button class="btn primary" type="submit">Search</button></div>' +
    '<details class="filters"' + ((matchMedia('(min-width:821px)').matches || params.size > 0) ? ' open' : '') +
    '><summary>Advanced filters</summary><div class="filter-grid">' + criteria.map(([k,l,v]) => selectField(k,l,v,s(k))).join('') +
    '</div><div class="tags">' + filterTags.map(t => '<label class="filter-tag"><input type="checkbox" name="tag" value="' + t + '"' +
    (tags.includes(t) ? ' checked' : '') + '>' + escape(english(t)) + '</label>').join('') +
    '</div><p><label><input type="checkbox" name="graded" value="1"' + (s('graded') ? ' checked' : '') + '> Show only questions with instant marking</label></p>' +
    '<div class="actions"><button class="btn primary">Apply filters</button>' + buttonLink('Reset','#bank') + '</div></details></form>' +
    '<section class="section">' + sectionTitle(number(matching.length) + ' questions') +
    (matching.length ? paginate('bank',params,matching,q => questionCard(q,makeRoute('bank',params))) : '<p class="panel">No questions match. Try changing the filters.</p>') + '</section>';
}

function sourceCard(f) {
  return '<article class="source-row"><h3>' + escape(englishFilename(f.name)) + '</h3><p class="muted">' + escape(english(f.school)) + ' · ' +
    escape(fileKinds[f.role]) + ' · ' + f.pages + ' pages</p><div class="actions">' +
    ext('Open PDF',f.pdf) + (f.url ? ext('Original on Google Drive',f.url) : '') +
    (bank.questions.some(q => q.file === f.id) ? buttonLink('Browse questions',makeRoute('bank',{file:f.id})) : '') + '</div></article>';
}

function papers(params) {
  const s = key => params.get(key) || '';
  const matching = bank.files.filter(f => (!s('school') || f.school === s('school')) && (!s('kind') || f.role === s('kind')) &&
    (!s('year') || String(f.year) === s('year')) && searchContains([f.name,englishFilename(f.name),f.school,english(f.school)].join(' '),s('q')));
  return crumb('Home','#home') + pageHeader('Papers and Solutions','Browse HKDSE past papers and Form 5 PDFs by source, year, or document type.') +
    '<form class="panel" data-filters="papers"><label class="field">Search filenames<input type="search" name="q" value="' + escape(s('q')) + '"></label>' +
    '<div class="filter-grid">' + selectField('school','Source',schoolOptions,s('school')) + selectField('year','Year',yearOptions,s('year')) +
    selectField('kind','Document type',Object.entries(fileKinds),s('kind')) + '</div><div class="actions"><button class="btn primary">Search</button>' +
    buttonLink('Reset','#papers') + '</div></form><section class="section">' + sectionTitle(matching.length + ' PDFs') +
    (matching.length ? paginate('papers',params,matching,sourceCard) : '<p class="panel">No documents match.</p>') + '</section>';
}

function safeReturn(route) {
  return /^#(?:bank|chapter|history|saved|home)(?:\?|$)/.test(route || '') ? route : '#bank';
}

function answerPanel(q) {
  const a = q.answer;
  if (!a) return '<p>' + (q.mixed ? 'This paper includes solutions. Check the original PDF above.' : 'An answer for this question has yet to be verified.') + '</p>';
  const source = files.get(a.file);
  return '<div class="stack">' + (a.key ? '<p class="feedback">Correct option: ' + a.key + '</p>' : '') +
    (a.sourceLabel ? '<p class="muted">Solution source: ' + escape(a.sourceLabel) + '</p>' : '') +
    (a.worked ? '<ol>' + a.worked.map(line => '<li>' + math(english(line)) + '</li>').join('') + '</ol>' : '') +
    (a.images || []).map(item => imageFigure(item,'Original solution, page ' + item.page)).join('') +
    (a.refOnly ? '<p>A marking reference for the same paper is available. Question and part numbers still need to be checked.</p>' : '') +
    (source ? '<p class="muted">' + (a.worked ? (a.key ? 'Independently checked against the original question.' : 'Step-by-step solution based on the original question.') : 'Solution source: ' + escape(english(source.school)) + ' · ' + escape(englishFilename(source.name))) +
      (a.page && !a.worked ? ' · PDF page ' + a.page : '') + '</p>' +
    '<div class="actions">' + ext(a.worked ? 'View source PDF' : 'Open solution PDF',sourcePDF(source,a.page)) + '</div>' : '') + '</div>';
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
  return crumb('Back to results',safeReturn(params.get('from'))) + pageHeader(chapterTitle(q.topic) + ' · Q' + q.num,
    english(f.school) + ' · ' + englishFilename(f.name) + ' · ' + questionType(q) + (q.marks ? ' · Marks: ' + q.marks : ''),
    ext('Full original PDF',sourcePDF(f,q.images[0]?.page)) +
    '<button class="btn" id="toggle-save" data-save="' + q.id + '" aria-pressed="' + Boolean(state.saved[q.id]) + '">' +
      (state.saved[q.id] ? '★ Saved' : '☆ Save') + '</button>' +
    (next ? buttonLink('Next question in this paper',makeRoute('question',{id:next.id,from:safeReturn(params.get('from'))})) : '')) +
    '<div class="split"><div class="stack">' +
    (q.mixed ? '<div class="notice">This paper includes solutions. Some question images may show the answers.</div>' : '') +
    (q.ocr ? '<div class="notice">Question numbers and crops were tentatively identified from the scan. Check them against the full paper.</div>' : '') +
    q.images.map(item => imageFigure(item,'Original Q' + q.num + ', PDF page ' + item.page)).join('') +
    '<section class="panel"><h2>' + (choice ? 'Your answer' : 'Working and drafts') + '</h2>' +
    (choice ? '<p class="muted">' + (q.answer?.key ? 'Use the original question image to choose an option, then submit.' : 'Record your choice and check it against the original paper or available solution.') + '</p>' +
      '<div class="row" role="group" aria-label="Answer options">' +
      (q.choices.length ? q.choices : ['A','B','C','D','E']).map(a => '<button class="btn choice" type="button" data-choice="' + a +
      '" aria-pressed="false">' + a + '</button>').join('') + '</div><p class="row"><button class="btn primary" id="submit-choice" disabled>Submit answer</button>' +
      (record?.choice ? '<button class="btn" id="redo-choice">Try again</button>' : '') + '</p>' +
      '<p role="status" class="feedback" id="feedback">' + (record?.choice ? 'Last answer: ' + record.choice + (record.correct === true ? ' · Correct' : record.correct === false ? ' · Incorrect' : ' · Recorded') : '') + '</p>' :
      '<p class="muted">Drafts and photos are saved in this browser.</p><label class="field">Written draft<textarea id="draft-text" placeholder="Write your working or reasoning"></textarea></label><p class="row">' +
      '<label class="btn">Take a photo<input type="file" id="draft-camera" accept="image/*" capture="environment" aria-label="Take a photo" class="skip"></label>' +
      '<label class="btn">Choose a photo<input type="file" id="draft-file" accept="image/*" aria-label="Choose a photo" class="skip"></label></p>' +
      '<div id="photos"></div><p class="row"><button class="btn primary" id="save-draft">Save draft</button><button class="btn" id="mark-done">Mark as practised</button></p>' +
      '<p id="feedback" role="status" class="feedback">' + (record ? 'Practice recorded' : '') + '</p>') + '</section>' +
    '<details class="panel"><summary>Solution and marking reference</summary>' + answerPanel(q) + '</details></div>' +
    '<aside class="stack"><section class="panel"><h3>Question details</h3><p class="muted">' + answerStatus(q) + '</p>' +
    '<div class="tags">' + levelPill(q) + '<span class="pill">About ' + timing[q.level] + ' min</span>' +
    q.tags.map(t => '<a class="pill" href="' + makeRoute('bank',{tag:t}) + '">' + escape(english(t)) + '</a>').join('') +
    '</div><details class="filters"><summary>Difficulty score ' + q.scores.reduce((a,b) => a+b,0) + '/12' + (q.draftReview ? ' · provisional' : '') +
    '</summary><table class="score-table"><tbody>' + ['A Concepts','B Method','C Calculation','D Constraints'].map((label,n) => '<tr><td>' + label +
    '</td><td>' + q.scores[n] + '</td><td>' + escape(english(q.reasons[n])) + '</td></tr>').join('') + '</tbody></table></details></section></aside></div>';
}

function saved(params) {
  const list = Object.keys(state.saved).map(id => questions.get(id)).filter(Boolean).reverse();
  return crumb('Home','#home') + pageHeader('Saved Questions',number(list.length) + ' questions saved in this browser.') +
    (list.length ? paginate('saved',params,list,q => questionCard(q,makeRoute('saved',params))) : '<div class="panel">Save questions from their question pages. ' + buttonLink('Browse the question bank','#bank') + '</div>');
}

function history(params) {
  const wrong = params.get('wrong') === '1';
  const entries = Object.entries(state.attempts).filter(([id, attempt]) => questions.has(id) && (!wrong || attempt.correct === false)).sort(([,a],[,b]) => b.time-a.time);
  return crumb('Home','#home') + pageHeader('Practice History','Your attempts are stored in this browser. Reopen a question to try it again.',
    buttonLink('All attempts','#history',!wrong) + buttonLink('Incorrect answers only','#history?wrong=1',wrong)) +
    (entries.length ? paginate('history',params,entries,([id,result]) =>
      '<div><p class="muted">' + new Date(result.time).toLocaleString('en-HK') + ' · ' +
      (result.correct === true ? 'Correct' : result.correct === false ? 'Incorrect' : 'Practised') +
      '</p>' + questionCard(questions.get(id),makeRoute('history',params)) + '</div>') : '<div class="panel">' +
      (wrong ? 'No incorrect answers recorded yet.' : 'Submit a multiple-choice answer or mark a written response as practised to see it here.') + '</div>');
}

function unavailable() {
  return pageHeader('Page not found','',buttonLink('Back to home','#home'));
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
    save.textContent = (state.saved[q.id] ? '★ Saved' : '☆ Save') + (ok ? '' : ' (temporary on this page)');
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
      openStatus((correct === null ? 'Selected ' + pendingChoice : correct ? 'Correct · ' + pendingChoice :
        'Incorrect · Your answer: ' + pendingChoice + ' · Correct answer: ' + q.answer.key) + (stored ? '' : ' · Your browser could not save this attempt'));
      submit.disabled = true;
      const redo = document.querySelector('#redo-choice');
      if (!redo) {
        submit.insertAdjacentHTML('afterend','<button class="btn" id="redo-choice">Try again</button>');
        document.querySelector('#redo-choice').addEventListener('click',resetChoice);
      }
    });
    function resetChoice() {
      pendingChoice = '';
      options.forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed','false'); });
      submit.disabled = true;
      openStatus('You can try again.');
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
    photos.innerHTML = '<img alt="Preview of handwritten work" src="' + photoURL + '"><button class="btn" type="button">Remove photo</button>';
    photos.querySelector('button').addEventListener('click',() => { dirty = true; photo = null; displayPhoto(); });
  }
  text.addEventListener('input',() => { dirty = true; });
  draftOperation('readonly',q.id).then(saved => {
    if (routeStamp !== stamp || !saved || dirty) return;
    text.value = saved.text;
    photo = saved.photo || null;
    displayPhoto();
  }).catch(() => { if (routeStamp === stamp) openStatus('Draft storage is unavailable in this browser.'); });
  for (const selector of ['#draft-camera','#draft-file']) {
    document.querySelector(selector).addEventListener('change',event => {
      const candidate = event.target.files[0];
      if (!candidate) return;
      if (!candidate.type.startsWith('image/')) { openStatus('Choose an image file.'); return; }
      dirty = true;
      photo = candidate;
      displayPhoto();
      openStatus('Photo preview ready. Save the draft to keep it.');
      event.target.value = '';
    });
  }
  document.querySelector('#save-draft').addEventListener('click',async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await draftOperation('readwrite',q.id,{text:text.value,photo});
      if (routeStamp === stamp) openStatus('Draft saved.');
    } catch {
      if (routeStamp === stamp) openStatus('Could not save the draft. Check your browser storage.');
    } finally { button.disabled = false; }
  });
  document.querySelector('#mark-done').addEventListener('click',() => {
    openStatus(saveAttempt(q,{correct:null}) ? 'Practice recorded.' : 'Your browser could not save this attempt.');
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
  if (storageIssue) main.insertAdjacentHTML('afterbegin','<p class="notice">This browser may restrict local storage. Keep this page open or check your browser settings.</p>');
  const current = view === 'chapter' ? 'chapters' : view === 'question' ? 'bank' : view;
  document.querySelectorAll('#nav a').forEach(a => {
    if (a.dataset.section === current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  document.title = (main.querySelector('h1')?.textContent || 'Compulsory Mathematics') + ' | DSE Maths Studio';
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
    btn.textContent = (state.notes[key] ? '✓ Marked as read (undo)' : 'Mark as read') + (ok ? '' : ' (temporary on this page)');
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
  viewer.innerHTML = '<div class="row"><button class="btn" type="button">Close</button>' + ext('Open image in new tab',btn.dataset.zoom) +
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
